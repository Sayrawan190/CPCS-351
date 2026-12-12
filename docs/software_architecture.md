# PredictAI software architecture

Phase 8.1 serves the frozen AI4I classifier as a local university-project application. It requires Python 3.12 and the pinned model environment, plus Node.js 22 and npm 11 to develop or build the frontend. Start both services from the existing checkout and keep the trusted model, frozen configuration, and scientific exports available at their project-relative locations.

## Requirements

| Area | Requirement |
| --- | --- |
| Prediction | Accept six operational readings, validate their units and values, and return the real model score, fixed decision, engineered measurements, and range warnings. |
| Evidence | Serve model metadata, holdout metrics, experiment summaries, and aggregate EDA from approved artifacts. |
| Availability | Health reflects whether the model loaded. Missing data exports fail independently of prediction. |
| Maintainability | Separate HTTP contracts, service adapters, and ML logic. Use generated TypeScript types and pinned package versions. |
| Reliability | Load the model once per server process. Startup requires local files. Test the contract, artifact failure paths, and real inference consistency. |
| Accessibility | The verification page uses a native button and status announcements. The product UI will support English and Arabic, RTL, keyboard navigation, responsive layouts, and both themes. |

## System context and architecture

CPCS-331 students run a React client and a FastAPI service on loopback. HTTP JSON carries requests and responses. Vite forwards /api during development. The backend reads local scientific files and calls the existing predictor. The web layer has no database, accounts, or external data dependency.

```mermaid
flowchart LR
    Person[Student] --> Browser[React browser client]
    Browser -->|JSON over HTTP| API[FastAPI /api/v1]
    API --> Predictor[Existing frozen predictor]
    Predictor --> Model[(Joblib pipeline and frozen configuration)]
    API --> Reports[(Allowlisted aggregate CSV exports)]
```

## Component responsibilities

| Component | Responsibility |
| --- | --- |
| frontend/src/app and pages | Router and minimal API verification page |
| frontend/src/services and types | Fetch requests, reject invalid payloads, expose typed errors and generated contract types |
| backend/main.py | Application lifespan, route handlers, loopback CORS and error translation |
| backend/schemas.py | Public request and response models and OpenAPI contract |
| backend/services.py | Adapt prediction and aggregate result files to the public contract |
| src/predict.py and src/preprocessing.py | Existing feature engineering, inference, development-range checks and frozen classification |

```mermaid
flowchart TD
    Page[Verification page] --> Client[Typed API service]
    Client --> Routes[Versioned routes]
    Schemas[Pydantic schemas] --> OpenAPI[FastAPI OpenAPI]
    OpenAPI --> Types[Generated TypeScript types and runtime validation]
    Types --> Client
    Routes --> Schemas
    Routes --> Services[Service adapters]
    Services --> ML[Existing ML modules]
    Services --> CSV[Aggregate exports]
```

## Prediction sequence

```mermaid
sequenceDiagram
    participant UI as React client
    participant API as FastAPI
    participant Adapter as Prediction adapter
    participant ML as Frozen predictor
    UI->>API: POST /api/v1/predict with six readings
    API->>API: Validate request with Pydantic
    alt Valid input and model available
        API->>Adapter: Pass typed request
        Adapter->>ML: Predict with stored pipeline and threshold
        ML-->>Adapter: Score, class and warnings
        Adapter->>Adapter: Read derived values using the shared feature selector
        Adapter-->>API: Typed prediction response
        API-->>UI: 200 JSON
    else Invalid input or missing model
        API-->>UI: 422 or 503 with safe error fields
    end
```

## Error handling and testing

Invalid JSON or readings produce 422 errors with field codes. Missing or unreadable required artifacts produce 503. Health reports degraded status if startup cannot load the model. Unexpected server failures produce a generic 500 response. Server logs record a structured event, component or route, and exception type. Request values, stack traces, and filesystem paths stay out of API responses.

Pytest covers HTTP behavior using the real model and the existing result files. The committed OpenAPI snapshot is checked against the running application schema. Vitest covers fetch handling and runtime validation of responses. Strict TypeScript, ESLint, and the Vite production build verify the frontend foundation. Browser workflow automation belongs to a later subphase.

The local integration check ran Uvicorn on port 8000 and Vite on port 5173. The frontend client called all six routes through the live proxy and matched the direct backend prediction. The integration check runs under Node, so this verification covers the HTTP connection and runtime contract. Browser inspection was unavailable in the implementation session.

## Deployment and security

Bind the local servers to 127.0.0.1. CORS permits only configured loopback origins, two methods, and the content-type request header. A future local deployment can serve the built frontend and reverse proxy /api to Uvicorn under the same origin. The frontend build needs the API origin at build time when using an absolute URL. The API serves aggregate summaries and keeps raw rows, file paths, and private settings outside its response contract.

Joblib can execute code during deserialization. Use only the trusted frozen artifact and matching dependency versions. The application has no user boundary for public hosting. Keep it local. The default FastAPI interactive docs shell uses CDN assets in the browser. API startup and the OpenAPI JSON endpoint use local resources.

## Technical limits

The classifier uses synthetic observations and an uncalibrated score. It classifies status from a recorded observation and does not estimate remaining time to failure. The internal holdout and timing results describe one dataset and environment. Range warnings flag individual values; they cannot detect all unusual combinations or infer the units of a submitted number. This phase provides one verification page and HTTP services. The user-facing interface is planned in the next subphases.
