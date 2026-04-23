# Ares Frontend — Production Port

Staged files for the full Ares redesign. All paths mirror `ares/frontend/src/`; drop them in place.

## New / Replaced

| File | Action |
|---|---|
| `src/styles/ares.css` | **NEW** — all design tokens + components + page styles |
| `src/index.css` | **REPLACE** — imports `ares.css` + Google Fonts |
| `src/components/AppShell.tsx` | **REPLACE** — fixes breadcrumb bug, new class names |
| `src/components/DealTabs.tsx` | **REPLACE** — `.ares-tabs / .ares-tab` |
| `src/components/RatingBadge.tsx` | **REPLACE** — backward-compatible (`large` prop still works) |
| `src/components/ScoreBar.tsx` | **REPLACE** — accepts `null`, renders Pending state |
| `src/components/ConfidenceDot.tsx` | **REPLACE** — class-driven |
| `src/components/primitives.tsx` | **NEW** — `Card`, `Eyebrow`, `StatusPill`, `DeltaArrow`, `KpiTile`, `StackedBar`, `ConcentrationCurve` |
| `src/pages/DealDetailPage.tsx` | **REPLACE** — compact deal header, hides on Overview (which has its own hero) |
| `src/pages/deal/OverviewPage.tsx` | **REPLACE** — full redesign (hero + KPI meters + pillar grid + ops grid) |
| `src/pages/deal/PLPage.tsx` | **REPLACE** — new `.ares-table` with row types, chart recolored |
| `src/pages/deal/CreditPage.tsx` | **REPLACE** — new pillar cards, floor rows, config grid |
| `src/pages/deal/BenchmarkingPage.tsx` | **REPLACE** — benchmarking table in new style, keeps peer highlight |
| `src/pages/deal/DiligencePage.tsx` | **REPLACE** — two-column risk/mitigant cards with severity dot |
| `src/pages/deal/TracePage.tsx` | **REPLACE** — full audit table, pipeline stepper, fidelity meter, warnings list |
| `src/pages/ConfigPage.tsx` | **REPLACE** — weight bars, threshold rows |

## Install

```bash
# extract into the ares frontend
unzip ares-frontend-port.zip -d ares/frontend/

# smoke test
cd ares/frontend && pnpm dev
```

Then visit `/deals/project-new/overview`. All existing routes and `useDeals()` context usages are preserved byte-for-byte — only presentation changes.

## Design notes

- **Single CSS file.** Everything lives in `src/styles/ares.css` under `.ares-root` so it's theme-swappable later. No CSS-in-JS, no utility soup, no Tailwind dependency for the new surfaces (Tailwind can still coexist for any legacy pages).
- **Typography.** Inter for UI, Newsreader for display numbers, JetBrains Mono for regex / code. All from Google Fonts via `@import`.
- **Semantic tones** (`--strong / --ok / --warn / --risk / --neutral`, each with a `*-soft`) replace scattered green/amber/red classes.
- **Tabular nums everywhere** they belong via `font-variant-numeric: tabular-nums`.

## Bugs fixed along the way

1. **AppShell breadcrumb.** Old regex matched only `project-new`; new version matches any `/deals/:id`.
2. **ScoreBar null safety.** Pillar stubs with `score === null` no longer crash.
3. **Overview confidence detection.** EBITDA-margin confidence now checks warnings explicitly instead of substring-matching "ebitda".
4. **Hero-metric alignment.** KPI value and confidence dot share a baseline; the dot no longer reads as a bullet.
5. **Deal header duplication.** The old `h1 + sector` above the tabs is hidden on Overview (where the new hero owns it) and restyled on other tabs.

## Components you can use everywhere

```tsx
import { Card, Eyebrow, KpiTile, StatusPill, DeltaArrow, StackedBar, ConcentrationCurve } from './components/primitives'
import RatingBadge from './components/RatingBadge'
import ScoreBar from './components/ScoreBar'
import ConfidenceDot from './components/ConfidenceDot'

<Card title={<Eyebrow>Anything</Eyebrow>} action={<button>…</button>}>…</Card>
<KpiTile label="EBITDA margin" value="14%" sub="Floor 12%" actual={14} threshold={12} conf="high" />
<RatingBadge rating="BBB" size="lg" />
<ScoreBar score={68} />
<StatusPill status="PASS" />
```

All consume the same CSS variables — adjust once in `ares.css` and the whole app follows.
