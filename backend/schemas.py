"""Version 1 public API schemas."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat


Temperature = Annotated[float, Field(strict=True, gt=0, allow_inf_nan=False)]
Magnitude = Annotated[float, Field(strict=True, ge=0, allow_inf_nan=False)]
Probability = Annotated[float, Field(ge=0, le=1, allow_inf_nan=False)]
ProductType = Literal["H", "L", "M"]
REQUEST_FIELDS = ("product_type", "air_temperature", "process_temperature",
                  "rotational_speed", "torque", "tool_wear")


class PredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_type: ProductType
    air_temperature: Temperature = Field(description="Air temperature in kelvin (K).")
    process_temperature: Temperature = Field(description="Process temperature in kelvin (K).")
    rotational_speed: Magnitude = Field(description="Rotational speed in rpm.")
    torque: Magnitude = Field(description="Torque magnitude in Nm.")
    tool_wear: Magnitude = Field(description="Tool wear in minutes.")


class PredictionResponse(BaseModel):
    predicted_class: Literal[0, 1]
    failure_score: Probability
    decision_threshold: Probability
    temperature_difference_k: FiniteFloat
    mechanical_power_w: FiniteFloat
    input_range_warnings: list[str]


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    model_available: bool


class InputFeature(BaseModel):
    field: str
    name: str
    unit: str
    development_range: tuple[float, float] | None


class ModelInfo(BaseModel):
    model: str
    parameters: dict[str, bool | int | float | str | None]
    input_features: list[InputFeature]
    product_types: list[ProductType]
    engineered_features: dict[str, str]
    decision_threshold: Probability
    limitations: list[str]


class HoldoutResult(BaseModel):
    decision: Literal["default", "deployment"]
    threshold: Probability
    precision: Probability
    recall: Probability
    f1: Probability
    f2: Probability
    balanced_accuracy: Probability
    accuracy: Probability
    average_precision: Probability
    roc_auc: Probability
    specificity: Probability
    false_positive_rate: Probability
    false_negative_rate: Probability
    predicted_positive_rate: Probability
    tp: int
    tn: int
    fp: int
    fn: int
    records: int
    failures: int
    inference_seconds: Magnitude
    fit_seconds: Magnitude


class MetricsResponse(BaseModel):
    partition: Literal["internal_holdout"]
    results: list[HoldoutResult]


class DevelopmentResult(BaseModel):
    config_id: str
    model: str
    features: str
    weighted: bool
    hyperparameters: dict[str, bool | int | float | str | None]
    successful_folds: int
    failed_folds: int
    accuracy_mean: Probability
    balanced_accuracy_mean: Probability
    average_precision_mean: Probability
    average_precision_std: Probability
    failure_precision_mean: Probability
    failure_recall_mean: Probability
    failure_f1_mean: Probability
    roc_auc_mean: Probability
    training_seconds_mean: Magnitude
    inference_seconds_mean: Magnitude


class SelectedResult(DevelopmentResult):
    ap_rank: int


class ExperimentResponse(BaseModel):
    selection_metric: Literal["mean_fold_average_precision"]
    selected: list[SelectedResult]
    baseline: list[DevelopmentResult]
    successful_fits: int
    failed_fits: int


class DatasetChecks(BaseModel):
    rows: int
    columns: int
    missing_cells: int
    duplicate_full_rows: int
    duplicate_candidate_input_rows: int


class TargetCount(BaseModel):
    label: Literal[0, 1]
    records: int
    share: Probability


class TypeSummary(BaseModel):
    product_type: ProductType
    records: int
    failures: int
    failure_rate: Probability


class DataInsights(BaseModel):
    checks: DatasetChecks
    target_distribution: list[TargetCount]
    failure_by_type: list[TypeSummary]


class FieldIssue(BaseModel):
    field: str
    code: str


class ApiError(BaseModel):
    code: str
    message: str
    issues: list[FieldIssue] = Field(default_factory=list)
