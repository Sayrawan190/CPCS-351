# PredictAI production frontend pages

Phase 8.3 replaces the five foundation views with the following pages. The existing shell, appearance provider, shared components, and REST client remain the application boundaries.

| Route | Content and primary data source |
| --- | --- |
| / | Industrial CNC illustration, prediction and results links, KPI strip, workflow, selected model and educational scope. Uses model info, dataset insights, experiments and holdout metrics. |
| /prediction | Form for six original readings, optional illustrative presets, validation, returned classification, 0–1 score meter, frozen threshold marker, returned engineered measurements and warnings. Uses model info and the real prediction endpoint. |
| /results | Internal holdout scope, eight metric cards, confusion matrix, threshold comparison, precision–recall and ROC, impurity importance, error analysis, and scientific context. Uses holdout metrics and reviewed aggregate exports. |
| /experiments | Development AP, selected model, matched feature engineering chart, validation sensitivity and dataset patterns. Uses experiments, insights, and reviewed aggregate exports. |
| /about | Project scope, UCI and CC BY 4.0 attribution, methodology, four-layer architecture, technical stack, references and limitations. Uses dataset insights for the observation count. |

## Components and contracts

The route pages use the Phase 8.2 Card, MetricCard, PageHeader, fields, feedback, and Table components. Resource handles loading, contract errors, unavailable data, and retry. The prediction feature validates number presence and physical bounds and delegates feature engineering, scoring, and classification to the backend. A preset only fills input fields. Results clear when their inputs change. Range guidance comes from model metadata. Edits to the model, OpenAPI contract, and frozen threshold are outside this phase.

The aggregate adapter is reproducible with the project environment.

    .\.venv\Scripts\python.exe frontend/scripts/export-science.py

The script checks each source against the protected SHA-256 manifest before reading it. The generated JSON contains PR and ROC points computed with scikit-learn from the verified internal holdout labels and scores, impurity importance, mean gap sensitivity by model, stratified AP, selected operating bands, the speed–torque correlation, and median measurements for frozen-threshold error groups. It exports no individual rows, labels, or scores. Recharts renders these values with animation disabled. The confusion matrix, threshold comparison, and development comparison also use accessible tables with real values.

## Localization and responsiveness

New strings use typed English and Arabic pairs alongside the existing navigation and shell dictionary. Scientific names, units, and numeric values retain their meaning. Bidi isolation is used for scientific identifiers and measurements. The existing root document direction mirrors layout and the navigation. Charts preserve increasing-ratio axes and localize labels and descriptions. The home illustration is an original SVG stored locally. Frontend pages use the existing local fonts and theme tokens.

## Browser inspection

Open http://127.0.0.1:5173/ with both local services running. Browser QA should cover the following.

1. Visit all five routes at desktop and mobile widths. Check the sidebar, navigation disclosure, hero readability, four-card KPI strip, two-column prediction layout, and table scrolling.
2. Switch between light and dark and then to Arabic. Verify the mirrored layout, readable Arabic, scientific unit ordering, and contrast.
3. Use the keyboard to submit blank readings, fill an illustrative preset, run real inference, check the threshold marker and warnings, and reset.
4. Confirm chart labels and values remain readable when resized. Verify that the matrix identifies both axes and every cell displays its count.
5. With the backend stopped, verify loading and failure feedback, then restart it and retry.

The browser host was unavailable during Phase 8.3. DOM tests and live HTTP checks passed. Screenshots, visual inspection, end-to-end browser automation, and final responsive refinement remain for later phases.
