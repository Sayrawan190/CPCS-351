# PredictAI demonstration scenarios

Open http://127.0.0.1:5173/prediction with FastAPI running on port 8000. Select a preset or enter the values below. Use **Predict failure status** to submit each valid case. Presets A and B are illustrative operating readings. C deliberately exceeds development ranges. D checks input validation.

| Case | Type | Air (K) | Process (K) | Speed (rpm) | Torque (Nm) | Wear (min) | Verified outcome |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| A | L | 300 | 310 | 1500 | 40 | 120 | Class 0, score 0.0007028382, no warnings |
| B | M | 301 | 310 | 1550 | 48 | 230 | Class 1, score 0.4227474700, no warnings |
| C | H | 306 | 314 | 1100 | 78 | 260 | Class 1, score 0.7976222944, five range warnings |
| D | L | 300 | 310 | 1500 | −1 | 120 | Inline validation blocks submission. Direct API submission returns HTTP 422. |

The engineered temperature difference and mechanical power are 10 K and 6283.185 W for A, 9 K and 7791.150 W for B, and 8 K and 8984.955 W for C. C warns about both temperatures, speed, torque, and tool wear. Its score demonstrates the output on an out-of-range example and has limited scientific meaning.

The frozen threshold is 0.22. Scores are uncalibrated. The classifier estimates failure status from the submitted measurements. It provides no time-to-failure estimate. These demonstration cases did not use reserved holdout rows.
