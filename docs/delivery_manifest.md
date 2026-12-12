# Software delivery manifest

| Area | Included material |
| --- | --- |
| Application | `backend/` and `frontend/` source, public assets, browser and unit tests, dependency metadata and configuration |
| Machine learning | `src/` pipeline and experimental code, `notebooks/`, and frozen configurations in `config/` |
| Frozen data and model | `data/raw/ai4i2020.csv` and trusted `models/predictai_model.joblib` |
| Scientific outputs | Saved CSVs and scientific PNGs in `results/` plus the 56-file checksum manifest |
| Tests and operations | `tests/`, `scripts/`, and the frontend QA setup |
| Documentation | README, project status, architecture, scientific reports, handoff, user and demonstration guides |
| Curated evidence | `presentation-assets/` with 12 original screenshot copies and links to existing protected figures |

Required reproducibility files include `requirements.txt`, `backend/requirements.lock`, `frontend/package.json`, `frontend/package-lock.json`, and `frontend/.env.example`. The generated OpenAPI contract, TypeScript types, and frontend aggregate scientific JSON are included because the app builds directly from them. Development browser captures and independent preview captures are retained in the separate backup. Historical notes referencing `qa-evidence/` refer to regenerated or backup evidence.

The delivery excludes Git internals, installed dependencies, local tools, editor settings, caches, personal environment files, logs, and the reproducible build output. The package is Windows-tested with local dependencies. No final academic report or slides are included.

The external archive verification record provides the exact archive location, SHA-256, size and entry count. The [delivery report](delivery_report.md) explains the validation performed.
