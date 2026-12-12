# Remaining frontend implementation plan

Phase 8.1 ships the router, typed services, Vite and Tailwind configuration, and the API verification page. Keep feature and component folders tied to actual UI responsibilities as the later phases add them.

| Subphase | Scope | Acceptance |
| --- | --- | --- |
| 8.2 Interface and navigation | Implement shared layout and the Home, Prediction, Results & Analysis, Experiments, and About routes. Define typography, spacing, and reusable status and input components. Introduce English and Arabic localization and direction, plus light and dark themes. | Responsive layouts, keyboard-accessible navigation, visible focus, stable RTL layouts, and clear loading and empty states. |
| 8.3 Prediction and analytics experiences | Build the validated input form and present real score, threshold and warnings. Render holdout and experiment charts from the approved API. Add Recharts, Lucide React and Framer Motion only where the interface uses them. | Real inference only. Charts identify development versus internal holdout and include readable summaries. Animations respect reduced motion. |
| 8.4 Integration and release checks | Add Playwright for critical end-to-end flows and verify both languages, themes, API errors, and common viewport sizes. Document repeatable local release steps. | Frontend build, backend tests, browser flows, and keyboard checks pass. |

The visual identity combines dark navy surfaces, professional typography and industrial amber status accents. The approved colors are Navy #14263B, Blue #2874BD, Teal #168A98, Amber #FFCE45, and Off-white #F5F7FA. Check contrast in both themes and avoid relying on color alone for status. Keep the model card and holdout interpretation near user-facing results.
