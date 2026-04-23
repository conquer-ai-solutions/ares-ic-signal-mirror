# UX Design Specification
**Owner:** Dale Parr
**Client:** Ares Management
**Purpose:** Frontend design for credit quality assessment POC
**Audience:** Investment professionals — analysts, associates, VPs, IC committee
**Due:** 4 Apr 2026 (POC demo)
**Status:** Draft

---

## Design Principles

1. **IC-grade density** — these users read Bloomberg terminals. Information-dense layouts are expected; sparse consumer UX will feel lightweight.
2. **Numbers first** — the score, the rating, the margin. Lead with the number; context follows.
3. **Auditable by default** — every extracted value shows its source and confidence level. This is non-negotiable for IC use.
4. **Editable config, visible version** — sector parameters are always visible alongside scores so a reader can see what assumptions generated the output.
5. **No decorative chrome** — no hero images, gradient banners, or marketing spacing. Restraint is credibility.

---

## Visual Language

### Colour palette

| Token | Hex | Usage |
|---|---|---|
| `navy-900` | `#0B1929` | Primary nav background, headers |
| `navy-800` | `#132238` | Secondary nav, card headers |
| `navy-700` | `#1A3050` | Hover states, borders |
| `gold-500`  | `#C9A84C` | Accent — ratings, active tab, key figures |
| `gold-300`  | `#E8D08A` | Hover on gold elements |
| `slate-50`  | `#F8FAFC` | Page background |
| `slate-100` | `#F1F5F9` | Card backgrounds |
| `slate-200` | `#E2E8F0` | Borders, dividers |
| `slate-600` | `#475569` | Secondary text |
| `slate-900` | `#0F172A` | Primary text |
| `green-600` | `#16A34A` | Score above benchmark |
| `amber-500` | `#F59E0B` | Warning, medium confidence, C rating |
| `red-600`   | `#DC2626` | Hard floor breach, D rating, low confidence |
| `white`     | `#FFFFFF` | Card surfaces |

### Rating colours

| Rating | Colour |
|---|---|
| A   | `green-600` |
| B+  | `green-600` (muted) |
| B   | `amber-500` |
| C   | `amber-600` |
| D   | `red-600` |

### Typography

- **Font:** Inter (system fallback: -apple-system, sans-serif)
- **Display / Rating:** Inter 700, 48px — the overall rating badge
- **Heading:** Inter 600, 16–20px
- **Body:** Inter 400, 13–14px
- **Table:** Inter 400 (numbers: tabular-nums), 13px
- **Label / meta:** Inter 500, 11px, uppercase, letter-spacing 0.05em
- **Mono / source ref:** JetBrains Mono, 11px

### Confidence indicators

| Level | Display |
|---|---|
| High | Green dot `●` |
| Medium | Amber dot `●` |
| Low | Red dot `●` — + tooltip explaining gap |
| n/a | Em dash `—` |

---

## Information Architecture

```
/                          → redirect to /deals
/deals                     → Deal pipeline list
/deals/:id                 → Deal detail (tabbed)
  /deals/:id/overview      → Summary + credit rating card
  /deals/:id/pl            → P&L tab — historical financials
  /deals/:id/credit        → Credit quality pillar detail
  /deals/:id/benchmarking  → Peer comparison table
  /deals/:id/diligence     → Key risk areas
/config                    → Sector config editor
```

---

## Layout Shell

```
┌─────────────────────────────────────────────────────────────────┐
│ ■ ARES  [nav label]                        [user ▾]  [⚙ Config] │  ← Top bar: navy-900, 48px
├──────────┬──────────────────────────────────────────────────────┤
│          │                                                        │
│  Deals   │                  [Main content area]                   │
│          │                                                        │
│  Config  │                                                        │
│          │                                                        │
│          │                                                        │
└──────────┴──────────────────────────────────────────────────────┘
  64px wide   Remaining width
  Left nav    White background, slate-50
```

Left nav: narrow icon + label, navy-900 background, gold-500 active indicator.

---

