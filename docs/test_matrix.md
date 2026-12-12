# Phase 8.6 test matrix

| Area | Expected | Evidence |
| --- | --- | --- |
| Navigation | Five direct routes, selected sidebar item, primary action, back/forward, not-found, local CNC asset | Playwright navigation test, including browser console errors and unexpected HTTP/network failures |
| Scenario A | Normal, about 0.0007028382, no warnings | Real API and rendered score 0.0007 |
| Scenario B | Failure, about 0.4227474700, no warnings | Real API and rendered score 0.4227 |
| Scenario C | Failure, about 0.7976222944, five warnings | Real API, rendered score 0.7976 and five warnings |
| Scenario D | Negative torque rejected, no UI prediction request, direct API 422 | Native form error annotation and live API validation |
| Responsive | Five routes fit at 360, 390, 768, 1024, 1440, and 1920 px | Chrome layout assertions, responsive chart sizes, menu and form placement, plus representative screenshots |
| Preferences | Four language/theme combinations, RTL, persisted preferences, stable result when changing appearance | Browser state assertions and screenshots |
| Accessibility | Keyboard skip link and focus, Escape restoration, chart and table semantics, labeled controls, announcements, reduced-motion preference | DOM and browser assertions plus visual spot checks. Screen-reader and comprehensive accessibility audits remain pending. |
| Recovery | Offline, timeout, retry, reset and stale response protection | Explicit Playwright interception for failure handling. The recovery prediction uses the real model. An isolated Uvicorn restart verified the underlying service independently. |
| Scientific surfaces | Holdout metrics and confusion counts, development AP, dataset and fit totals, limitation language | Browser values compared with saved CSV exports. Python tests also audit hashed scientific files and the generated analytics export. |
| Production | Built assets, production pages, same-origin API, development-only route exclusion | Chrome run against local Vite preview on 4173 |

The complete demo inputs and exact underlying scores are in the [demo scenarios](demo_scenarios.md).

All rows passed in the tested local environment. Screen-reader behavior and cross-browser layout remain outside the verified browser coverage. See the [final QA report](final_qa_report.md) for the exact suite counts and evidence paths.
