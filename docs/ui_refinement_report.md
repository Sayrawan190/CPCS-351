# Phase 8.5 interaction and responsive refinement

The approved industrial visual identity, layout, themes, Arabic support, and frozen prediction workflow carry forward.

| Audit finding | Refinement |
| --- | --- |
| A mobile link click closed the disclosure before the lazy route committed, even if a modified click kept the current page open. | The disclosure stays open until navigation commits, then focus moves to main. Escape still closes it and returns focus to the trigger. |
| The sidebar appears at 1024 px while the prediction page was already splitting its remaining width into two panels. | The prediction panels stack below 1120 px. The two-column desktop composition returns at 1120 px. The form itself uses one column at 416 px and below. |
| The precise score and its label shared a single flex line. Initial charts assumed a 410 px width before measuring their real container. | The score heading can wrap and charts wait for the measured width while reserving their existing height. Scientific values, chart colors, and disabled chart animation are preserved. |
| Numeric hints mixed Arabic text with unisolated units and endpoints. The completed result inserted its live region and content together. | Units and range values use LTR isolation. An existing-in-DOM polite region announces the translated classification when it arrives. Visible result, loading, and error feedback remain available. |
| Home eagerly loaded Prediction and About source code. | Both routes now load on demand, alongside the existing lazy analytics routes. |

Source-level review covered 360, 390, 768, 1024, 1440, and 1920 px. At 360 and 390 px the form and prediction panels stack. At 768 px the compact disclosure remains and the form has two fields per row. At 1024 px the sidebar appears and the result remains below the form. At 1440 and 1920 px the sidebar, two-panel prediction view, four-column metrics, and capped content width apply. Tables retain their labelled keyboard-focusable scroll region.

DOM tests cover keyboard focus, modified link activation, active routes, theme and language persistence, RTL, prediction state, and loading and error feedback. The existing contrast-pair checks and reduced-motion CSS remain in place. These checks do not constitute a complete accessibility audit.

## Build and test results

Vite reported the main entry chunk at 352.56 kB raw and 113.39 kB gzip, down from 368.60 kB raw and 118.50 kB gzip in the Phase 8.4 build. Prediction and About are separate route chunks. This measures build output. Browser timing remains unmeasured.

All 86 Python and 45 frontend tests passed, as did TypeScript, ESLint, Prettier, and the production build. Live integration reached five page documents and six API endpoints and verified the existing inference cases. All 56 protected checksums matched. The frozen threshold remains 0.22.

## Manual browser checks

Browser transport returned a connection error, so rendered overflow, screen-reader behavior, console output, and screenshots are pending. Use these local routes with FastAPI running at http://127.0.0.1:8000.

- Home http://127.0.0.1:5173/
- Prediction http://127.0.0.1:5173/prediction
- Results http://127.0.0.1:5173/results
- Experiments http://127.0.0.1:5173/experiments
- About http://127.0.0.1:5173/about

At all six widths, check the page edges, card wrapping, tables, tooltips, and chart labels. In light and dark mode, repeat in English and Arabic. Tab through skip navigation, controls and disclosures, use Escape to close the menu, and try the four [real prediction scenarios](demo_scenarios.md). Verify result, loading, and error announcements with assistive technology, then repeat under reduced motion. Inspect the browser console during navigation and resizing.
