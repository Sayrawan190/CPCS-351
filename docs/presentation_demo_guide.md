# Live software demonstration

Allow about four minutes. Open the project in advance and run the [startup and readiness commands](installation_guide.md#run-and-verify). If the servers are already running, use the readiness command alone. In a browser, open the [home page](http://127.0.0.1:5173/) and confirm [backend health](http://127.0.0.1:8000/api/v1/health) reports the model available.

| Time | Action and talking point |
| --- | --- |
| 0:00–0:35 | Open Home. Introduce the educational AI4I dataset, its recorded machine measurements, and the six-input workflow. |
| 0:35–1:10 | Run A, Typical. The display shows no failure and 0.0007, with no warnings. Point out the fixed threshold. |
| 1:10–1:40 | Run B, High tool wear. It shows failure and 0.4227. |
| 1:40–2:15 | Run C, Extreme conditions. It shows failure and 0.7976 with five warnings. Show the engineered measurements and discuss extrapolation. |
| 2:15–2:40 | Refill Typical, change torque to −1 Nm, and run D. The field is rejected before prediction. |
| 2:40–3:20 | Open Results & Analysis. Explain the internal holdout, 27 detected failures and 12 misses. Holdout recall was 69.23%. |
| 3:20–4:00 | Open Experiments. Explain why development AP selected Random Forest. Close with synthetic-data, uncalibrated-score, and time-to-failure limitations. |

Exact inputs and full scores appear in the [verified demo scenarios](demo_scenarios.md). The model threshold is 0.22 and the score should never be presented as a calibrated probability.

If the API is down, check health and the backend terminal or the launcher logs. If Vite is down, check port 5173 and its terminal. If the browser fails or live recovery would interrupt the talk, use the [curated screenshot index](../presentation-assets/README.md), label the screenshots as recorded evidence and continue with the same scenarios. If only the frontend fails and the backend works, display [API health](http://127.0.0.1:8000/api/v1/health) and use the recorded UI images for the walkthrough.