## Screen 1 — Deal Pipeline (`/deals`)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  Deal Pipeline                               [+ New Deal]     │
│  ● Deals │  ──────────────────────────────────────────────────────────  │
│  Config  │  Filter:  [Sector ▾]  [Status ▾]  [Rating ▾]    [Search...]  │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ DEAL             SECTOR      EV       RATING   STATUS  │  │
│          │  │ ─────────────────────────────────────────────────────  │  │
│          │  │ Project NEW      Hard FM     £72.7m   B+  ●   IC Ready │  │
│          │  │ IMO Car Wash     Auto Svcs   TBD       —  ─   DD       │  │
│          │  │ [deal name]      [sector]    [ev]      [r]     [status] │  │
│          │  └────────────────────────────────────────────────────────┘  │
│          │                                                                │
└──────────┴──────────────────────────────────────────────────────────────┘
```

**Table columns:** Deal name (link) / Sector / EV / Credit Rating (badge) / Pipeline status / Owner / Last updated

**Status badges:** `DD` (slate) · `IC Prep` (amber) · `IC Ready` (green) · `Closed` (navy)

**Rating badge:** Solid pill — colour from rating colour map above. Greyed out (`—`) if score not yet generated.

---

## Screen 2 — Deal Detail: Overview (`/deals/:id/overview`)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  ← Deals  /  Project NEW                                      │
│  ● Deals │  ─────────────────────────────────────────────────────────── │
│  Config  │  [Overview] [P&L] [Credit Quality] [Benchmarking] [Diligence] │
│          │  ─────────────────────────────────────────────────────────── │
│          │                                                                │
│          │  ┌─────────────────────┐  ┌──────────────────────────────┐   │
│          │  │ CREDIT QUALITY      │  │ DEAL SNAPSHOT                │   │
│          │  │                     │  │                              │   │
│          │  │     B+              │  │ Sector     Hard FM           │   │
│          │  │  ━━━━━━━━━━━━░░░    │  │ Geography  UK                │   │
│          │  │  Score: 67 / 100    │  │ Ownership  Sponsor Owned     │   │
│          │  │                     │  │ EV         £59m + £13.7m EO  │   │
│          │  │  Financials  72     │  │ FY End     December          │   │
│          │  │  Market      58     │  │ Period     FY25A             │   │
│          │  │  ESG         —      │  │                              │   │
│          │  │  Cyber       —      │  │                              │   │
│          │  │  AI Risk     —      │  │                              │   │
│          │  │                     │  │                              │   │
│          │  │  Config: hard_fm    │  │                              │   │
│          │  │  Version: 2026-Q1   │  │                              │   │
│          │  └─────────────────────┘  └──────────────────────────────┘   │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ KEY METRICS                                            │  │
│          │  │                                                        │  │
│          │  │  Revenue      EBITDA margin   Gross margin   Rev CAGR  │  │
│          │  │  £65m         14%             32%            6%        │  │
│          │  │  FY25A   ●    vs 12% min ●    vs 28% min ●  vs 4% ●   │  │
│          │  └────────────────────────────────────────────────────────┘  │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ FLAGS                                                  │  │
│          │  │ ○ Revenue model: 69% installation — below contracted   │  │
│          │  │   revenue threshold (15%). Lumpy revenue risk.         │  │
│          │  │ ○ OCF / FCF not extracted — source data pending        │  │
│          │  └────────────────────────────────────────────────────────┘  │
└──────────┴──────────────────────────────────────────────────────────────┘
```

**Credit Quality card:** Left-dominant. Rating badge = 48px bold, gold-500 border, colour-coded. Pillar scores as simple numbers with bar indicator. Config version always visible.

**Key metrics strip:** 4 KPIs in a horizontal band. Each shows value, period, confidence dot, and delta vs. threshold.

**Flags panel:** Bullet list of auto-generated warnings from hard floor breaches and low-confidence extractions.

---

