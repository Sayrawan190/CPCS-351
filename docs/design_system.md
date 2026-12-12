# PredictAI design system

PredictAI combines navy industrial navigation, restrained technical detailing, and clear practical typography. The amber edge on the active route and work surface helps orient the user. The original SVG in frontend/public/predictai.svg combines a hexagonal machine housing with a monitoring pulse. BrandLogo pairs it with an accessible wordmark link and the localized tagline. The same SVG is the favicon.

## Tokens and layout

| System | Source and conventions |
| --- | --- |
| Brand | Navy #14263B, Blue #2874BD, Teal #168A98, Amber #FFCE45, and Off-white #F5F7FA |
| Semantic colors | app-bg, surface, surface-raised, ink, ink-secondary, muted, border, control-border, action, action-hover, action-active, on-action, and focus each use theme-specific contrast values. |
| Status and charts | success, warning, failure, and info each pair a foreground with a tinted background. chart-1 through chart-4 provide series colors. Label future chart series and units directly. |
| Typography | Segoe UI, Tahoma, and Arial use local system fonts. Arabic prioritizes Tahoma. Consolas supplies technical samples. Titles scale between 1.75 and 2.4 rem. |
| Spacing | The steps in tokens.css use a 4 px base at the default root size. Controls have a 44 px minimum target. Cards use restrained corner radii and subtle elevation. |
| Responsive | A single-column content grid below 768 px expands to two columns at 768 px. The compact navigation disclosure becomes a persistent 256 px sidebar at 1024 px. Content is capped at 76 rem, with flexible gutters. Tables scroll within an explicitly labelled region. |

The CSS variables live in frontend/src/styles/tokens.css. Tailwind exposes aliases such as bg-canvas, bg-panel, text-content, and border-line. Component rules reference the shared variables. Use the theme's action and status colors for functional text and controls.

## Theme and localization

The AppearanceProvider is the application-wide owner of theme and language. An early script in index.html reads the same preferences before paint. System color preference supplies the initial appearance unless a user preference exists. Only theme and language are persisted under the predictai namespace. When storage is blocked, the current page can still apply a selection.

The message catalog in frontend/src/app/messages.ts derives its keys from the English dictionary and requires a complete Arabic dictionary. The provider updates the root lang and dir attributes. CSS logical properties mirror layout and navigation, and horizontal tab keys follow reading direction. Numeric controls use LTR entry direction. Isolate technical identifiers and units in localized sentences or tables with bdi or explicit direction when needed. Preserve the underlying units and API field identifiers.

## Components and accessibility

| Module | Components |
| --- | --- |
| controls.tsx | Button, IconButton, InputField, SelectField, NumericInput |
| surfaces.tsx | Card, MetricCard, PageHeader, SectionHeader, Table, ChartContainer |
| feedback.tsx | Badge, StatusIndicator, Alert, LoadingState, EmptyState, ErrorState, Skeleton |
| interaction.tsx | Tooltip, Tabs |
| BrandLogo.tsx | Accessible home link with the PredictAI mark and wordmark |

Buttons use native attributes and default to type button. Provide accessible labels for icon controls. A busy button still carries its text and exposes aria-busy. Field components associate labels, hints and errors with the input. Alerts and status messages use explicit text. Use semantic table headings and a descriptive caption. ChartContainer provides a labelled figure; future charts need a readable summary or data alternative.

The mobile navigation is an in-flow disclosure. Its button exposes expanded state. Tab reaches the links normally, Escape closes the disclosure and returns focus, and navigation moves focus to main content. A skip link bypasses repeated navigation. Tabs use roving focus and support arrow, Home, and End keys. Tooltips appear on hover and focus and dismiss with Escape. Focus and control borders use dedicated tokens. Motion is limited to brief nav, button, theme, and disclosure changes. Reduced motion disables animations and removes transition durations.

## Usage

    <PageHeader title={t('results')} description={t('resultsDescription')} />
    <NumericInput label={t('temperature')} unit="K" step="any" />
    <Button busy={pending}>{t('runCheck')}</Button>
    <StatusIndicator tone="success" label={t('ready')} />

Use the development gallery at http://127.0.0.1:5173/dev/components. The shell switches its theme and language, and its examples contain interface states without fabricated scientific results. The real API check is available at http://127.0.0.1:5173/dev/api. Both routes are excluded from production builds. The five main routes carry page context and clear pending states for features scheduled in Phase 8.3.

The Phase 8.2 checks cover DOM interactions and 17 semantic contrast pairs in each theme. Rendered viewport QA at 360, 390, 768, 1024, and 1440 px is pending because the browser host was unavailable.
