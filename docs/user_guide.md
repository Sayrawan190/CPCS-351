# PredictAI user guide

Open the [local workspace](http://127.0.0.1:5173/). Use the sidebar links or the compact navigation disclosure on mobile. Use the header controls to change theme or switch between English and Arabic. Arabic displays right-to-left and scientific units keep their meaning.

| Page | What to use it for |
| --- | --- |
| Home | Review the dataset, application workflow, selected model and validation context. |
| Prediction | Enter recorded measurements and run the frozen model. |
| Results & Analysis | Inspect the internal holdout metrics, confusion matrix, decision thresholds and scientific charts. |
| Experiments | Compare development runs, feature configurations, and dependence checks. |
| About | Review the application architecture, data attribution and scientific limitations. |

## Make a prediction

Choose product type **L**, **M**, or **H**. Enter air and process temperature in **K**, rotational speed in **rpm**, torque magnitude in **Nm**, and tool wear in **min**. A preset fills the form and lets you check the readings before selecting **Run prediction**. Invalid values such as negative torque are highlighted before a request is sent. **Reset** clears the readings and result and cancels a pending prediction.

The result shows a failure class, an uncalibrated score, and the fixed threshold of **0.22**. Scores at or above 0.22 are classified as failure. Temperature difference is process minus air temperature. Mechanical power uses rotational speed and torque and is shown in watts. Input-range warnings flag readings beyond the ranges seen in development. They are especially important when interpreting the output of an unfamiliar operating condition.

![Verified prediction with input-range warnings](../presentation-assets/screenshots/scenario-c.png)

The **Results & Analysis** page shows 27 detected failures, 12 missed failures and 15 false alarms on the internal holdout. Read the evaluation alongside the synthetic-data and internal-holdout limitations. PredictAI supports an educational demonstration and provides no safety guarantee or time-to-failure estimate. [Model card](model_card.md) · [Demo scenarios](demo_scenarios.md)