## Screen 3 — P&L Tab (`/deals/:id/pl`)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  Project NEW  /  P&L                                          │
│  ● Deals │  ─────────────────────────────────────────────────────────── │
│  Config  │  [Overview] [P&L] [Credit Quality] [Benchmarking] [Diligence] │
│          │  ─────────────────────────────────────────────────────────── │
│          │                                                                │
│          │  ┌───────────────────────────────────────────────────────┐   │
│          │  │                          [£m ▾]  [Show margins ✓]     │   │
│          │  │  P&L SUMMARY             FY23A   FY24A   FY25A   LTM  │   │
│          │  │  ─────────────────────────────────────────────────── │   │
│          │  │  Revenue                  —       —      65.0    —    │   │
│          │  │  Gross Profit             —       —      21.0    —    │   │
│          │  │    Gross Margin %         —       —      32%     —    │   │
│          │  │  Central Overheads        —       —      12.0    —    │   │
│          │  │    Overheads % Rev        —       —      18%     —    │   │
│          │  │  EBITDA                   —       —       9.3    —    │   │
│          │  │    EBITDA Margin %        —       —      14%     —    │   │
│          │  │  Capex                    —       —       0.4    —    │   │
│          │  │  OCF                      —       —       —      —    │   │
│          │  │  FCF                      —       —       —      —    │   │
│          │  │  ─────────────────────────────────────────────────── │   │
│          │  │  Revenue CAGR (3yr)                      6%          │   │
│          │  │  EBITDA CAGR (3yr)                      16%          │   │
│          │  └───────────────────────────────────────────────────────┘   │
│          │                                                                │
│          │  [Confidence: ● High  ● Medium  ● Low  ─ Not extracted]       │
│          │                                                                │
│          │  ┌───────────────────────────────────────────────────────┐   │
│          │  │  Revenue & EBITDA trend     [Bar ▾]                   │   │
│          │  │                                                        │   │
│          │  │  65 ┤                          █                      │   │
│          │  │     │                      █   █                      │   │
│          │  │     │                  █   █   █                      │   │
│          │  │  0  └──────────────────────────── FY23 FY24 FY25     │   │
│          │  │     ─ Revenue  ─ EBITDA                               │   │
│          │  └───────────────────────────────────────────────────────┘   │
└──────────┴──────────────────────────────────────────────────────────────┘
```

**Table behaviour:**
- Cells with `—` are not-yet-extracted (greyed, dashed border)
- Hover on any value → tooltip: source document, page, table name, confidence level
- Margin % rows are derived (shown in italic, slate-600)
- CAGR rows are derived, shown at bottom of table with separator

**Chart:** Recharts bar chart. Revenue as taller bar (navy-800), EBITDA as overlay bar (gold-500). Chart toggle: Bar / Line / Table-only.

---

## Screen 4 — Credit Quality Tab (`/deals/:id/credit`)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  Project NEW  /  Credit Quality                               │
│  ● Deals │  ─────────────────────────────────────────────────────────── │
│  Config  │  [Overview] [P&L] [Credit Quality] [Benchmarking] [Diligence] │
│          │  ─────────────────────────────────────────────────────────── │
│          │                                                                │
│          │  ┌──────────────────────┐  ┌─────────────────────────────┐   │
│          │  │ OVERALL              │  │ SECTOR CONFIG               │   │
│          │  │                      │  │                             │   │
│          │  │     B+               │  │ Sector    hard_fm           │   │
│          │  │  Score: 67 / 100     │  │ Version   2026-Q1           │   │
│          │  │                      │  │ Weights   Fin 40% Mkt 30%   │   │
│          │  │  ████████░░  67      │  │           ESG 10% Cyb 10%   │   │
│          │  └──────────────────────┘  │           AI  10%           │   │
│          │                            │                             │   │
│          │                            │  [View full config →]       │   │
│          │                            └─────────────────────────────┘   │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ ⚠ HARD FLOOR CHECKS                                   │  │
│          │  │                                                        │  │
│          │  │ ✓  Customer concentration (Top 5)   35%   < 60%  PASS │  │
│          │  │ ✓  Contracted revenue %             n/a   > 15%  n/a  │  │
│          │  │ ✓  Self-delivered %                 46%   > 30%  PASS │  │
│          │  └────────────────────────────────────────────────────────┘  │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ FINANCIALS                                   72 / 100  │  │
│          │  │ Weight: 40%     ████████████████░░░░░░░░               │  │
│          │  │                                                        │  │
│          │  │ Metric                  Value    Benchmark  Δ    Score │  │
│          │  │ ─────────────────────────────────────────────────────  │  │
│          │  │ Revenue CAGR vs market  +2.5pp   ≥ 4.0%    ▲    85  ● │  │
│          │  │ EBITDA CAGR             16%      —          —    80  ● │  │
│          │  │ EBITDA margin           14%      ≥ 12%      ▲    72  ● │  │
│          │  │ Gross margin            32%      ≥ 28%      ▲    80  ● │  │
│          │  │ Central overheads       18%      < 20%      ▲    68  ● │  │
│          │  │ OCF margin              —        ≥ 6%       —    —   ● │  │
│          │  │ FCF margin              —        ≥ 3%       —    —   ● │  │
│          │  └────────────────────────────────────────────────────────┘  │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ MARKET                                       58 / 100  │  │
│          │  │ Weight: 30%     ████████████░░░░░░░░░░░░               │  │
│          │  │                                                        │  │
│          │  │ Metric                  Value    Benchmark  Δ    Score │  │
│          │  │ ─────────────────────────────────────────────────────  │  │
│          │  │ Revenue model quality   31% maint ≥ 15% ctd  ▲    55  ● │  │
│          │  │ Customer concentration  35% top5  < 60%       ▲    70  ● │  │
│          │  │ Self-delivery           46%       ≥ 30%       ▲    68  ● │  │
│          │  │ End-market diversity    7 sectors —           —    65  ● │  │
│          │  │ Market growth rate      4.0%      ≥ 4.0%      ═    60  ● │  │
│          │  │ Customer retention GRR  —         ≥ 85%       —    —   ● │  │
│          │  └────────────────────────────────────────────────────────┘  │
│          │                                                                │
│          │  ┌────────────────────────────────────────────────────────┐  │
│          │  │ ESG     — Pending assessment                           │  │
│          │  │ CYBER   — Pending assessment                           │  │
│          │  │ AI RISK — Pending assessment                           │  │
│          │  └────────────────────────────────────────────────────────┘  │
└──────────┴──────────────────────────────────────────────────────────────┘
```

