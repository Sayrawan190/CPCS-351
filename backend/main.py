"""FastAPI composition root and versioned HTTP endpoints."""

from collections.abc import AsyncIterator, Callable, Mapping
from contextlib import asynccontextmanager
import json
import logging
import os
from pathlib import Path
from typing import TypeVar
from urllib.parse import urlsplit

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sklearn.pipeline import Pipeline
from sklearn.utils.validation import check_is_fitted
from starlette.exceptions import HTTPException

from backend import services
from backend.schemas import (
    ApiError, DataInsights, ExperimentResponse, FieldIssue, HealthResponse, MetricsResponse,
    ModelInfo, PredictionRequest, PredictionResponse,
)
from src.predict import CONFIG_PATH, MODEL_PATH, Predictor


LOGGER = logging.getLogger("uvicorn.error")
DEFAULT_ORIGINS = ("http://127.0.0.1:5173", "http://localhost:5173")
ERRORS = {503: {"model": ApiError, "description": "Local artifact unavailable"},
          500: {"model": ApiError, "description": "Internal failure"}}
Export = TypeVar("Export")


class ArtifactUnavailable(Exception):
    """An expected local runtime dependency could not be loaded."""


def event(name: str, **fields: object) -> str:
    return json.dumps({"event": name, **fields})


def local_origins() -> list[str]:
    configured = os.environ.get("PREDICTAI_CORS_ORIGINS", ",".join(DEFAULT_ORIGINS))
    origins = [origin.strip() for origin in configured.split(",") if origin.strip()]
    for origin in origins:
        parsed = urlsplit(origin)
        if (parsed.scheme not in {"http", "https"} or parsed.hostname not in {"localhost", "127.0.0.1", "::1"}
                or parsed.path or parsed.query or parsed.fragment or parsed.username is not None
                or parsed.port is None):
            raise ValueError("CORS origins must be loopback HTTP(S) origins with explicit ports.")
    return origins


def error_response(status: int, code: str, message: str, issues: list[FieldIssue] | None = None,
                   headers: Mapping[str, str] | None = None) -> JSONResponse:
    body = ApiError(code=code, message=message, issues=issues or [])
    return JSONResponse(status_code=status, content=body.model_dump(mode="json"), headers=headers)


def create_app(
    *, model_path: Path = MODEL_PATH, config_path: Path = CONFIG_PATH,
    metric_dir: Path = services.METRIC_DIR,
) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        try:
            predictor = Predictor.load(model_path, config_path)
            if not isinstance(predictor.model, Pipeline):
                raise TypeError("The frozen artifact must contain a pipeline.")
            classifier = predictor.model.named_steps["classifier"]
            check_is_fitted(classifier)
            if classifier.get_params() != predictor.configuration["hyperparameters"]:
                raise ValueError("The classifier parameters differ from frozen metadata.")
            services.model_info(predictor)
        except Exception as error:
            app.state.predictor = None
            LOGGER.error(event("model_load_failed", error_type=type(error).__name__))
        else:
            app.state.predictor = predictor
            LOGGER.info(event("model_loaded"))
        yield

    app = FastAPI(title="PredictAI API", version="1.0.0", lifespan=lifespan)
    app.add_middleware(CORSMiddleware, allow_origins=local_origins(),
                       allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

    @app.exception_handler(ArtifactUnavailable)
    async def missing_artifact(_request: Request, _error: ArtifactUnavailable):
        return error_response(503, "artifact_unavailable", "A required local artifact is unavailable.")

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_request: Request, error: RequestValidationError):
        issues = [FieldIssue(field=".".join(map(str, entry["loc"][1:])) or "body", code=entry["type"])
                  for entry in error.errors()]
        return error_response(422, "validation_error", "The prediction request is invalid.", issues)

    @app.exception_handler(services.InputMagnitudeError)
    async def magnitude_error(_request: Request, _error: services.InputMagnitudeError):
        return error_response(422, "validation_error", "Measurements exceed the model's numerical range.",
                              [FieldIssue(field="body", code="magnitude_out_of_range")])

    @app.exception_handler(HTTPException)
    async def http_error(_request: Request, error: HTTPException):
        return error_response(error.status_code, "http_error", "The request could not be served.",
                              headers=error.headers)

    @app.exception_handler(Exception)
    async def unexpected_error(request: Request, error: Exception):
        route = request.scope.get("route")
        LOGGER.error(event("request_failed", route=getattr(route, "path", None),
                           error_type=type(error).__name__))
        return error_response(500, "internal_error", "The service could not process the request.")

    def current_predictor(request: Request) -> Predictor:
        predictor = getattr(request.app.state, "predictor", None)
        if predictor is None:
            raise ArtifactUnavailable
        return predictor

    def read_export(reader: Callable[[Path], Export]) -> Export:
        try:
            return reader(metric_dir)
        except (OSError, ValueError, KeyError, TypeError) as error:
            LOGGER.error(event("export_unavailable", export=reader.__name__, error_type=type(error).__name__))
            raise ArtifactUnavailable from error

    @app.get("/api/v1/health", responses={503: {"model": HealthResponse, "description": "Model not ready"}})
    def health(request: Request, response: Response) -> HealthResponse:
        available = getattr(request.app.state, "predictor", None) is not None
        if not available:
            response.status_code = 503
        return HealthResponse(status="ok" if available else "degraded", model_available=available)

    @app.get("/api/v1/model/info", responses=ERRORS)
    def model_info(request: Request) -> ModelInfo:
        return services.model_info(current_predictor(request))

    @app.post("/api/v1/predict", responses={
        **ERRORS, 422: {"model": ApiError, "description": "Invalid prediction input"},
    })
    def predict(payload: PredictionRequest, request: Request) -> PredictionResponse:
        return services.predict(current_predictor(request), payload)

    @app.get("/api/v1/metrics", responses=ERRORS)
    def metrics() -> MetricsResponse:
        return read_export(services.holdout_metrics)

    @app.get("/api/v1/experiments", responses=ERRORS)
    def experiments() -> ExperimentResponse:
        return read_export(services.development_experiments)

    @app.get("/api/v1/data-insights", responses=ERRORS)
    def insights() -> DataInsights:
        return read_export(services.data_insights)

    return app


app = create_app()