**Pillar cards:** Collapsible. Score + weight visible in header at all times. Signal table expands below.

**Score bar:** Horizontal progress bar, navy-800 fill, max width = 100. Score shown as number alongside.

**Δ column:** ▲ above benchmark (green), ▼ below benchmark (red), ═ at benchmark (amber).

**Confidence dot:** On every signal row. Click → drawer showing source document.

**Stub pillars:** Flat card, muted styling, "Pending assessment" label with no score bar.

---

## Screen 5 — Benchmarking Tab (`/deals/:id/benchmarking`)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  Project NEW  /  Benchmarking                                 │
│  ● Deals │  ─────────────────────────────────────────────────────────── │
│  Config  │  [Overview] [P&L] [Credit Quality] [Benchmarking] [Diligence] │
│          │  ─────────────────────────────────────────────────────────── │
│          │                                                                │
│          │  Hard FM comparables  ·  UK  ·  Primary buyout peer set       │
│          │                                                                │
│          │  ┌──────────────────────────────────────────────────────┐    │
│          │  │                      BMSI    EconWise  Oak     NEW ◀  │    │
│          │  │  ───────────────────────────────────────────────────  │    │
│          │  │  FINANCIALS                                           │    │
│          │  │  Revenue              £36.5m  £4.7m   £23.8m  £65m   │    │
│          │  │  EBITDA                £3.3m  £1.5m    £4.1m  £9.3m  │    │
│          │  │  Gross margin            31%    45%      32%    32%   │    │
│          │  │  EBITDA margin            9%    29%      17%    14%   │    │
│          │  │  Overheads % rev         22%    20%      15%    18%   │    │
│          │  │                                                       │    │
│          │  │  FINANCIAL KPIs                                       │    │
│          │  │  Revenue CAGR           7.1%  39.8%      6%      6%   │    │
│          │  │  EBITDA CAGR            8.4%   391%   11.8%    16%    │    │
│          │  │                                                       │    │
│          │  │  OPERATIONAL                                          │    │
│          │  │  Revenue mix          100% H  100% H  100% H  100% H │    │
│          │  │  Contracted rev %       20%     n/a     n/a     n/a   │    │
│          │  │  Self-delivered          72%     n/a      0%     46%  │    │
│          │  │  Route: end-client       27%     44%     86%     47%  │    │
│          │  │                                                       │    │
│          │  │  CUSTOMERS                                            │    │
│          │  │  Top 5 concentration    26%     n/a     97%     35%   │    │
│          │  │  Avg relationship      >5yr     n/a    11yr     n/a   │    │
│          │  │  GRR                    90%     n/a     n/a     n/a   │    │
│          │  │  NRR                  101.7%    n/a     n/a     n/a   │    │
│          │  └──────────────────────────────────────────────────────┘    │
└──────────┴──────────────────────────────────────────────────────────────┘
```

**Column treatment:** Project NEW column is highlighted (gold-500 left border, slate-100 background). Header bold. Other columns normal weight.

**n/a cells:** Rendered as `—`, greyed. No blank cells — always explicit.

**Peer median row:** Optional calculated row (median of comparables excluding NEW) shown at bottom of each section in italics.

**EconWise CAGR note:** 391% EBITDA CAGR rendered with a `ⓘ` tooltip: "Base effect — low starting EBITDA. Excluded from peer median calculation."

---

## Screen 6 — Config Editor (`/config`)

```
┌──────────┬──────────────────────────────────────────────────────────────┐
│          │  Sector Configuration                                          │
│  Deals   │  ─────────────────────────────────────────────────────────── │
│  ● Config│  [hard_fm ▾]      Version: 2026-Q1    Last edited: Dale · 2h  │
│          │  ─────────────────────────────────────────────────────────── │
│          │                                                                │
│          │  ┌─── PILLAR WEIGHTS ────────────────────────────────────┐   │
│          │  │                                                        │   │
│          │  │  Financials   [━━━━━━━━━━●━━━░░░░]  40%               │   │
│          │  │  Market       [━━━━━━━━●━━━░░░░░░]  30%               │   │
│          │  │  ESG          [━━━━●░░░░░░░░░░░░░]  10%               │   │
│          │  │  Cyber        [━━━━●░░░░░░░░░░░░░]  10%               │   │
│          │  │  AI Risk      [━━━━●░░░░░░░░░░░░░]  10%               │   │
│          │  │                                                        │   │
│          │  │  Total: 100%  ✓                      [Reset defaults]  │   │
│          │  └────────────────────────────────────────────────────────┘  │
│          │                                                                │
│          │  ┌─── THRESHOLDS ─────────────────────────────────────────┐  │
│          │  │                                                         │  │
│          │  │  Max customer concentration (Top 5)      [  60  ] %    │  │
│          │  │  Min contracted revenue %                [  15  ] %    │  │
│          │  │  Max leverage                            [ 4.0  ] x    │  │
│          │  │  Min self-delivered %                    [  30  ] %    │  │
│          │  │  Min revenue CAGR                        [ 4.0  ] %    │  │
│          │  │  Min EBITDA margin                       [  12  ] %    │  │
│          │  │  Min gross margin                        [  28  ] %    │  │
│          │  │  Min OCF margin                          [ 6.0  ] %    │  │
│          │  │  Min FCF margin                          [ 3.0  ] %    │  │
│          │  │  Min GRR (where available)               [  85  ] %    │  │
│          │  │  Max staff churn                         [  20  ] %    │  │
│          │  └─────────────────────────────────────────────────────────┘ │
│          │                                                                │
│          │  ┌─── BENCHMARKS ─────────────────────────────────────────┐  │
│          │  │  Market growth rate (Hard FM, UK)        [ 4.0  ] %    │  │
│          │  │  Sector EBITDA median                    [  15  ] %    │  │
│          │  │  Sector gross margin median              [  32  ] %    │  │
│          │  │  Sector revenue CAGR                     [ 6.0  ] %    │  │
│          │  └─────────────────────────────────────────────────────────┘ │
│          │                                                                │
│          │  [Save as 2026-Q2]          [Discard changes]  [Save]         │
└──────────┴──────────────────────────────────────────────────────────────┘
```

**Behaviour:**
- Sliders for weights — total must equal 100% (live validation, error if not)
- Number inputs for thresholds — inline validation (e.g. cannot set max concentration > 100)
- Save creates a new version record — previous version preserved, not overwritten
- Version dropdown shows history: `2026-Q1 (current)` · `2025-Q4` · `2025-Q3`
- "Last edited by" shown — name + time, read-only

---

## Component Inventory

### Layout
- `AppShell` — top bar + left nav + content area
- `PageHeader` — breadcrumb + deal name + tab strip
- `TabStrip` — deal detail tab navigation

### Deal Pipeline
- `DealTable` — sortable, filterable list
- `DealRow` — single row with rating badge
- `RatingBadge` — colour-coded pill (A / B+ / B / C / D / —)
- `StatusBadge` — pipeline status pill

### Deal Overview
- `CreditScoreCard` — overall rating + pillar summary
- `DealSnapshotCard` — sector, EV, ownership, period
- `KeyMetricsStrip` — 4 KPI cells with confidence dots
- `FlagsPanel` — auto-generated warning list

### P&L
- `PLTable` — year-keyed rows, confidence per cell, hover tooltip
- `PLChart` — recharts bar/line combo (Revenue + EBITDA)
- `ConfidenceLegend` — dot key
- `SourceTooltip` — document / page / table on hover

### Credit Quality
- `OverallScorePanel` — rating badge + score bar
- `ConfigSummaryPanel` — sector, version, weights
- `HardFloorChecks` — threshold check list with pass/fail
- `PillarCard` — collapsible pillar with score bar + signal table
- `SignalRow` — metric / value / benchmark / Δ / score / confidence
- `StubPillarCard` — ESG / Cyber / AI pending state

### Benchmarking
- `ComparableTable` — sectioned table, NEW column highlighted
- `ComparableCell` — value with n/a handling
- `PeerMedianRow` — italicised calculated row

### Config
- `WeightSlider` — labelled slider with % display + total validation
- `ThresholdInput` — labelled number input with unit
- `VersionDropdown` — version history selector
- `ConfigChangeLog` — who changed what, when

---

## Interaction Patterns

### Source attribution (hover)
Every extracted cell in the P&L table and every signal row in the Credit Quality tab has a hover state that reveals:
```
Source: IMO_DD_Report.pdf · Page 14 · Table: "Historical P&L"
Confidence: High  ●
Extracted: 24 Mar 2026 14:32
```
Implemented as a `Tooltip` component that appears on hover, not click — keeps the flow fast.

### Confidence dot click
Clicking any confidence dot opens a right-side drawer showing:
- Full source document reference
- Raw extracted text
- Derivation formula (if derived)
- Option to flag for analyst review

### Config edit guard
If a deal's credit score was generated with `2026-Q1` and the config is subsequently edited, the score card shows:
```
⚠ Score generated with 2026-Q1. Config updated to 2026-Q2. [Recalculate →]
```

### Empty state (no data extracted yet)
P&L table with all `—` cells shows a top banner:
```
No financial data extracted yet.  [Upload documents →]
```

---

## POC Scope (4 Apr demo)

Build in this order — each is independently demoable:

| Priority | Screen | Notes |
|---|---|---|
| 1 | Deal Pipeline | Static list, 2 deals (Project NEW + IMO stub) |
| 2 | Deal Overview | Seeded Project NEW data; credit score card |
| 3 | Credit Quality tab | Full pillar detail; hard floor checks; stub pillars |
| 4 | P&L tab | Seeded FY25A data; chart; confidence dots (all High for seed) |
| 5 | Benchmarking tab | BMSI / EconWise / Oak vs NEW from Appendix II |
| 6 | Config editor | Read-only display for demo; edit flow as stretch |

**What to skip for POC:** Document upload, source attribution drawer, config version history, analyst review queue.
