# Design System: Token Specification (Phase B.1)

Specification of the design tokens for the Krify PMS frontend, prepared from the available Figma designs.

Related documents: [Architecture](architecture.md) · [Frontend foundation](frontend-foundation.md) · [Development guide](development-guide.md) · [README](../README.md)

> **Status: tokens implemented (Phases B.2.1 and B.2.2) and the eight existing shared UI components restyled with them (Phase C).** The semantic color tokens live in `src/shared/styles/theme.css`; the components in `src/shared/ui/` use them (section 14). Apart from the brand color and the Figma-verified values, token values are **project-owner-approved provisional defaults, not designer-confirmed**. Inter is registered but **not applied** to any page. Phases D.1 to D.3 added the presentational `AppHeader`, `PrimarySidebar` and `SecondarySidebar` (sections 15 to 17), and **Phase E integrated them into `MainLayout` as the application shell (section 18), so they now render in the running application**. Phase 1.1 added the public **Login page** in the new `auth` module (section 20). Phase 2.1 added the shared `Dialog`, `Badge` and `Avatar` and a development-only preview (section 21). Not implemented: production navigation beyond Home, new components (switch, tabs, tables, avatar groups), icon-only and ghost buttons, dark mode, and business status or priority colors. Sections 3 to 11 are the Phase B.1 specification and keep their original wording; sections 13 and 14 are current.

## 1. How to read this document

| Status                 | Meaning                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Approved**           | A decision recorded from the project owner (for example the brand color).                                          |
| **Observed**           | An exact value read from Figma node data (design context). It is a fact about the file, not a confirmed intent.    |
| **Observed (approx.)** | A color sampled from rendered screenshot pixels. Approximate: anti-aliasing and scaling can shift values slightly. |
| **Inferred**           | A value derived by calculation (for example a measured value divided by a scale factor). Not designer-confirmed.   |
| **Proposed**           | A token name or value suggested here for review.                                                                   |
| **Pending**            | Needs a designer or team decision before it can be implemented.                                                    |

Rules applied throughout: exact Figma values, inferred normalized values, existing frontend values and designer-confirmed values are kept in separate columns or sections, and inferred values are never presented as confirmed.

## 2. Evidence inspected, and what could not be inspected

Figma file `PMS-Tool` (page "Page 3", node `116:2`). The file contains no Figma variables (`get_variable_defs` returned an empty result on the Home frame), and its layers look like HTML-to-Figma imports (names such as `Html → Body`, `Container`, `Link - …`). The values below therefore come from raw layer styles, not from named styles or tokens.

| Evidence                             | Node       | How it was read                       |
| ------------------------------------ | ---------- | ------------------------------------- |
| Home screen (1920 px)                | `132:624`  | Screenshot; sizes from layer metadata |
| Header                               | `139:1184` | Design context (exact styles)         |
| Primary icon rail                    | `139:582`  | Design context (exact styles)         |
| Secondary workspace sidebar          | `132:683`  | Design context (exact styles)         |
| Greeting and action buttons          | `132:786`  | Design context (exact styles)         |
| Projects table header row            | `132:932`  | Design context (exact styles)         |
| Project list screen                  | `139:11`   | Screenshot; sizes from layer metadata |
| Create Project dialog                | `146:3875` | Design context (exact styles)         |
| Create Project screen                | `146:3914` | Screenshot                            |
| Task detail with dependencies dialog | `200:542`  | Screenshot                            |
| Login                                | `116:3`    | Screenshot                            |

**Blocker encountered.** During this phase the Figma MCP reached its tool-call limit for the file's seat (a View seat on a Professional plan), so further design-context reads were refused. No retry loop was attempted. As a result, the following were **not** read from exact node styles: card containers (`132:806`), table body rows, status and priority chips, view tabs, toolbar buttons and the task-detail screen. Colors for those come from screenshot pixels and are marked **Observed (approx.)**; radii, shadows and dimensions for them are **Pending**. The onboarding and project-wizard frames on Page 1 were not inspected.

The "Click up" page and the "From Asana" images in the file are competitor reference screenshots, not specifications.

## 3. Existing frontend versus Figma

The existing frontend is the neutral foundation described in [Frontend foundation](frontend-foundation.md): Tailwind v4.3.5 defaults, no custom theme, no font file, and no application shell.

| Aspect                | Existing frontend                                                                                                     | Figma (observed)                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Primary action color  | `slate-900` background on the primary Button                                                                          | `#0052ff`                                                                                                     |
| Font                  | Tailwind default sans stack (no font file)                                                                            | Inter (Regular, Medium, SemiBold, Bold)                                                                       |
| Body and control text | 14 px (`text-sm`)                                                                                                     | 14.274 px (Home) and 16.509 px (dialog) on the canvas; see section 5                                          |
| Headings              | `font-semibold`, `text-2xl` / `sm:text-3xl`, no tracking                                                              | Bold, letter spacing `-0.025em`                                                                               |
| Form-control border   | `slate-500` (about `#62748e`)                                                                                         | `#cbd5e1`, which fails the 3:1 control-boundary contrast                                                      |
| Placeholder           | `slate-500`                                                                                                           | `#94a3b8`, which fails the 4.5:1 text contrast                                                                |
| Control height        | About 38 px (`py-2`, 20 px line height, 1 px borders)                                                                 | 56.601 px canvas in the dialog; 48 px inferred                                                                |
| Control radius        | 6 px (`rounded-md`)                                                                                                   | 14.15 px canvas in the dialog; 12 px inferred                                                                 |
| Focus indicator       | 2 px outline, 2 px offset, `slate-900` (`red-600` for errors)                                                         | Not designed                                                                                                  |
| Card                  | `rounded-xl`, `border-slate-200`, `shadow-sm`, white on `slate-50`                                                    | Pending (card node not read); page area looks like about `#f8f9fd`                                            |
| Error color           | `red-600`                                                                                                             | `#ef4444` on the required asterisk; error text and borders not designed                                       |
| Disabled              | `opacity-60`, `slate-100` background                                                                                  | Only the switch "off" track (`#cbd5e1`); other disabled states not designed                                   |
| Layout                | Before Phase E: single centered page; `MainLayout` rendered only an `Outlet`. Now: the application shell (section 18) | Icon rail, secondary sidebar, header, content area (Phase E: implemented with a minimal navigation inventory) |
| Icons                 | `lucide-react` installed but unused                                                                                   | Outline icons; library not stated                                                                             |

## 4. Scale findings

Figma's exported numbers are fractional (for example `14.274`, `9.516`, `37.734`). Dividing them by a per-frame factor gives whole numbers, so each frame looks like a capture at a different zoom. This is **inferred**, not stated in the file.

| Frame                            | Factor (inferred) | Examples (measured ÷ factor)                                                                                                                                                                                                                                                                                              |
| -------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home `132:624` (header, content) | 1.1895            | text 14.274 → 12, 19.033 → 16, 23.791 → 20, 11.895 → 10, 13.085 → 11; radius 9.516 → 8, 4.758 → 4; border 1.19 → 1; padding 9.516 → 8, 7.137 → 6                                                                                                                                                                          |
| Home icon rail `139:582`         | 1.1719            | tile 42.188 → 36, icon 23.438 → 20, radius 9.375 → 8                                                                                                                                                                                                                                                                      |
| Create Project dialog `146:3875` | about 1.179       | title 28.3 → 24; label and input text 16.509 → 14; helper 14.15 → 12; input height 56.601 → 48; input radius 14.15 → 12; dialog radius 28.3 → 24; switch 56.601 × 33.017 → 48 × 28; button padding 37.734 × 11.792 → 32 × 10; field gap 23.584 → 20; shadow `0 29.48 58.959 -14.15 rgba(0,0,0,.25)` → `0 25px 50px -12px` |
| Project list `139:11`            | 1.171875          | button height 37.5 → 32, search 42.1875 → 36, "Add task" 39.844 → 34, avatars 32.813 → 28                                                                                                                                                                                                                                 |

Observations that follow from this, all **inferred**:

- The normalized values are the same as Tailwind's default scale (text 10/11/12/14/16/20/24, radius 4/8/12/24, and a dialog shadow identical to `shadow-2xl`). That makes the whole-number reading likely, but it is still unconfirmed.
- **The frames do not agree on the base text size.** After division, Home body text is 12 px while the dialog's label and input text is 14 px. Both cannot be "the" body size. This blocks any type-scale token.
- Letter spacing and line heights are scale-free **ratios**, so they are exact: headings `-0.025em` (`-0.4758 ÷ 19.033`, `-0.5948 ÷ 23.791`, `-0.7075 ÷ 28.3`), uppercase labels `+0.05em` (`0.5948 ÷ 11.895`, `0.6542 ÷ 13.085`), and line heights of about 1.333 (small text), 1.4286 (14 px), 1.25 (helper) and 1.4 (large headings).

### Consequences of each typography option

| Option                                                                                         | Consequence                                                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Use the literal canvas values (14.274 px and so on)                                         | Matches the 1920 px canvas exactly. Produces fractional pixel sizes that fit no standard scale. If the designer meant the normalized sizes, the UI is about 17 to 19 percent too large.    |
| B. Use the normalized values per frame                                                         | Gives clean numbers, but Home's 12 px body is smaller than today's 14 px (denser, smaller text) and conflicts with the dialog's 14 px. It cannot be adopted until one base size is chosen. |
| C. Keep the existing 14 px body and adopt only confirmed Figma values (colors, font, tracking) | No layout shift and no readability regression. May differ from the design's density until the designer confirms sizes.                                                                     |

**Proposal (not a decision):** option C for the first implementation step. Do not reduce body text from 14 px to 12 px without design confirmation, and do not automatically snap fractional values to a 4 px scale.

## 5. Token inventory

Column key: **Figma** is the exact or approximate observed value; **Existing** is today's frontend; **Token** and **Value** are the proposal; **Evidence** uses the node IDs from section 2 (`px` means a screenshot pixel sample); **A11y** summarizes contrast, computed from the hex values (WCAG 2.2: text 4.5:1, large text 3:1, non-text 3:1).

### 5.1 Colors

| Role                              | Figma                                                             | Existing                    | Token (proposed)             | Value (proposed)             | Evidence                          | Status                                | A11y                                                                                             |
| --------------------------------- | ----------------------------------------------------------------- | --------------------------- | ---------------------------- | ---------------------------- | --------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Brand / primary                   | `#0052ff`                                                         | none (primary is slate-900) | `--color-brand`              | `#0052ff`                    | `132:800`, `139:582`, `146:3911`  | **Approved**; **Implemented** (B.2.1) | White on brand 5.75; brand on white 5.75                                                         |
| Brand hover                       | not designed                                                      | `slate-700` (primary hover) | `--color-brand-hover`        | none                         | none                              | **Pending**                           | Must be chosen by the designer, not derived silently                                             |
| Brand active (pressed)            | not designed                                                      | none                        | `--color-brand-active`       | none                         | none                              | **Pending**                           | Same                                                                                             |
| Brand subtle (active nav)         | `#eff6ff`                                                         | none                        | `--color-brand-subtle`       | `#eff6ff`                    | `132:695`                         | Observed; token **Proposed**          | Brand text on it 5.29                                                                            |
| Text strong (headings, labels)    | `#0f172a`                                                         | `slate-900`                 | `--color-fg`                 | `#0f172a`                    | `139:1190`, `132:789`, `146:3885` | Observed; token **Proposed**          | On white 17.85                                                                                   |
| Text secondary (nav, body)        | `#475569`                                                         | `slate-600`, `slate-700`    | `--color-fg-secondary`       | `#475569`                    | `132:706`                         | Observed; token **Proposed**          | On white 7.58                                                                                    |
| Text muted (helper, subtitle)     | `#64748b`                                                         | `slate-500`, `slate-600`    | `--color-fg-muted`           | `#64748b`                    | `132:793`, `146:3905`             | Observed; token **Proposed**          | On white 4.76; on `#f8fafc` 4.55; on `#f8f9fd` 4.52                                              |
| Text subtle (labels, placeholder) | `#94a3b8`                                                         | placeholder `slate-500`     | none; use `--color-fg-muted` | `#64748b`                    | `139:1193`, `132:936`, `146:3888` | **Pending**                           | **Fails**: 2.56 on white, 2.45 on `#f8fafc`. Do not implement (see 6)                            |
| Other text greys seen             | `#334155` (button), `#1e293b` (space name)                        | `slate-700`, `slate-800`    | none yet                     | none                         | `132:799`, `132:726`              | **Pending** (merge or keep?)          | 10.35 and 14.63 on white                                                                         |
| Surface                           | `#ffffff`                                                         | `white`                     | `--color-surface`            | `#ffffff`                    | `139:1184`, `132:683`, `146:3875` | Observed; token **Proposed**          | Base for the pairs above                                                                         |
| Surface muted                     | `#f8fafc` (search field)                                          | `slate-50`                  | `--color-surface-muted`      | `#f8fafc`                    | `139:1196`                        | Observed; token **Proposed**          | Muted text on it 4.55                                                                            |
| Page background                   | about `#f8f9fd`                                                   | `slate-50` (`#f8fafc`)      | `--color-page`               | none                         | `px` of `132:624`                 | Observed (approx.); **Pending**       | Exact value not read; muted text on it 4.52                                                      |
| Icon rail                         | `#0052ff`; tile `rgba(255,255,255,.15)`; active tile `#ffffff`    | none                        | none (reuses brand)          | none                         | `139:582`                         | Observed                              | White icons on brand 5.75; inactive icon color not read                                          |
| Header, sidebar                   | `#ffffff` with `#e2e8f0` border                                   | none                        | reuse `surface`, `border`    | none                         | `139:1184`, `132:683`             | Observed                              | See borders                                                                                      |
| Active space overlay              | `rgba(241,245,249,.7)`                                            | none                        | none                         | none                         | `132:722`                         | Observed                              | Decorative fill                                                                                  |
| Border, default                   | `#e2e8f0`                                                         | `slate-200`                 | `--color-border`             | `#e2e8f0`                    | `139:1184`, `132:683`             | Observed; token **Proposed**          | Decorative container edge; not a form-control boundary (see 6)                                   |
| Divider                           | `#f1f5f9`                                                         | none                        | `--color-border-subtle`      | `#f1f5f9`                    | `132:684`, `132:932`              | Observed; token **Proposed**          | Decorative                                                                                       |
| Form-control border               | `#cbd5e1` (dialog); `#e2e8f0` (search)                            | `slate-500`                 | `--color-border-control`     | none (alternative `#7b8ba1`) | `146:3886`, `139:1196`            | **Pending**                           | **Fails** 3:1: `#cbd5e1` 1.48, `#e2e8f0` on `#f8fafc` 1.18                                       |
| Focus indicator                   | not designed                                                      | 2 px `slate-900`            | `--color-focus`              | proposed `#0052ff`           | none                              | **Pending**                           | Brand ring 5.75 on white, 5.47 on page; existing slate-900 17.85                                 |
| Disabled                          | switch off track `#cbd5e1`; others not designed                   | `opacity-60`, `slate-100`   | none                         | none                         | `146:3906`                        | **Pending**                           | Disabled controls are exempt from contrast rules; off track is a state indicator (1.48 vs white) |
| Error                             | `#ef4444` (required asterisk)                                     | `red-600`                   | `--color-danger`             | none                         | `146:3885`                        | Observed; **Pending**                 | `#ef4444` on white 3.76 (large only); `red-600` is about 4.83                                    |
| Status On Time                    | bg `#ecfdf5`, text `#059669`                                      | none                        | `--color-status-*`           | none                         | `px` of `132:624`                 | Observed (approx.); **Pending**       | Text **fails** 4.5 (3.58). Alternative `#047857` gives 5.21                                      |
| Status At Risk                    | bg `#fffbeb`, text `#d97706`                                      | none                        | (same)                       | none                         | `px`                              | Observed (approx.); **Pending**       | **Fails** (3.07). Alternative `#b45309` gives 4.84                                               |
| Status Delayed                    | bg `#fef2f2`, text `#dc2626`                                      | none                        | (same)                       | none                         | `px`                              | Observed (approx.); **Pending**       | **Fails** (4.41). Alternative `#b91c1c` gives 5.91                                               |
| Priority flags                    | Urgent `#ef4444`, High `#f97316`, Medium `#fbbf24`, Low `#10b981` | none                        | `--color-priority-*`         | none                         | `px` of `139:11`                  | Observed (approx.); **Pending**       | Icons beside a text label, so color is not the only cue; icon contrast 3.76, 2.80, 1.67, 2.54    |
| Section chip (purple)             | bg `#f3e8ff`, text `#581c87`                                      | none                        | none                         | none                         | `px` of `139:11`                  | Observed (approx.); **Pending**       | 9.22                                                                                             |
| Avatars, chart colors             | various pastel pairs                                              | none                        | none                         | none                         | `px`                              | **Pending** (out of scope now)        | Palette and any per-user color rule are undecided                                                |
| Informational, warning, success   | partly implied by status colors                                   | none                        | semantic status set          | none                         | n/a                               | **Pending**                           | Not designed as a set                                                                            |

### 5.2 Typography

| Role                       | Figma (canvas)                                            | Existing                             | Token (proposed)       | Value (proposed)                                         | Evidence               | Status                                       | A11y                                       |
| -------------------------- | --------------------------------------------------------- | ------------------------------------ | ---------------------- | -------------------------------------------------------- | ---------------------- | -------------------------------------------- | ------------------------------------------ |
| Font family                | Inter                                                     | Tailwind default sans                | `--font-ui` (see 12.2) | `'Inter Variable', ui-sans-serif, system-ui, sans-serif` | all frames             | Font **Approved** (direction); not installed | Fallbacks keep text readable before load   |
| Weights                    | Regular, Medium, SemiBold, Bold                           | 500, 600 used                        | Tailwind `font-*`      | 400, 500, 600, 700                                       | `139:1190`, `132:700`  | Observed                                     | None                                       |
| Heading, page title        | 23.791 px Bold, line 33.307, tracking -0.025em, `#0f172a` | `text-2xl` 24 px, semibold           | none yet               | size **Pending**; tracking `-0.025em`                    | `132:789`              | Size **Pending**; ratio exact                | Large text (bold, 18.66 px or more)        |
| Dialog title               | 28.3 px Bold, line 37.734, tracking -0.025em              | n/a                                  | none yet               | size **Pending**                                         | `146:3878`             | Size **Pending**                             | Large text                                 |
| Header brand               | 19.033 px Bold, line 28.549, tracking -0.025em            | n/a                                  | none yet               | size **Pending**                                         | `139:1190`             | Size **Pending**                             | n/a                                        |
| Body and nav               | 14.274 px Regular, line 19.033 (about 1.333)              | `text-sm` 14 px, line 20             | none yet               | **Pending** (12 px inferred vs 14 px existing)           | `132:706`              | **Pending**                                  | Minimum size is not set by WCAG; usability |
| Control and label (dialog) | 16.509 px SemiBold, line 23.584 (about 1.4286)            | `text-sm` 14 px                      | none yet               | **Pending** (14 px inferred)                             | `146:3885`             | **Pending**                                  | n/a                                        |
| Helper and caption         | 14.15 px Regular, line 17.688 (1.25)                      | `text-sm` 14 px                      | none yet               | **Pending** (12 px inferred)                             | `146:3905`             | **Pending**                                  | Muted color must stay at least 4.5:1       |
| Table header, small label  | 13.085 px Bold, `#94a3b8`                                 | n/a                                  | none yet               | size **Pending**                                         | `132:936`              | Size and color **Pending**                   | Color fails; see 6                         |
| Uppercase label            | 11.895 px / 13.085 px SemiBold, tracking +0.05em          | n/a                                  | `--tracking-label`     | `0.05em`                                                 | `139:1193`, `132:717`  | Ratio exact; token **Proposed**              | Same color note                            |
| Heading tracking           | -0.025em                                                  | none                                 | `--tracking-heading`   | `-0.025em`                                               | `139:1190`, `146:3878` | Ratio exact; token **Proposed**              | None                                       |
| Button text                | SemiBold 14.274 px (Home) / 16.509 px (dialog)            | `font-medium`, `text-sm`/`text-base` | none yet               | size **Pending**; weight 600 observed                    | `132:799`, `146:3912`  | **Pending**                                  | White on brand 5.75                        |

### 5.3 Spacing and sizing

| Role                    | Figma (canvas)                                  | Inferred (÷ factor) | Existing                             | Token (proposed)            | Status                               |
| ----------------------- | ----------------------------------------------- | ------------------- | ------------------------------------ | --------------------------- | ------------------------------------ |
| Base spacing scale      | not stated                                      | multiples of 4      | Tailwind `--spacing: 0.25rem` (4 px) | keep Tailwind's `--spacing` | Inferred; keep default, no new token |
| Button padding          | 16.653 × 7.137 (Home), 37.734 × 11.792 (dialog) | 14 × 6, 32 × 10     | `px-4 py-2` (md)                     | none yet                    | **Pending** (the two frames differ)  |
| Form field gaps         | 9.433 (label to input), 23.584 (between fields) | 8, 20               | `mt-1`, `mb-1`                       | none yet                    | **Pending**                          |
| Control height          | 56.601 (dialog input), 39.601 (header search)   | 48, about 33        | about 38 px                          | none yet                    | **Pending**                          |
| Content padding         | page content starts about 33 px in              | about 28            | `px-4 py-8` page                     | none yet                    | **Pending**                          |
| Header height           | 66.9 (`139:1184`)                               | about 56            | none                                 | `--header-height`           | Inferred; **Pending**                |
| Icon rail width         | 66 (`139:582`)                                  | 56                  | none                                 | `--rail-width`              | Inferred; **Pending**                |
| Secondary sidebar width | 265.27 (`132:683`)                              | about 223 to 224    | none                                 | `--sidebar-width`           | Inferred; **Pending**                |
| Search max width        | 685.17 (`139:1194`)                             | about 576           | none                                 | none                        | **Pending**                          |

Layout dimensions are used by layout code rather than by utilities, so if adopted they belong in plain CSS custom properties (see 8.3).

### 5.4 Radius, borders, shadows, focus, icons, breakpoints, motion

| Role            | Figma (canvas)                                                | Inferred                             | Existing                  | Token (proposed)        | Status                | Notes                                                            |
| --------------- | ------------------------------------------------------------- | ------------------------------------ | ------------------------- | ----------------------- | --------------------- | ---------------------------------------------------------------- |
| Radius, small   | 4.758                                                         | 4 px                                 | `rounded` (4 px)          | none yet                | **Pending**           | Checkbox, small icon buttons                                     |
| Radius, medium  | 9.516 (Home controls), 14.15 (dialog inputs)                  | 8 px, 12 px                          | `rounded-md` 6 px         | none yet                | **Pending**           | The two frames use different inferred radii for "controls"       |
| Radius, dialog  | 28.3                                                          | 24 px                                | `rounded-xl` 12 px (card) | none yet                | **Pending**           |                                                                  |
| Radius, pill    | 11894 (effectively full)                                      | full                                 | `rounded-full`            | Tailwind `rounded-full` | Observed              | Search field, badges, avatars, switch                            |
| Border width    | 1.19 / 1.179 / 1.18                                           | 1 px                                 | 1 px                      | Tailwind `border`       | Inferred              | Switch border 2.358 is about 2 px                                |
| Shadow, control | `0 1.19 1.19 rgba(0,0,0,.05)`                                 | `0 1px 1px rgba(0,0,0,.05)`          | none                      | none yet                | Inferred; **Pending** | Primary button                                                   |
| Shadow, dialog  | `0 29.48 58.959 -14.15 rgba(0,0,0,.25)`                       | `0 25px 50px -12px` (= `shadow-2xl`) | none                      | none yet                | Inferred; **Pending** |                                                                  |
| Shadow, card    | not read                                                      | n/a                                  | `shadow-sm`               | none                    | **Pending**           | Card node not inspected (rate limit)                             |
| Avatar ring     | `0 0 0 2.379 #f1f5f9`                                         | 2 px                                 | none                      | none                    | Observed              | Decorative                                                       |
| Focus ring      | not designed                                                  | n/a                                  | 2 px width, 2 px offset   | `--color-focus`         | **Pending**           | Width and offset need no change if the existing 2 and 2 are kept |
| Icon sizes      | 16.653, 19.033, 23.791 (Home), 23.438 (rail), 23.584 (dialog) | 14, 16, 20 (rail 20, dialog 20)      | none (no icons)           | none                    | Inferred; **Pending** | Outline style; library not stated                                |
| Breakpoints     | none (frames are 1920 px, two are 1280 px)                    | n/a                                  | Tailwind defaults         | keep Tailwind defaults  | **Pending**           | No tablet or mobile design exists                                |
| Transitions     | none in the designs                                           | n/a                                  | none                      | none                    | Not justified         | Do not add a motion token without a design                       |

## 6. Accessibility findings

Requirements applied (WCAG 2.2 AA): normal text 4.5:1; large text 3:1 (24 px regular or 18.66 px bold or larger); the boundary of a form control and meaningful graphics 3:1; focus indicators 3:1 and always visible. Decorative borders and dividers, and disabled controls, are exempt. Ratios are calculated from the hex values.

| Category                  | Figma value                                 | Ratio                  | Result                                                                 | Accessible alternative (for designer review)                                                                                                             |
| ------------------------- | ------------------------------------------- | ---------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Normal text               | `#94a3b8` labels, placeholder, table header | 2.56 / 2.45            | **Fails**                                                              | `#64748b` (4.76 / 4.55; 4.52 on `#f8f9fd`)                                                                                                               |
| Normal text               | `#64748b`, `#475569`, `#334155`, `#0f172a`  | 4.76 to 17.85          | Passes                                                                 | none needed                                                                                                                                              |
| Normal text on brand      | white on `#0052ff`                          | 5.75                   | Passes                                                                 | none needed                                                                                                                                              |
| Status badge text         | `#059669`, `#d97706`, `#dc2626` on tints    | 3.58, 3.07, 4.41       | **Fail** as normal text; pass only as large text                       | `#047857` (5.21), `#b45309` (4.84), `#b91c1c` (5.91)                                                                                                     |
| Error and required mark   | `#ef4444` on white                          | 3.76                   | Passes only for large text or a non-text mark; **fails** as small text | `#dc2626` (4.83) or `#b91c1c` (6.47) for text; keep a text cue for "required"                                                                            |
| Form-control boundary     | `#cbd5e1` (dialog), `#e2e8f0` (search)      | 1.48, 1.18             | **Fails** 3:1                                                          | `#7b8ba1` (3.47 on white, 3.32 on `#f8fafc`); a fill or other cue also qualifies                                                                         |
| Switch "off" track        | `#cbd5e1` on white                          | 1.48                   | **Fails** as a state indicator                                         | Same darker boundary color                                                                                                                               |
| Priority and status icons | `#ef4444`, `#f97316`, `#fbbf24`, `#10b981`  | 3.76, 2.80, 1.67, 2.54 | Color is not the only cue (text labels are present)                    | Darker variants such as `#c2410c` (5.18), `#a16207` (4.92), `#047857` (5.48) if the icon alone must convey meaning                                       |
| Focus indicator           | not designed                                | n/a                    | **Missing**                                                            | 2 px `#0052ff` outline with a 2 px offset (5.75 on white, 5.47 on `#f8f9fd`, 5.29 on `#eff6ff`); the existing `slate-900` ring is also compliant (17.85) |
| Decorative borders        | `#e2e8f0`, `#f1f5f9` on white               | 1.23, 1.10             | Exempt when purely decorative                                          | none needed; do not use them as the only boundary of a control                                                                                           |
| Disabled controls         | not designed (existing `opacity-60`)        | n/a                    | Exempt                                                                 | Designer should still show a clear disabled style                                                                                                        |

**Not implementable as-is from Figma:** `#94a3b8` for text and placeholders, `#cbd5e1` and `#e2e8f0` as control borders, `#cbd5e1` as the switch off track, and the three status text colors. The existing components already use compliant values (`slate-500` placeholder and border), so adopting the Figma values would be a regression.

**Decisions needing the designer:** the replacement for `#94a3b8` text, the control-boundary color, the status and error text colors, the focus-ring color, and the states that are not designed (hover, pressed, disabled, error).

## 7. Font package: `@fontsource-variable/inter` (evaluated in B.1, installed in B.2.1)

This section is the Phase B.1 evaluation, written from registry metadata before installation. Phase B.2.1 then verified the package again and installed it; the verified facts and the decisions taken are in [section 12.2](#122-inter-font-registered-not-applied). Where the two differ, section 12.2 is authoritative.

| Question                    | Finding                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version                     | 5.3.1, last modified 2026-12-06. No peer dependencies and no `engines` constraint in the metadata.                                                                                                                                                                                                                                             |
| Compatibility               | A plain CSS and font-file package. It is imported from CSS or JavaScript and is bundled by Vite as assets, so it fits the existing Vite 8 and Tailwind v4 setup. Verify the import resolves in B.2.                                                                                                                                            |
| License                     | SIL Open Font License 1.1. The package states copyright 2016 The Inter Project Authors. The license allows self-hosting and bundling; distributing the font files should keep the copyright and license notice with them. Verify in B.2 what notice file ships and whether the production build includes it.                                   |
| Weights                     | Variable `wght` axis (the default import, per the package README). An `opsz` axis also exists in a separate import. Covers 100 to 900, so Figma's Regular, Medium, SemiBold and Bold are all available.                                                                                                                                        |
| Subsets in the package      | `latin`, `latin-ext`, `cyrillic`, `cyrillic-ext`, `greek`, `greek-ext`, `vietnamese`.                                                                                                                                                                                                                                                          |
| Subsets needed              | `latin` covers English UI. Add `latin-ext` only if names or content need accented characters. Cyrillic, Greek and Vietnamese only if those languages are in scope. Language scope is a product decision.                                                                                                                                       |
| Asset impact                | The package is 1,909,097 bytes unpacked across 58 files, which includes every subset. In production the browser downloads only the subsets whose characters appear (by `unicode-range`). The exact emitted bundle size and per-subset woff2 sizes are **unverified**: measure in B.2.                                                          |
| Import and loading strategy | Proposal: import the default `wght` CSS once from `src/shared/styles` before Tailwind, then set `--font-sans`. Prefer importing only the subsets that are needed if the package exposes per-subset CSS (verify in B.2). Confirm `font-display` behavior (the package is expected to use `swap`) and consider preloading only the `latin` file. |
| Offline behavior            | Self-hosted, so it works offline and has no third-party request. Before the font loads, text renders in the fallback stack (`ui-sans-serif, system-ui, sans-serif`), which can cause a small layout shift.                                                                                                                                     |
| Other languages             | Inter does not cover CJK, Arabic, Hebrew, Indic scripts (for example Telugu or Devanagari) or Thai. Those would use the system fallback or a separate font. Whether any is required is **Pending** (product decision).                                                                                                                         |
| Optical size                | Figma's text appears to use a static text cut. The default `wght`-only import avoids the `opsz` axis, which could make large headings render slightly differently. Verify visually in B.2.                                                                                                                                                     |

**Outcome:** the package was approved for installation in Phase B.2.1 and installed (version 5.3.1). See section 12.2 for the verification results and the loading and activation decisions.

## 8. Proposed Tailwind implementation

Only the pieces listed in [section 12](#12-implemented-in-phase-b21) are applied; everything else here is still a proposal. The installed version is Tailwind CSS 4.3.5 with `@tailwindcss/vite`, with no `tailwind.config` file (v4 is configured in CSS).

### 8.1 Verified behavior

These were checked by compiling a sample theme in memory against the installed Tailwind:

- A token in `@theme` produces a utility that reads the variable, for example `--color-brand` gives `.bg-brand { background-color: var(--color-brand) }`, and `--text-body` with `--text-body--line-height` gives a `text-body` utility.
- Tailwind's default palette and scale stay available when only new names are added (the `slate-*` and `text-sm` utilities still compile), so existing components keep working during migration. Do **not** reset a namespace such as `--color-*: initial`.
- Overriding a variable under a selector re-themes the utilities, for example `[data-theme='dark'] { --color-surface: … }`. This is how a future theme can work without touching components.
- **Caveat:** an opacity modifier such as `hover:bg-brand/90` compiles to a literal `color-mix(in srgb, #0052ff 90%, transparent)`, not to the variable, so such a utility would **not** follow a theme override.

### 8.2 Proposed structure (illustrative, not created)

Tokens would live in one place inside the shared layer, for example a `theme.css` imported by `src/shared/styles/index.css`, so there is a single source of truth.

```css
/* src/shared/styles/theme.css (proposed; not created) */
@theme {
  /* Brand (approved) */
  --color-brand: #0052ff;
  --color-brand-subtle: #eff6ff; /* active navigation fill (observed) */

  /* Text */
  --color-fg: #0f172a;
  --color-fg-secondary: #475569;
  --color-fg-muted: #64748b; /* also replaces the failing #94a3b8 text, pending approval */

  /* Surfaces and borders */
  --color-surface: #ffffff;
  --color-surface-muted: #f8fafc;
  --color-border: #e2e8f0; /* decorative container edges only */
  --color-border-subtle: #f1f5f9;
  /* --color-border-control: pending designer (proposal #7b8ba1) */
  /* --color-focus: pending (proposal #0052ff) */
  /* --color-brand-hover, --color-brand-active: pending designer */

  /* Typography (font installation not yet approved) */
  --font-sans: 'Inter Variable', ui-sans-serif, system-ui, sans-serif;
  --tracking-heading: -0.025em;
  --tracking-label: 0.05em;
}
```

Naming rules: tokens are named for their role, not their value (`fg-muted`, not `slate-500`); one name per role; no per-component tokens; no aliases that only rename another token; and no token for a value the designs do not define (hover, pressed, status, type sizes, radii and spacing stay out until confirmed).

### 8.3 When to use `@theme` and when to use plain CSS variables

| Use                         | For                                                                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `@theme`                    | Anything that should become a utility class: colors, font families, tracking, radii, shadows, type sizes.                                  |
| Plain CSS custom properties | Values used by layout code or `calc()` rather than as utilities (header height, rail width, sidebar width), and runtime-switchable values. |
| Neither                     | One-off values. Do not create a token for a single use, and avoid arbitrary values such as `bg-[#0052ff]` in components.                   |

In the in-memory compile, the theme variables for the utilities that were used appeared in the output. Whether unused theme variables are omitted, and whether `@theme static` is the right way to force a variable to be emitted for non-utility CSS, were **not** verified; confirm both in B.2 rather than assume.

### 8.4 How components would consume tokens (example only, no component edited)

```jsx
// Primary Button, after Phase C (illustrative)
'bg-brand text-white focus-visible:outline-brand'
// hover and pressed colors are added only once the designer defines them

// Input control, using the proposed accessible values
'border border-border-control bg-surface text-fg placeholder:text-fg-muted'
```

Existing `slate-*` and `red-*` utilities remain valid until each component is restyled, so the migration can be incremental and each step verifiable.

### 8.5 Future themes

Because utilities read variables, a theme is a selector that overrides the token values, as verified in 8.1. Dark mode is **not** implemented and not specified by the designs. To keep that option open: use role-based names, avoid hard-coded colors in components, and avoid opacity modifiers on tokens that must be themeable.

## 9. Decision register

| Decision                                                                         | Status                                                                    |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Tailwind v4 `@theme` for semantic tokens                                         | **Approved**                                                              |
| Use verified Figma values, not Tailwind palette aliases                          | **Approved**                                                              |
| Brand color `#0052ff`                                                            | **Approved**                                                              |
| Self-hosted Inter via `@fontsource-variable/inter`                               | **Approved**; installed and registered (not applied) in B.2.1             |
| Semantic color tokens, type, spacing, radius, size, focus and icon scale         | **Project-owner-approved engineering defaults** (Phase B.2.2, section 13) |
| Prefer `lucide-react`; custom SVG only where justified                           | **Approved** direction; icon set vs Figma unconfirmed                     |
| Design system in `shared`; shell components in `app/layouts`                     | **Approved**                                                              |
| Token names in 5.1 to 5.4 and 8.2                                                | **Proposed**                                                              |
| Neutral and surface hex values marked "Observed"                                 | Proposed for adoption (exact values read from Figma)                      |
| Replace `#94a3b8` text with `#64748b`                                            | **Pending** designer                                                      |
| Control-boundary color (`#7b8ba1` proposed)                                      | **Pending** designer                                                      |
| Status, error and priority colors and their accessible alternatives              | **Pending** designer                                                      |
| Focus ring color (`#0052ff` proposed) and the hover, pressed and disabled states | **Pending** designer                                                      |
| Base text size and the Figma scale                                               | **Pending** designer (blocks the type scale, radii, spacing, shadows)     |
| Page background exact value                                                      | **Pending** (read the node)                                               |
| Dark mode, breakpoints and responsive layouts                                    | **Pending** (no designs)                                                  |

## 10. Designer clarification checklist

### 10.1 Items that blocked token implementation (now future review items)

The project owner chose to proceed with provisional engineering defaults (Phase B.2.2), so these are **future review items, not current blockers**. Each default is recorded in section 13 and can be revised in `theme.css`.

1. **Scale and base sizes.** Are the Home frame (about 1.19), the icon rail (1.17), the project list (1.17) and the dialog (about 1.18) captures at different zoom levels? What are the intended base sizes: is body text 12 px, 14 px or the literal canvas values?
2. **Text colors.** May `#94a3b8` text (labels, placeholders, table headers) be replaced by `#64748b` or another color of at least 4.5:1?
3. **Control boundary.** May the form-control and switch boundary be darkened (proposal `#7b8ba1`, at least 3:1), or should another cue such as a fill be used?
4. **Brand states.** What are the hover, pressed and disabled colors for `#0052ff`?
5. **Focus.** What does the focus indicator look like (proposal: 2 px `#0052ff`, 2 px offset)?
6. **Status, error and priority colors.** Confirm the hex values and approve accessible text variants (proposal `#047857`, `#b45309`, `#b91c1c`); define error text and border colors.
7. **Page background.** Is it `#f8f9fd` or `#f8fafc`?

### 10.2 Blocks later layout or component phases only

8. Header, rail and sidebar dimensions at the intended base size, and whether both sidebars are always visible.
9. Tablet and mobile layouts and how the sidebars collapse.
10. Icon library (Lucide or custom) and the exported logo and illustration assets; icon sizes.
11. Card radius and shadow, dialog overlay, and table and tab styles (these nodes were not readable during B.1).
12. Dark mode scope.
13. Whether languages outside Latin, Cyrillic, Greek and Vietnamese are required (font subsets and fallbacks).
14. Which screens are final and which are exploratory, and the authentication and onboarding layouts.

Questions 1 to 7 do not all have to be answered together: confirmed color tokens (item 2 onward) can proceed independently of the size questions (item 1).

## 11. Phase B.2 blockers and scope

Phase B.2.1 implemented the confirmed subset (section 12). Phase B.2.2 then completed the initial foundation with provisional engineering defaults (section 13), so the items in section 10 no longer block implementation. They remain open for designer review, and any change is made centrally as described in [13.10](#1310-changing-a-token).

## 12. Implemented in Phase B.2.1

Only values that this specification marks as **Approved** were implemented. The neutral and surface colors are marked "Observed" and their token names "Proposed", so they were **not** implemented. Observed is not the same as approved.

### 12.1 Implemented tokens

| Token (as written in CSS)     | Value                                | Location                                | Status in the specification                                                   |
| ----------------------------- | ------------------------------------ | --------------------------------------- | ----------------------------------------------------------------------------- |
| `--color-brand`               | `#0052ff`                            | `@theme`, `src/shared/styles/index.css` | **Approved**                                                                  |
| `--font-ui`                   | `'Inter Variable', var(--font-sans)` | `@theme`, `src/shared/styles/index.css` | Font **Approved** (direction); token name differs from the proposal, see 12.2 |
| `@font-face` `Inter Variable` | Latin subset, weight axis 100 to 900 | `src/shared/styles/index.css`           | Font **Approved**                                                             |

No stylesheet was added: the whole change is about 45 lines, so one file stays readable and avoids a second source of truth. A dedicated `theme.css` (the structure proposed in 8.2) becomes worthwhile when more tokens are approved. Existing components, layouts and pages were not changed, and the default Tailwind theme and spacing scale were not replaced.

### 12.2 Inter font: registered, not applied

**Verified in B.2.1 before installation** (fresh registry metadata and the installed package):

| Check                  | Result                                                                                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identity               | `@fontsource-variable/inter`, repository `fontsource/font-files` (directory `fonts/variable/inter`), homepage fontsource.org, SLSA provenance attestation published for 5.3.1. Maintainer identity beyond that is not independently verified. |
| Version                | 5.3.1 (the `latest` tag). No `dependencies`, `peerDependencies` or `engines`.                                                                                                                                                                 |
| Compatibility          | Plain CSS and font files. A dry run added exactly one package and the production build resolved and emitted the font file with Vite 8 and Tailwind 4.3.5. React is not involved.                                                              |
| License                | SIL Open Font License 1.1. Copyright 2016 The Inter Project Authors. The `LICENSE` file is in the package. See the notice note below.                                                                                                         |
| Weights                | Variable weight axis, 100 to 900 (the registered `font-weight: 100 900`), covering Figma's Regular, Medium, SemiBold and Bold. The optical-size axis is not used.                                                                             |
| Subsets in the package | `latin`, `latin-ext`, `cyrillic`, `cyrillic-ext`, `greek`, `greek-ext`, `vietnamese`. The woff2 sizes (bytes) are 48,256, 85,068, 18,748, 25,960, 18,996, 11,232 and 10,252, 218,512 in total.                                                |
| Per-subset CSS         | The package has **no** per-subset CSS entry. Its `wght.css` registers all seven subsets, which would emit all seven files into every build.                                                                                                   |

**Decisions**

- **Subset: Latin only.** The only confirmed language requirement is English, as shown in the Figma designs. The Latin block was copied from the package's `wght.css` (same descriptors and `unicode-range`) with the file URL resolved through the package, so the build emits one 48,256 byte file instead of seven. **Latin does not cover every future language:** Latin Extended (accented names), Cyrillic, Greek and Vietnamese, as well as scripts Inter does not provide at all, fall back to the system stack until a language requirement is confirmed. Adding a language means adding its block from the package's `wght.css`. The copied block is a small maintenance cost and should be compared with the package when it is upgraded.
- **Loading strategy.** The font is bundled locally by Vite, with no CDN and no external request. `font-display: swap` is kept from the package, so text renders in the fallback stack first. No preload was added: nothing uses the font yet, and a preload would force a download on every page.
- **Token name: `--font-ui`, not `--font-sans`.** The proposal in 8.2 used `--font-sans`. Tailwind's base styles apply `--font-sans` to the whole page (`--default-font-family`), so defining it would have activated Inter everywhere before the designer confirms text sizes. Inter has different glyph widths, so that could change line breaks and layout. A separate token keeps rendered pages unchanged. Its fallback is the existing system stack by reference (`var(--font-sans)`), so the fallback behavior is exactly what the pages use today. This deviation from the specification should be reviewed.
- **Activation: not applied.** Inter is **registered and available**, and **no rendered page uses it**. The browser does not download the file until some text uses the font. Applying it globally is a one-line change for a later phase (for example by setting `--font-sans`), and should wait for the designer's size and scale answers.
- **Notice.** OFL 1.1 requires the copyright and license notice to accompany distributed font files. The stylesheet comment names the license and the package's `LICENSE` file. The build does **not** copy that license file into `dist`. Whether a separate third-party notice file must ship with the deployed app is an open item for the team to decide.

### 12.3 Dependency change

Exactly one dependency was added: `"@fontsource-variable/inter": "^5.3.1"` in `package.json`, with the matching `package-lock.json` entry (`5.3.1`, integrity `sha512-McJ04rv2…`). The install also dropped a `"peer": true` flag on the existing `picomatch` lockfile entry; that is a metadata flag that npm recomputed, and no version changed. `npm audit` reports 0 vulnerabilities.

### 12.4 What was verified

- **Tailwind generates the tokens when they are referenced.** Compiling the real stylesheet in isolation, the brand utilities (background, text, border and outline) resolve to `var(--color-brand)`, and the font utility resolves to `var(--font-ui)`. The default utilities (`bg-slate-900`, `text-sm`, `p-4`, `font-sans`) are unchanged.
- **Tailwind omits them when they are not referenced.** With no matching class in any scanned file, neither theme variable is emitted. This confirms the earlier open question in 8.3.
- **Production CSS difference.** Production CSS grew by 757 bytes raw (about 283 bytes gzipped): the `@font-face` rule, the brand variable, three brand utilities (one with a fallback variant) and one default-font utility, and one 48,256 byte font file was emitted. The JavaScript bundle is byte-identical.
- **Side effect, since corrected.** Tailwind's automatic detection also scanned documentation and test files, so class names in this document's examples and in test-only class names became real CSS rules (the brand and default-font utilities in the 757-byte difference above came from this document, not from any component). A follow-up restricted source detection to production sources; see [12.7](#127-tailwind-source-detection).

### 12.5 Deferred token inventory (as of Phase B.2.1; superseded by 13.11)

This was the deferred list when Phase B.2.1 was written. Most of it is now implemented or mapped to Tailwind defaults in section 13; the current deferred list is [13.11](#1311-deferred-decisions-and-future-review-items).

At the time, not implemented, because they were proposed or pending:

- **Colors:** `brand-subtle`, `fg`, `fg-secondary`, `fg-muted`, `surface`, `surface-muted`, `border`, `border-subtle` (observed but only proposed); `brand-hover`, `brand-active`, `border-control`, `focus`, `danger`, status and priority colors, the page background, and any disabled state (pending).
- **Typography:** the type scale, line heights, heading and label tracking (proposed), and applying Inter to rendered text.
- **Spacing and layout:** the spacing scale, control heights and the header, rail and sidebar dimensions.
- **Other:** radii, shadows, focus-ring dimensions, icon sizes, responsive breakpoints, dark mode and any motion token.

The designer questions in section 10 are unchanged and still open.

### 12.6 Proposed Phase B.2.2 scope (implemented; see section 13)

This was the Phase B.2.1 proposal. Phase B.2.2 was later authorized and implemented with provisional defaults, as recorded in section 13.

1. **Neutral and surface tokens.** If you approve the "Observed" neutral and surface values and their names, add them through `@theme` (still without restyling components).
2. **Accessible text and control colors**, after the designer answers questions 2 and 3.
3. **Brand states and focus** (hover, pressed, focus ring), after question 4 and 5.
4. **Activating Inter** and the type scale, after the scale and base-size answer (question 1). Until then Inter stays registered only.
5. **Language subsets**, once the language requirement is confirmed.
6. **Decide the third-party font notice** for the deployed app.
7. Optionally, a small automated check that the stylesheet registers the font and the tokens.

### 12.7 Tailwind source detection

Added in a follow-up to Phase B.2.1 in `src/shared/styles/index.css`.

**Root cause.** Tailwind v4 detects classes automatically by scanning the whole project root. It therefore read `docs/*.md`, `README.md` and the colocated test files, and turned prose words (`table`, `contents`, `filter`, `fixed`, `sticky`, `resize`, `uppercase`, `invert`, `outline`, `overflow-hidden`), documentation examples (`bg-brand`, `hover:bg-brand/90`, `focus-visible:outline-brand`, `bg-[#0052ff]`, `font-sans`, `shadow-2xl`) and test-only class names (`max-w-sm`, `font-mono`) into utilities in the production CSS.

**Selected approach.** Automatic detection is switched off with `source(none)`, and only production sources are registered:

```css
@import 'tailwindcss' source(none);
@source '../../'; /* src/: app, shared and any future src/modules */
@source '../../../index.html';
@source not '../../**/*.test.{js,jsx}';
@source not '../../test';
```

Paths are relative to the stylesheet. This was chosen over the alternatives that were built and compared in isolation: excluding `docs` and `README.md` with `@source not` while keeping automatic detection produced identical output today, but it is an exclusion list that any new top-level folder or file would silently escape, whereas the allowlist cannot pick up anything outside `src/` and `index.html`. Registering a not-yet-existing `src/modules` folder explicitly is unnecessary, because `src/` already covers it.

| Included                                                | Excluded                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------- |
| Everything under `src/` (the `app` and `shared` layers) | `*.test.js` and `*.test.jsx` anywhere under `src/` (colocated tests) |
| Future `src/modules/*`, discovered automatically        | `src/test/` (shared test setup)                                      |
| `index.html`                                            | `docs/`, `README.md` and every file outside `src/` and `index.html`  |

**Maintenance requirements and limitations.**

- A production source file **outside** `src/` or `index.html` needs its own `@source` line, or its classes will not be generated.
- A new test file naming pattern (for example `*.spec.jsx`) must be added to the exclusions, or its test-only classes would be generated again.
- A class used by both a test and production code is still generated, because the production file registers it.
- Tailwind still only emits utilities that are referenced; this change does not add a safelist.
- Class names built by string concatenation at runtime cannot be detected by any scanner, as before.

**Measured effect.** Production CSS went from 16,059 bytes (4,068 gzip) to 12,993 bytes (3,575 gzip), a 3,066 byte (19.1 percent) reduction, with 44 rules removed. Production JavaScript and the font file are byte-identical. All 86 real utility classes that production code uses (including 17 with variants) were checked and are present in the new output.

**Rules that were removed and why they are safe.** In isolated builds, excluding documentation alone removed 34 rules and excluding tests alone removed 3. Examples: `.table`, `.contents`, `.fixed`, `.sticky`, `.filter`, `.resize`, `.uppercase`, `.shadow-2xl`, `.opacity-60` (the plain utility; components use only the `disabled:` and `aria-disabled:` variants, which remain), `.bg-brand` and the other brand utilities (no component uses them yet), `.max-w-sm` and `.font-mono` (used only as class names in tests that assert the class is present, not its style), and `.hidden` (production code only uses the `aria-hidden` attribute and `sr-only`, which remains). The brand token and the font utility will be emitted again as soon as a production file references them.

## 13. Implemented in Phase B.2.2

The project owner chose to proceed with the available Figma references and recommended accessible defaults rather than wait for every designer answer. The result is the **initial design-token foundation**. It is not the component design system: no existing component, layout or page was restyled, and Inter is still registered but not applied.

**Decision statuses used below**

| Status                                     | Meaning                                                                                       |
| ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Previously approved                        | Approved in an earlier phase and unchanged.                                                   |
| Verified Figma reference                   | The exact value was read from Figma node data (section 2) and the owner approved using it.    |
| Project-owner-approved engineering default | A provisional value chosen for accessibility and maintainability. **Not designer-confirmed.** |
| Deferred                                   | Intentionally not implemented; listed in 13.11.                                               |

**Conflicts with earlier approved decisions: none.** The approved decisions (Tailwind `@theme`, verified Figma values instead of Tailwind palette aliases, `#0052ff`, self-hosted Inter, Lucide, shared-layer placement) are all preserved, and `--color-brand` and `--font-ui` kept their values. Some Phase B.1 _proposals_ were superseded by the owner's values, which is allowed because they were never approved: secondary text is `#334155` (proposed `#475569`), and the page background is `#f8fafc` (observed about `#f8f9fd` in a screenshot).

### 13.1 Implemented color tokens

All are in the `@theme` block of `src/shared/styles/theme.css` (imported by `src/shared/styles/index.css`). Use them as utilities, for example `bg-brand`, `text-fg-muted`, `border-border-control`, `outline-focus`. Ratios are computed from the hex values (WCAG 2.2: text 4.5:1, non-text 3:1).

| Token                      | Value                                | Intended usage                                                             | Source or rationale                                                                         | Accessibility                                                                   | Status                                     |
| -------------------------- | ------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------ |
| `--color-brand`            | `#0052ff`                            | Primary actions, brand fills, brand-colored links and icons                | Figma `132:800`, `139:582`, `146:3911`                                                      | White on it 5.75; as text on surface 5.75, page 5.50, selected 5.29             | Previously approved                        |
| `--color-brand-hover`      | `#0046db`                            | Hover fill of brand surfaces                                               | Darker step of the brand; not in Figma                                                      | White on it 7.24                                                                | Project-owner-approved engineering default |
| `--color-brand-active`     | `#003bb8`                            | Pressed fill of brand surfaces                                             | Next darker step; not in Figma                                                              | White on it 9.06                                                                | Project-owner-approved engineering default |
| `--color-brand-subtle`     | `#eff6ff`                            | Subtle and **selected** background (one token for both roles)              | Figma active navigation fill `132:695`; identical value and role as "selected surface"      | Primary text 16.40, secondary text 9.51, brand text 5.29                        | Verified Figma reference                   |
| `--color-fg`               | `#0f172a`                            | Primary text and headings                                                  | Figma `139:1190`, `132:789`, `146:3885`                                                     | On surface 17.85, page 17.06, selected 16.40                                    | Verified Figma reference                   |
| `--color-fg-secondary`     | `#334155`                            | Secondary text, nav and button labels                                      | Figma button text `132:799`; owner value replaces the proposed `#475569`                    | On surface 10.35, page 9.90, selected 9.51                                      | Verified Figma reference                   |
| `--color-fg-muted`         | `#64748b`                            | Helper text, captions, placeholders (surface and page backgrounds only)    | Figma `132:793`, `146:3905`                                                                 | On surface 4.76, page 4.55. **On selected or info backgrounds 4.37 fails**      | Verified Figma reference                   |
| `--color-fg-inverse`       | `#ffffff`                            | Text on the brand color and on other dark fills (also the "on brand" text) | White on brand, Figma `132:800`; one token for both roles                                   | On brand 5.75, hover 7.24, active 9.06                                          | Verified Figma reference                   |
| `--color-page`             | `#f8fafc`                            | Page background                                                            | Figma search field fill `139:1196`; the page area itself looks like `#f8f9fd` (approximate) | Muted text 4.55, primary 17.06                                                  | Project-owner-approved engineering default |
| `--color-surface`          | `#ffffff`                            | Cards, header, sidebar, dialogs, form controls                             | Figma `139:1184`, `132:683`, `146:3875`                                                     | Base for the text pairs above                                                   | Verified Figma reference                   |
| `--color-surface-disabled` | `#f1f5f9`                            | Fill of disabled controls                                                  | Existing disabled pattern (the `slate-100` value); equals the Figma divider color           | Disabled controls are exempt; muted text on it is 4.34                          | Project-owner-approved engineering default |
| `--color-border`           | `#e2e8f0`                            | **Decorative** borders and dividers only                                   | Figma `139:1184`, `132:683`                                                                 | 1.23 on surface. Exempt because it never identifies a control                   | Verified Figma reference                   |
| `--color-border-control`   | `#7b8ba1`                            | Boundary of form controls (inputs, selects, checkboxes, switches)          | Accessible replacement for Figma's `#cbd5e1` (1.48, fails)                                  | 3.47 on surface, 3.32 on page, 3.19 on selected                                 | Project-owner-approved engineering default |
| `--color-focus`            | `var(--color-brand)`                 | Focus indicator color                                                      | Follows the brand color; a separate role so it can change independently                     | 5.75 on surface, 5.50 on page, 5.29 on selected, 5.26 to 5.55 on feedback fills | Project-owner-approved engineering default |
| `--color-success`          | `#15803d`                            | Success text, icons and indicators                                         | Accessible green                                                                            | 4.79 on its subtle bg, 5.02 on surface, 4.79 on page                            | Project-owner-approved engineering default |
| `--color-success-subtle`   | `#f0fdf4`                            | Success background                                                         | Pairs with success                                                                          | See above                                                                       | Project-owner-approved engineering default |
| `--color-warning`          | `#b45309`                            | Warning text, icons and indicators                                         | Accessible amber (the B.1 alternative)                                                      | 4.84 on its subtle bg, 5.02 on surface, 4.80 on page                            | Project-owner-approved engineering default |
| `--color-warning-subtle`   | `#fffbeb`                            | Warning background                                                         | Pairs with warning                                                                          | See above                                                                       | Project-owner-approved engineering default |
| `--color-danger`           | `#b91c1c`                            | Error text, icons and indicators (the "error" role)                        | Accessible red (the B.1 alternative); named `danger` as in the B.1 inventory                | 5.91 on its subtle bg, 6.47 on surface, 6.18 on page                            | Project-owner-approved engineering default |
| `--color-danger-subtle`    | `#fef2f2`                            | Error background                                                           | Pairs with danger                                                                           | See above                                                                       | Project-owner-approved engineering default |
| `--color-info`             | `#1d4ed8`                            | Information text, icons and indicators                                     | Accessible blue                                                                             | 6.16 on its subtle bg, 6.70 on surface, 6.41 on page                            | Project-owner-approved engineering default |
| `--color-info-subtle`      | `#eff6ff`                            | Information background                                                     | Pairs with info; same value as `brand-subtle` but a different role (feedback)               | See above                                                                       | Project-owner-approved engineering default |
| `--font-ui`                | `'Inter Variable', var(--font-sans)` | Inter with the system stack as fallback; **not applied to any page**       | See 12.2                                                                                    | n/a                                                                             | Previously approved                        |

**Adjustments and rules that follow from the checks**

- **No value was changed**, but one combination fails: `fg-muted` on `brand-subtle` or `info-subtle` is 4.37. Use `fg-secondary` (9.51) on selected and feedback backgrounds instead. Muted text is for page and surface backgrounds.
- **No second muted tone.** `#94a3b8` (2.56 on white) is not defined as a token. It would only be justified for purely decorative elements, and none exists yet.
- **No duplicate tokens.** "Selected surface" and "subtle background" are the same value and role, so there is one token (`brand-subtle`). "Text on brand" and "inverse text" are one token (`fg-inverse`).
- **No business status or priority colors** were created. The feedback tokens are generic; mapping them to task status or priority waits for the business rules.
- **Brand variable in the production CSS.** `--color-focus` references `--color-brand`, and Tailwind then counts the brand variable as used, so the production CSS contains `--color-brand` (22 bytes) even though no component uses it. No other token and no utility is emitted until a production file references it.

### 13.2 Contrast verification summary

| Category                                 | Combinations checked                                                                                                            | Result                                                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Normal text (4.5:1)                      | fg, fg-secondary on surface, page and selected; fg-muted on surface and page; fg-inverse on brand, hover, active; brand as text | All pass (minimum 4.55)                                                                                    |
| Normal text, failing combination         | fg-muted on selected or info background                                                                                         | **4.37, fails.** Avoid; use fg-secondary                                                                   |
| Feedback text (4.5:1)                    | Each feedback foreground on its subtle background, on surface and on page                                                       | All pass (minimum 4.79)                                                                                    |
| Interactive control identification (3:1) | border-control on surface, page and selected                                                                                    | Pass (3.47, 3.32, 3.19)                                                                                    |
| Focus visibility (3:1)                   | focus ring on surface, page, selected and the three feedback backgrounds                                                        | Pass (5.26 to 5.75)                                                                                        |
| Focus ring touching a control            | ring against the control border (1.66) or a same-color brand fill (1.00)                                                        | **Fails 3:1.** The 2 px offset is therefore required wherever the ring would touch a control, not optional |
| Non-text indicators (3:1)                | Feedback colors as icons or indicators on surface                                                                               | Pass (5.02 to 6.70)                                                                                        |
| Decorative                               | border on surface (1.23)                                                                                                        | Exempt; must not be the only cue that something is a control                                               |
| Disabled                                 | muted text on surface-disabled (4.34)                                                                                           | Exempt (disabled controls)                                                                                 |

This verifies **token contrast only**. It does not establish WCAG compliance for the application: component behavior, keyboard operation, labels, error handling and layout reflow are verified per component in Phase C.

### 13.3 Typography

**No type tokens were created.** Every requested size, line height and weight equals a Tailwind built-in utility (checked by compiling the real stylesheet; Tailwind sizes are `rem`, so browser text scaling and zoom keep working).

| Role                       | Size / line height / weight | Use these utilities       | Verified              |
| -------------------------- | --------------------------- | ------------------------- | --------------------- |
| Page heading               | 24 px / 32 px / 600         | `text-2xl font-semibold`  | 1.5 rem, 32 px, 600   |
| Section heading            | 20 px / 28 px / 600         | `text-xl font-semibold`   | 1.25 rem, 28 px, 600  |
| Card heading               | 16 px / 24 px / 600         | `text-base font-semibold` | 1 rem, 24 px, 600     |
| Body                       | 14 px / 20 px / 400         | `text-sm`                 | 0.875 rem, 20 px, 400 |
| Form label and button text | 14 px / 20 px / 500         | `text-sm font-medium`     | 0.875 rem, 20 px, 500 |
| Helper text and captions   | 12 px / 16 px / 400         | `text-xs`                 | 0.75 rem, 16 px, 400  |

Status: **Project-owner-approved engineering default**. Inter's activation strategy is unchanged: it is registered and not applied, and the scale is not applied to existing components in this phase. The heading tracking tokens from the B.1 proposal were not requested and remain deferred.

### 13.4 Spacing and sizing

Spacing uses Tailwind's 4 px scale unchanged (`--spacing: 0.25rem`); it was neither reset nor overridden. The requested values map directly:

| Pixels         | 4   | 8   | 12  | 16  | 20  | 24  | 32  | 40   | 48   | 64   |
| -------------- | --- | --- | --- | --- | --- | --- | --- | ---- | ---- | ---- |
| Utility suffix | `1` | `2` | `3` | `4` | `5` | `6` | `8` | `10` | `12` | `16` |

Control sizes are **visual** sizes: small 32 px (`h-8`), default 40 px (`h-10`), large 48 px (`h-12`). They are not universal touch-target sizes:

- WCAG 2.2 AA minimum target size (2.5.8) is 24 by 24 CSS pixels, which all three satisfy. Platform guidance for touch is larger (about 44 px), so a component used on touch layouts should extend its hit area with padding or a minimum height rather than rely on the visual size.
- Use a minimum height instead of a fixed height for controls with content-driven sizing, such as textareas and multi-line controls.

### 13.5 Radius, focus and elevation

No tokens were created; the requested values equal Tailwind utilities.

| Role              | Value | Utility            |
| ----------------- | ----- | ------------------ |
| Small radius      | 4 px  | `rounded-sm`       |
| Default radius    | 6 px  | `rounded-md`       |
| Card radius       | 8 px  | `rounded-lg`       |
| Large radius      | 12 px | `rounded-xl`       |
| Focus ring width  | 2 px  | `outline-2`        |
| Focus ring offset | 2 px  | `outline-offset-2` |

**Focus recipe** for interactive elements: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`. This is applied per component in Phase C; **no global focus override was added**, so existing keyboard behavior is unchanged.

**Elevation** is restrained and uses Tailwind's defaults, with no custom shadow system: `shadow-sm` for cards where a shadow is wanted, `shadow-md` for menus and popovers, `shadow-lg` for dialogs. The Figma dialog shadow reads as Tailwind's strongest default (an inferred match, see section 4); the milder `shadow-lg` is the provisional choice and can be raised later.

### 13.6 Interaction-state foundation

A minimal, consistent set of state rules built from the tokens. Component-specific styling is Phase C.

| State         | Foundation                                                                                                               | Not relying on color alone                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Default       | `bg-surface` or `bg-brand` with `text-fg` or `text-fg-inverse`; controls use `border-border-control`                     | Controls have a visible boundary                                                    |
| Hover         | `bg-brand-hover` for brand fills                                                                                         | Hover is supplementary; the control works and reads the same without it             |
| Active        | `bg-brand-active` for brand fills                                                                                        | The pressed state is not the only signal of an action                               |
| Focus-visible | 2 px `outline-focus` with a 2 px offset (13.5)                                                                           | A shape (outline), not only a color change                                          |
| Disabled      | `bg-surface-disabled` with `text-fg-muted`, `cursor-not-allowed`, and the native `disabled` or `aria-disabled` attribute | Conveyed by the attribute and cursor; **no blanket opacity on the whole component** |
| Error         | `text-danger` for the message, `border-danger` on the control, plus `aria-invalid` and a text message                    | A text message and `aria-invalid`, not red alone                                    |
| Success       | `text-success` with `bg-success-subtle`                                                                                  | A text message or icon accompanies the color                                        |

Phase C replaced the Button's blanket `opacity-60` with this disabled recipe; see section 14.

### 13.7 Icons, breakpoints and responsive behavior

- **Icons:** the existing `lucide-react` library, no new package. Sizes: small 16 px (`size-4`), default 20 px (`size-5`), large 24 px (`size-6`). Icon size does not determine target size; an icon-only control needs its own hit area.
- **Breakpoints:** Tailwind's defaults are preserved (640, 768, 1024, 1280 and 1536 px). Layouts should be content-driven rather than device-specific.
- **Header, primary sidebar and secondary sidebar dimensions are not finalized.**

### 13.8 What was implemented where

| Item                                                      | Location                                          |
| --------------------------------------------------------- | ------------------------------------------------- |
| Color tokens and `--font-ui`                              | `src/shared/styles/theme.css` (new)               |
| Import of the tokens, Tailwind source rules, `@font-face` | `src/shared/styles/index.css`                     |
| Everything else in sections 13.3 to 13.7                  | Tailwind built-in utilities; documented here only |

**Why a separate `theme.css`.** The tokens are the file a designer or developer edits when the design changes, while `index.css` holds build wiring (source detection and the font registration). Keeping them apart makes a token change a one-file edit and keeps the specification's proposed structure (section 8.2). It was introduced only because 22 tokens plus comments would otherwise bury that wiring.

### 13.9 Verification performed

- **Utilities.** In an isolated copy of the project, a temporary production file referenced every token. All 21 color values matched, `--color-focus` resolved to the brand variable, and 24 utilities (including the `hover:`, `active:` and `focus-visible:` variants and `font-ui`) were generated. The temporary files were removed.
- **Source detection still correct.** In the same check, a class in a new `src/modules` file was generated, and a class used only in a colocated test file was not.
- **Production CSS.** The built CSS grew by 22 bytes (the brand variable above); the JavaScript and the font file are byte-identical. Tokens that no production file references are not emitted, as expected.
- **Existing rendered output** is unchanged; no existing utility changed.

### 13.10 Changing a token

1. **Edit the value in `src/shared/styles/theme.css`.** Components use the utility (`bg-brand`), so nothing else changes. Do not copy a token value into a component or use an arbitrary value such as `bg-[#0052ff]`.
2. **Re-check contrast** for every pair the token takes part in (13.1 and 13.2). Keep muted text off selected backgrounds, and keep the focus ring offset.
3. **Adding a token:** add it to the `@theme` block with a role name and a one-line comment, add a row to 13.1 with its source, status and ratios, and avoid a token that duplicates an existing role.
4. **Type, spacing, radius, size and icon changes** are not tokens. If the design departs from Tailwind's defaults, add a theme variable for that value in `theme.css` (for example a custom radius or text size), and update the tables in 13.3 to 13.5.
5. **Renaming** a token needs a search of `src/` for its utility names, since classes are plain strings.
6. **Theming** (for example dark mode) is not implemented. Because utilities read the variables, a theme can later override them under a selector; see 8.5. Opacity modifiers such as `bg-brand/90` are inlined and would not follow such an override.
7. Update the status column when a designer confirms or changes a value.

### 13.11 Deferred decisions and future review items

These are **not blockers** under the owner's decision to proceed with defaults. They remain open for designer review:

- Confirming or replacing each **engineering default** in 13.1 (hover and active shades, page background, control border, feedback colors, disabled fill).
- The **Figma scale** and base text size (section 4), and whether the 14 px body and the scale in 13.3 match the design.
- **Applying Inter** to rendered text (the type scale itself is now applied to the shared components in Phase C); heading and label **tracking** tokens.
- **Business status and priority colors**, and any task-specific mapping of the feedback tokens.
- **Header, rail and sidebar dimensions**, tablet and mobile layouts, and the shell components.
- **Danger hover and pressed shades as tokens** (Phase C uses Tailwind palette values for them), and hover or disabled treatments for variants that do not exist yet.
- **Card and overlay shadows** beyond the provisional defaults, and the decorative use of `#94a3b8`.
- **Dark mode** and any theming engine (none exists, and none is implemented).
- **Font language subsets** and whether the deployed app needs a separate font license notice.
- Icon library match to Figma and any custom assets.

## 14. Implemented in Phase C: reusable component styling

The eight existing shared UI components were restyled with the semantic tokens. **Public APIs, behavior and accessibility contracts are unchanged**; only classes changed. No component was added or removed, and no styling abstraction was introduced (each file keeps its own small class tables).

### 14.1 Figma references used, and what could not be verified

The Figma MCP was **unavailable during Phase C** (the file's seat reached its call limit, and both design-context and screenshot reads were refused), so no new frame could be inspected. The styling relies on the earlier exact reads and on saved renderings of the Figma frames, which were viewed again for this phase. Competitor reference screens were not used.

| Reference                                             | Node                           | Used for                                                                                                     |
| ----------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Create Project dialog (exact styles read earlier)     | `146:3875`                     | Label (semibold), input and select (border, placeholder, helper text, padding, gaps), primary button, switch |
| Home buttons (exact styles read earlier)              | `132:795`, `132:800`           | Secondary "Filters" and primary "Add Card" button: fills, text color, radius, padding                        |
| Header search input, table header checkbox            | `139:1196`, `132:934`          | Input fill and border, checkbox box                                                                          |
| Create Project, Task detail, Login (saved renderings) | `146:3914`, `200:542`, `116:3` | Visual comparison of buttons, inputs, selects, checkboxes, "Cancel" and primary buttons                      |

**Not verified against Figma:** the Login "Continue with Google" button, exact checkbox checked and unchecked drawing, the comment composer textarea, and any hover, pressed, focus, disabled, loading or error state. Figma does not design those states or any loading or error component.

### 14.2 Component inventory

| Component       | Element                   | Public props (unchanged)                                                                | Variants and sizes                                                     | Key tokens used                                                                                                                                      |
| --------------- | ------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`        | `<button>`                | `variant`, `size`, `isLoading`, `type`, `className`, native attributes, `ref`           | `primary` (default), `secondary`, `danger`; `sm`, `md` (default), `lg` | `brand`, `brand-hover`, `brand-active`, `fg-inverse`, `surface`, `border-control`, `fg-secondary`, `danger`, `surface-disabled`, `fg-muted`, `focus` |
| `Input`         | `<input>`                 | `label`, `id`, `type`, `error`, `helperText`, `className`, native attributes, `ref`     | one size (40 px minimum height)                                        | `surface`, `fg`, `fg-muted`, `border-control`, `danger`, `surface-disabled`, `page`, `focus`                                                         |
| `Select`        | `<select>`                | `label`, `id`, `error`, `helperText`, `className`, `children`, native attributes, `ref` | one size (40 px minimum height)                                        | same as Input (no placeholder or read-only styling)                                                                                                  |
| `Textarea`      | `<textarea>`              | `label`, `id`, `rows` (3), `error`, `helperText`, `className`, native attributes, `ref` | content-sized, vertical resize                                         | same as Input                                                                                                                                        |
| `Checkbox`      | `<input type="checkbox">` | `label`, `id`, `error`, `helperText`, `className`, native attributes, `ref`             | one size (16 px box, 24 px label target)                               | `brand` (accent color), `fg`, `fg-muted`, `danger`, `focus`                                                                                          |
| `Spinner`       | `<span>`                  | `size`, `label`, `decorative`, `className`                                              | `sm` 16 px, `md` 20 px, `lg` 24 px                                     | inherits text color (`currentColor`)                                                                                                                 |
| `ErrorState`    | `<div role="alert">`      | `title`, `message`, `onRetry`, `retryLabel`, `isRetrying`, `headingLevel`, `className`  | inline or page-level via `headingLevel`                                | `danger`, `danger-subtle`, `fg`, `fg-secondary`                                                                                                      |
| `ErrorFallback` | `<main>`                  | `onReset`                                                                               | full page                                                              | `page` (plus ErrorState)                                                                                                                             |

Unchanged on purpose: all props and defaults, native attribute forwarding and `ref`, label association through `htmlFor` and generated ids, `aria-describedby` and `aria-invalid` wiring, the loading contract of Button, the `ErrorBoundary` exception, and the fact that these components import no router, store or query code.

### 14.3 Styling by component

- **Button.** Brand fill with white semibold 14 px text; the secondary variant is white with a control border and secondary text; danger uses the danger token. Heights are minimums (`sm` 32, `md` 40, `lg` 48 px), so long labels wrap instead of clipping. Radius is 8 px, and 12 px at 48 px high (the Figma pattern). Every variant has a 1 px border so all variants are the same height. Hover and pressed states apply only while enabled. Focus is a 2 px brand outline with a 2 px offset. **Disabled** uses the disabled fill, muted text and a decorative border instead of lowering the opacity. A **loading** button keeps its normal look, shows the spinner, uses a progress cursor, stays focusable, ignores clicks and Enter, and keeps its size.
- **Input, Select, Textarea.** White fill, `fg` text, `border-control` boundary, 8 px radius, 40 px minimum height (Textarea is content-sized). Label is 14 px semibold with 8 px below it; helper and error text are 12 px with 4 px above; the required asterisk and error text use `danger`; the error also colors the border. Disabled uses the disabled fill and muted text; read-only (Input and Textarea) uses the page tint. The placeholder uses muted text.
- **Checkbox.** A native checkbox, with the brand as its accent color (the checked box is brand blue with a white mark, as in Figma). The label is a 24 px high click target. An invalid box gets a danger outline, since a native checkbox ignores border color.
- **Spinner.** Sizes follow the icon scale (16, 20, 24 px). It inherits text color, so it is visible on any button. Animation stops under `prefers-reduced-motion`.
- **ErrorState and ErrorFallback.** A danger-bordered card on a tinted danger background with a 20 px semibold heading and secondary-colored message; the error is conveyed by the heading, the message and `role="alert"`, not by color alone. ErrorFallback sits on the page background.

### 14.4 Figma deviations and provisional decisions

| Decision                                     | Figma or default                                      | Reason                                                                                  | Kind                     |
| -------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------ |
| Control boundary `#7b8ba1`                   | Figma `#cbd5e1` (1.48:1)                              | Fails the 3:1 boundary requirement                                                      | Accessibility adjustment |
| Placeholder `fg-muted` (`#64748b`)           | Figma `#94a3b8` (2.56:1)                              | Fails the 4.5:1 text requirement                                                        | Accessibility adjustment |
| Secondary button border `#7b8ba1`            | Figma `#e2e8f0` (1.23:1)                              | Same boundary requirement                                                               | Accessibility adjustment |
| Error and required color `#b91c1c`           | Figma `#ef4444` (3.76:1)                              | Small error text needs 4.5:1                                                            | Accessibility adjustment |
| Label and button weight 600                  | Owner scale says 500; Figma is SemiBold               | Verified Figma value takes priority over the provisional scale                          | Figma over default       |
| Radius 8 px (12 px for `lg` buttons)         | Owner default 6 px; Figma about 8 to 12 px (inferred) | Matches the Figma pattern of 8 px at about 32 to 40 px high and 12 px at 48 px          | Figma-informed, inferred |
| Input and Select 40 px high                  | Figma dialog 48 px (inferred)                         | The owner default size; no `size` prop was added, so a 48 px field is not available yet | Provisional              |
| Native select arrow kept                     | Figma draws a custom chevron                          | No custom dropdown without separate approval                                            | Approved scope           |
| Danger hover `red-800` and pressed `red-900` | No danger hover token exists                          | Tailwind palette values until a token is approved                                       | Provisional              |
| Spinner sizes 16, 20, 24 px                  | Previously 12, 16, 24 px                              | Aligned to the icon scale                                                               | Design-system alignment  |
| Button text 14 px for every size             | Previously 16 px for `lg`                             | The button style in the type scale                                                      | Design-system alignment  |

### 14.5 Accessibility behavior and verification

Verified with the real components in a temporary harness (real stylesheet, production build, since deleted) in a real browser; token contrast is in 13.2.

- **Keyboard.** Tab reached controls in order and each showed the 2 px brand outline with a 2 px offset (Button, Checkbox, Select). Space toggled a checkbox, a label click toggled it, and the arrow keys changed a select.
- **Loading.** After one click, a second click and an Enter keypress in the form produced no second submission; the loading button stayed focusable, exposed `aria-busy` and `aria-disabled`, and did not change size.
- **Names and descriptions.** Labels were associated (the accessible name of the input was its label), and error and helper text were linked with `aria-describedby`, with `aria-invalid` set on errors.
- **Target size.** Buttons are at least 32 px high and the checkbox label is 24 px high, which meets the WCAG 2.2 AA minimum of 24 by 24 px. The checkbox box itself is 16 px with its label beside it; touch layouts should add padding rather than rely on this.
- **Responsive and text size.** At 375, 768, 1366 and 1920 px, and a 320 px reflow check, nothing overflowed horizontally, clipped, or fell outside its container, including long labels, long error text, an unbroken 60-character token and a long button label. With the root font size at 200 percent, controls scaled with it (heights doubled) and still did not clip or overflow.
- **Reduced motion.** The generated CSS contains the reduced-motion rule for the Spinner; the preference itself was not emulated in the browser.
- **Not claimed.** This is not a complete WCAG assessment. Screen reader behavior, forced-colors mode and real touch devices were not tested, and the harness was removed, so there is no automated visual regression yet.

### 14.6 Usage

```jsx
import Button from '@/shared/ui/Button'
import Input from '@/shared/ui/Input'
import Select from '@/shared/ui/Select'

<Input label="Project name" required error={errors.name} helperText="Shown in lists" />
<Select label="Space" defaultValue="">
  <option value="" disabled>Choose a space</option>
  <option value="bu1">BU-1</option>
</Select>
<Button type="submit" isLoading={isSaving}>Create</Button>
<Button variant="secondary" size="sm">Cancel</Button>
<Button variant="danger">Delete</Button>
```

Pass `className` only for additive utilities such as `w-full`. To change appearance, edit the token in `theme.css` (13.10) rather than a component.

### 14.7 Known limitations and deferred requirements

- No ghost or icon-only button, switch, badge, tab, dialog or table component exists; the variants listed in the brief were not added because no current need or approved Figma requirement was found.
- Inputs have one size; Figma's 48 px dialog field would need a `size` prop (an API addition needing approval).
- The danger hover and pressed colors are not tokens.
- The select keeps the native arrow.
- Error text is 12 px (the caption style), which is small; a larger style can be chosen after designer review.
- Radii and heights are provisional and revisable centrally; the Figma scale is still unconfirmed (section 4).
- A read-only or long-content textarea scrolls internally by design.
- Class names in tests are not asserted, so a styling regression would be caught only by manual or visual checks until an automated visual test exists.

## 15. Implemented in Phase D.1: application header

`src/app/layouts/AppHeader.jsx` (colocated test `AppHeader.test.jsx`). It lives in the application layer, not in `src/shared/ui/`, because it is application-specific. **`MainLayout` was not changed, so the header is not shown in the running application yet.** _(Phase E update: it is now rendered by `MainLayout`; see section 18.)_ It was verified only in a temporary isolated harness that has been removed.

### 15.1 Figma evidence and its limits

The Figma MCP was **still rate-limited** (View seat call limit), so no new frame was inspected and one attempted read was refused. The header structure comes from the earlier saved node metadata of `MainHeader` (`139:1184`) and two saved renderings of the Home (`132:624`) and project (task list) screens, which both contain the same header. Exact text styles of the header were read earlier for the brand only (19.033 px Bold, tracking -0.025em, `139:1190`).

| Figma element (node)              | Observed in Figma                                                                                        | Implemented as                                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `MainHeader` `139:1184`           | 67 px high at the Home capture, white, `#e2e8f0` bottom border (inferred 56 px at the base scale)        | `header`, `bg-surface`, `border-b border-border`, content row `min-h-14` (56 px) plus the 1 px border = 57 px |
| Left logo and branding `139:1185` | "Krify PMS" bold text, a 1 px vertical divider, "PROJECT MANAGEMENT SYSTEM" in small caps                | Text brand (16 px bold), divider and tagline (12 px medium uppercase, muted)                                  |
| Center search bar `139:1194`      | Search icon, placeholder "Search projects, tasks, people...", rounded field about 544 px wide (inferred) | Native `type="search"` field, 36 px high, 576 px maximum width, centered                                      |
| Notification button `139:1202`    | Bell icon with a blue dot, 42.8 px target (inferred 36 px)                                               | 36 px icon button, 20 px Lucide `Bell`, brand-colored dot                                                     |
| Invite or add member `139:1207`   | User-plus icon                                                                                           | 36 px icon button, `UserPlus`                                                                                 |
| Help center `139:1210`            | Help circle icon                                                                                         | 36 px icon button, `CircleHelp`                                                                               |
| User avatar `139:1213`            | Round avatar (photo in one frame, blue initials with a chevron in another)                               | 32 px round avatar: photo when `avatarUrl` is given, otherwise brand-colored initials                         |

Sizes are the Figma capture values divided by the Home frame factor 1.1895 (see section 3), which is **inferred, not confirmed**. The Figma header contains **no Inbox control** (Inbox appears only in the secondary sidebar), so there is no conflict with the product direction to remove the standalone Inbox, and none was implemented.

**Could not be verified:** the exact tagline type size and tracking, search field radius and placeholder styling, hover, pressed, focus and disabled states, the notification dot size and position at the base scale, the avatar chevron (shown in one frame only and not implemented, because the account menu does not exist yet), the "Ctrl + K" hint (shown in one frame only), and any tablet or mobile header. No logo image exists in the header design (the "K" tile belongs to the icon rail), so the brand is **text only**; no logo was invented.

### 15.2 Public interface

A control is **functional only when its callback is supplied**, so no control appears functional while doing nothing. Since Phase E.1 a control's **visibility is separate from its availability**: the optional `showUnavailableControls` prop (default `false`) shows each control that has no implementation as an explicitly unavailable one (section 19). There is no state, store, query or navigation inside the component.

| Prop                     | Type                                 | Default                             | Effect                                                                |
| ------------------------ | ------------------------------------ | ----------------------------------- | --------------------------------------------------------------------- |
| `brandName`              | string                               | `Krify PMS`                         | Brand text (truncated with an ellipsis when very long)                |
| `tagline`                | string                               | `Project management system`         | Text after the divider at 1280 px and wider; empty hides both         |
| `onSearch`               | `(query: string) => void`            | none                                | Renders the search field; called with the trimmed query on submit     |
| `searchLabel`            | string                               | `Search`                            | Accessible name of the search field                                   |
| `searchPlaceholder`      | string                               | `Search projects, tasks, people...` | Placeholder                                                           |
| `onNotificationsClick`   | `() => void`                         | none                                | Renders the notifications button                                      |
| `hasUnreadNotifications` | boolean                              | `false`                             | Shows the dot and changes the name to "Notifications, unread"         |
| `onInviteClick`          | `() => void`                         | none                                | Renders the "Invite member" button                                    |
| `onHelpClick`            | `() => void`                         | none                                | Renders the "Help" button                                             |
| `user`, `onAccountClick` | `{ name, avatarUrl? }`, `() => void` | none                                | Both are required to render the account button, named "Account: name" |

```jsx
<AppHeader
  onSearch={(query) => {}}
  onNotificationsClick={() => {}}
  hasUnreadNotifications
  onInviteClick={() => {}}
  onHelpClick={() => {}}
  user={{ name: 'Asha Singh' }}
  onAccountClick={() => {}}
/>
```

### 15.3 Tokens, font and responsive behavior

- **Tokens:** `surface`, `border`, `fg`, `fg-secondary`, `fg-muted`, `border-control`, `page` (hover), `brand-subtle` (pressed), `brand` (dot, initials background, focus), `fg-inverse`, `focus`, and the `font-ui` font. No hex values and no custom CSS.
- **Inter:** `font-ui` is set on the header only. In the harness, the browser reported the header font as Inter Variable with the font file loaded, while plain text beside it stayed on the system font. Inter is **not applied globally**.
- **At 768 px and wider:** one row, brand on the left, search in the middle (centered when the side columns are equal, with the brand and actions never narrower than their content), actions on the right. The tagline and divider appear from 1280 px.
- **Below 768 px:** the search field moves to a second full-width row; the brand and the action buttons stay on the first row. Nothing is hidden, so no control needs a replacement, and no mobile navigation is introduced. Long brand names truncate (maximum 16 rem); the full name is not otherwise exposed.
- **Positioning:** the header is a normal block element; it is not fixed or sticky, so the future layout decides that.

### 15.4 Accessibility behavior and verification

Verified in a real browser with the real component and stylesheet (temporary harness, removed): tab order was search, notifications, invite, help, account; each focused control showed a 2 px brand-color outline with a 2 px offset; Enter activated a button; submitting the search passed the trimmed query to the callback; no horizontal overflow, overlap or clipping was found at 320, 375, 768, 1366 and 1920 px for four fixtures (all controls, photo avatar, very long names, brand only); and with the root font size set to 200 percent (a text-size check, **not** browser zoom) the header grew (113 px at 1920 px wide) without overlap or overflow. No console errors were logged.

A second, targeted pass checked three things:

- **Photo avatar:** a valid embedded 96 by 96 image loaded, was drawn as a 32 px circle centered in its 36 px button, did not change the 57 px header height or cause overflow, and the button kept its accessible name and an empty `alt` on the image. The black avatar seen in the first pass was a defect in the temporary fixture (a mis-escaped data URI), not in the component.
- **Pointer hover:** with a real pointer over the Help and Notifications buttons, the background became `#f8fafc` (the `page` token) and the icon stayed `#334155` (about 9.9:1). The Invite button uses the identical class string. The account button has no hover background by design (no Figma evidence for one).
- **Browser zoom: not verified.** The zoom keyboard shortcut had no effect in the available browser tooling (device pixel ratio and window width were unchanged), so real 200 percent zoom could not be tested. As a separate, weaker result, a 683 px wide viewport (the width a 1366 px window has at 200 percent zoom) and a 683 px viewport with a 200 percent root font size both showed no overflow, overlap or clipping (97 px and 193 px high, two rows), and keyboard focus stayed visible and inside the viewport.
- **Pressed state: not observed.** The tooling cannot hold the mouse button down, so only the generated rule (`active:bg-brand-subtle`, `#eff6ff`, with `fg-secondary` text at about 9.5:1) was confirmed.

- **Landmarks and names:** a `header` (banner) landmark; the search is a `search` landmark with a labelled search box; every icon-only button has an accessible name; icons are `aria-hidden`; the avatar image has an empty `alt` because the button already names the user; unread state is in the button name as well as the dot.
- **Contrast (computed from token values):** icons `fg-secondary` on white 10.35:1; tagline and placeholder `fg-muted` on white 4.76:1; focus ring and dot `brand` on white 5.75:1; initials white on `brand` 5.75:1; search border `border-control` meets 3:1.
- **Targets:** 36 px icon buttons and a 36 px search field, above the 24 px WCAG 2.2 AA minimum.
- **Not claimed:** this is not a full WCAG assessment. Real browser zoom, the observed pressed state, screen readers, forced-colors mode and touch devices were not tested, and there is no automated visual-regression test. The component has no animation, so reduced-motion behavior does not apply.

### 15.5 Figma deviations and provisional decisions

| Decision                                         | Figma or default                            | Reason                                                               | Kind                     |
| ------------------------------------------------ | ------------------------------------------- | -------------------------------------------------------------------- | ------------------------ |
| Search border `border-control` (`#7b8ba1`)       | Figma uses a light grey border              | A control boundary needs 3:1                                         | Accessibility adjustment |
| Placeholder and tagline `fg-muted`               | Figma placeholder is a lighter grey         | Small text needs 4.5:1                                               | Accessibility adjustment |
| Search field 36 px high, 576 px maximum          | About 33 px high and 544 px wide (inferred) | Matches the 36 px target used for the other header controls          | Provisional              |
| Tagline 12 px medium, uppercase, `tracking-wide` | Smaller caps text with unknown tracking     | Nearest tokenless Tailwind step; size and tracking unverified        | Provisional              |
| Tagline hidden below 1280 px                     | Not designed                                | Prevents the side columns from squeezing the search                  | Provisional responsive   |
| Search on its own row below 768 px               | Not designed                                | Keeps every control visible without a new mobile navigation          | Provisional responsive   |
| Brand is plain text, not a link                  | Not specified                               | No home destination is approved for the header yet                   | Provisional              |
| No avatar chevron, no "Ctrl + K" hint            | Present in one frame only                   | They imply an account menu and a keyboard shortcut that do not exist | Deferred                 |

### 15.6 Deferred functionality and integration requirements

- **No business behavior:** the callbacks are provided by whoever renders the header. Nothing is fetched or stored, and there is no authentication, logout, global search, notification feed, invite flow, help content, account menu, chat or Inbox.
- **MainLayout integration (later phase):** render the header from `MainLayout` with real callbacks, move the pages' own `<main>` landmark and `min-h-screen` sizing so there is one landmark and no double full-height stack, decide whether the header is sticky, and decide whether the tagline wording should be translated or configured.
- **Known limitations:** the brand has no logo asset; sizes are inferred from a scale factor; the header is only verified at desktop width against the Figma design, and the narrow layout is an engineering default; there is no automated visual test.

## 16. Implemented in Phase D.2: primary sidebar

`src/app/layouts/PrimarySidebar.jsx` (colocated test `PrimarySidebar.test.jsx`). It lives in the application layer. **`MainLayout` was not changed, so it is not shown in the running application yet.** _(Phase E update: it is now rendered by `MainLayout`; see section 18.)_ It was verified in a temporary isolated harness that has been removed.

### 16.1 Figma evidence and its limits

The Figma MCP was **still rate-limited**; no live read was attempted for this phase. Evidence is the saved node metadata (frames `139:582`, repeated in about eight screens, and `200:4`) and saved renderings of the Home and project (task list) screens.

| Figma element                                        | Observed                                                                                                                         | Implemented as                                                            |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `Aside - PrimaryIconSidebar` `139:582` (65.625 wide) | Brand-blue vertical rail, full height, no label text                                                                             | `nav`, `w-14` (56 px), `bg-brand`                                         |
| `Aside - Primary Blue Left Navigation Strip` `200:4` | **1:1 frame**: 56 px wide, 10 px side padding, 36 px brand tile at y=12, 36 px buttons, 20 px icons with an 8 px inset, 8 px gap | The dimensions used: `px-2.5`, `size-9`, `size-5`, `gap-2`, `py-3`        |
| Brand mark `139:584`                                 | 36 px tile with a "K" mark (text "K" in `200:7`; an SVG in `139:585`)                                                            | Decorative text tile (see deviations)                                     |
| Five icon links `139:590` to `139:607`               | Home (active), sparkle or AI, layers, analytics bars, grid or apps                                                               | Consumer-supplied items; the active one is a white tile with a brand icon |
| Bottom more button `139:613`                         | A more or ellipsis icon pinned to the bottom                                                                                     | `footerItems` group pinned with `mt-auto`                                 |

**Scale check.** The 65.625 frames divide to whole numbers by 1.1719 (65.625 to 56, 42.1875 to 36, 23.4375 to 20), which matches the 1:1 frame `200:4` exactly, so 56, 36 and 20 px are consistent across frames. The earlier "about 66 px" is the scaled value, not the CSS width. Vertical rhythm differs slightly between frames (the gap between items is 8 px in `200:4` and about 10 px in the scaled frames; the first item starts at y=72 in `200:4` and about 68 in the scaled frames); the implementation uses the 8 px gap and y=68, a **provisional** choice.

**Not specified in Figma:** labels or tooltips, hover, pressed, focus and disabled states, any collapse or expand control, and any tablet or mobile behavior. `200:4` shows only four icon buttons (the other frames show five); the fifth is treated as the established set, and this discrepancy is unresolved.

**Navigation inventory and product decisions.**

| Kind                  | Items                                                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Verified in Figma     | Home, sparkle or AI, layers, analytics, grid or apps, more (icons only; the layer names are the only naming evidence)                         |
| Approved product      | Remove the standalone Inbox; support project group chat                                                                                       |
| Unresolved            | The label, destination and meaning of every icon except Home, and which of them are application-level modules. No label or route was invented |
| Deferred destinations | Every item except Home. Only `/` exists as a route today                                                                                      |

**Inbox.** The primary rail contains no Inbox icon; the Inbox row appears only in the secondary sidebar (Phase D.3). Nothing was implemented for it, and the sparkle, layers and grid icons were **not** mapped to a Chat destination.

### 16.2 Public interface

The component is controlled and has no internal selection state. Each item is `{ id, label, icon, to?, onClick?, disabled? }`.

| Prop          | Type           | Default   | Effect                                                               |
| ------------- | -------------- | --------- | -------------------------------------------------------------------- |
| `items`       | array of items | `[]`      | Main group under the brand tile                                      |
| `footerItems` | array of items | `[]`      | Group pinned to the bottom; not rendered when empty                  |
| `activeId`    | string         | none      | The current item. Only items with `to` can be current                |
| `label`       | string         | `Primary` | Accessible name of the `nav` landmark                                |
| `brandMark`   | node           | `K`       | Decorative text in the tile at the top; a falsy value hides the tile |

**Item rules (one rule per kind, no flags to combine):** `to` renders a router `Link`; otherwise `onClick` renders a `button`; an item with neither, or with `disabled`, renders a **disabled button** (explicitly unavailable, not a silently inert control). Labels are required because Figma shows icons only.

```jsx
<PrimarySidebar
  activeId="home"
  items={[{ id: 'home', label: 'Home', icon: Home, to: '/' }]}
  footerItems={[
    { id: 'more', label: 'More', icon: Ellipsis, onClick: openMore },
  ]}
/>
```

**Active-state ownership.** The parent (later `MainLayout`, from the router location) decides `activeId`. The component keeps no copy, so a click does not mark an item current until the parent says so (the tests check this). Only links are ever current; buttons are actions and never show the current style or `aria-current`.

### 16.3 Tokens, font and layout

- **Tokens:** `brand` (rail), `fg-inverse` (icons, brand text, focus ring, 15 percent tile), `surface` and `brand` (active tile and icon), `brand-hover` and `brand-active` (hover and pressed), `font-ui`. No hex values and no custom CSS. The Figma rail uses the brand color, so the standard focus color (`focus`, the brand color) would be invisible on it; the focus ring is therefore `fg-inverse` (white, 2 px, 2 px offset).
- **Layout:** a flex column, 56 px wide, `shrink-0`. It has no fixed or viewport-based height: it fills the height its parent gives it. If that height is shorter than the content (about 350 px) the rail scrolls on its own; otherwise it does not scroll. Positioning, header offset, sticky behavior and visibility are the parent layout's job.
- **Inter:** `font-ui` is set on the rail; it only renders the brand letter. Inter is not applied globally.
- **Sizing units:** the width and sizes are in rem-based utilities, so the rail doubles in width (112 px) when the root font size is 200 percent. This is normal for text scaling and was observed to cause no overlap.

### 16.4 Accessibility behavior and verification

Verified in a real browser with the real component and stylesheet (temporary harness, removed):

- **Geometry matched Figma `200:4`:** 56 px rail, 36 px targets, 20 px icons, brand tile at (10, 12), first item at y=68; no overlap, overflow or clipping at 320 by 568, 375 by 812, 768 by 1024, 1366 by 768 and 1920 by 1080 (the rail was the full container height in each), including an 66-character label.
- **Constrained height:** at 320 px available height the rail scrolled (content 348 px) and the last item stayed reachable. The first check found that scrolling the last item into view clipped the bottom 4 px of its focus ring; `scroll-py-1` (4 px scroll padding) fixes this, and the ring of every enabled item stayed fully inside the rail, forward and backward, with no horizontal scrollbar.
- **Keyboard:** Tab reached items in order and skipped disabled items; each focused item showed a 2 px white outline with a 2 px offset; Enter followed a link; Space triggered a button.
- **Hover (real pointer):** a hovered link became `#0046db` (`brand-hover`) with white icon (about 7.2:1); the active item did not change.
- **Parent-controlled selection:** when the parent changed `activeId` after navigation, the white tile moved to the new item and `aria-current="page"` moved with it.
- **Text size:** with the root font size at 200 percent (a text-size check, **not** browser zoom) there was no overlap or overflow.
- **Semantics (automated tests and the real page):** a `nav` landmark with a label, a list per group, icon-only items named by `aria-label`, decorative icons and brand text `aria-hidden`, `aria-current="page"` on the current link, and native `disabled` on unavailable items.
- **Contrast (computed from token values):** white icons on `brand` 5.75:1; `brand` icon on the white active tile 5.75:1; white on `brand-hover` 7.24:1, on `brand-active` 9.06:1; the white focus ring on `brand` 5.75:1. The active item is also distinguished by shape (a filled tile) and `aria-current`, not color alone. The 15 percent brand tile text is decorative large text and is about 4:1 against white. Unavailable items use 60 percent opacity, which is exempt as a disabled control.
- **Targets:** 36 px, above the 24 px WCAG 2.2 AA minimum.
- **Not verified:** real browser zoom, the pressed state (only the generated `active:bg-brand-active` rule), screen readers, forced-colors mode, touch devices, reduced motion (the component has no animation), and there is no automated visual-regression test. This is not a full WCAG assessment.

### 16.5 Deviations and provisional decisions

| Decision                                                   | Figma or default                                  | Reason                                                                                    | Kind                      |
| ---------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------- |
| Brand "K" is a decorative text tile, not the official mark | The Figma tile contains a K mark (SVG)            | The exact asset is not available and must not be redrawn; the text treatment is temporary | Provisional               |
| Tile fill is `fg-inverse` at 15 percent                    | A lighter blue tile (exact value unverified)      | Expresses a lighter tile with an existing token                                           | Provisional               |
| White focus ring instead of the brand-colored focus token  | Not specified                                     | The brand ring is invisible on the brand rail                                             | Accessibility adjustment  |
| Hover `brand-hover`, pressed `brand-active`                | Not specified                                     | Existing hover and pressed tokens for the brand fill                                      | Provisional               |
| Unavailable items at 60 percent opacity and not focusable  | Not specified                                     | Explicit unavailable presentation without inventing destinations                          | Provisional               |
| Labels are required props                                  | Figma shows no labels or tooltips                 | Icon-only controls need accessible names, and none may be invented                        | Accessibility requirement |
| No tooltips                                                | Not specified                                     | No tooltip system is approved; add one only with a demonstrated requirement               | Deferred                  |
| 8 px item gap and first item at y=68                       | 8 px (`200:4`) versus about 10 px (scaled frames) | Frames disagree slightly                                                                  | Provisional               |

### 16.6 Deferred functionality and integration requirements

- **Not built:** any real destination other than what the consumer passes, labels for the verified icons, tooltips, permissions, collapse or expand, a mobile drawer or bottom bar, the Secondary Sidebar and chat or Inbox.
- **Secondary Sidebar (Phase D.3):** its width is 240 px in the 1:1 frame, and it sits to the right of the rail; the Inbox row and the Home, My Tasks and Favorites groups belong there.
- **MainLayout integration (Phase E):** place the header and rail with the parent owning height and scrolling (the pages' own `<main>` and `min-h-screen` need revisiting), derive `activeId` from the router location, supply confirmed labels and routes, decide how the rail behaves below 768 px (it takes 56 px of a 320 px screen), and confirm the product meaning of the sparkle, layers and grid icons.
- **Known limitations:** sizes are inferred from a scale factor, the brand is text only, and the verification used a standalone harness, not the real application shell.

## 17. Implemented in Phase D.3: secondary sidebar

`src/app/layouts/SecondarySidebar.jsx` (colocated test `SecondarySidebar.test.jsx`). It lives in the application layer. **`MainLayout` was not changed, so it is not shown in the running application yet.** _(Phase E update: it is now rendered by `MainLayout`; see section 18.)_ It was verified in a temporary isolated harness that has been removed.

### 17.1 Figma evidence and its limits

The Figma MCP was **still rate-limited**; no live read was attempted. Evidence is the saved node metadata (`200:24` in the 1:1 frame, `132:683` in the Home frame, and the 281.25 wide scaled frames) and saved renderings of the Home and project (task list) screens.

| Figma element (node)                                        | Observed                                                                                                            | Implemented as                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `Aside - Secondary Sidebar` `200:24` (**1:1**, exact)       | 240 px wide (239 plus a 1 px border), 56 px heading row with 16 px side padding                                     | `nav`, `w-60`, `border-r`, heading `min-h-14` with a bottom border                     |
| Item rows `200:29` to `200:39` (1:1)                        | 12 px side inset, 215 px wide, 36 px high, 16 px icon at x=10, label at x=36                                        | Rows `min-h-9`, `px-2.5`, `gap-2.5`, `size-4` icon, in a `px-3` container              |
| "SPACES" label row `200:44` (1:1)                           | 36 px high, 12 px caps text, 10 px inset                                                                            | `h3`, `min-h-9`, `text-xs` uppercase, `tracking-wide`                                  |
| Space row (`200:47` 1:1; `BU-1 Active Space` in `132:683`)  | 32 px high (1:1), 20 px tile with the space initial, label, plus button at the end (Home frame)                     | `mark` tile `size-5`, row `min-h-8`, optional `action` plus button                     |
| Nested project rows (1:1; "Workspace Subtree" in `132:683`) | 28 px high, 20 px indent, 195 px wide; tree guide line at x about 16; folder icon (Home frame) or a dot (1:1 frame) | Nested list `ml-4`, 1 px guide, rows `min-h-7`; icon only when the consumer passes one |
| Workspace selector header (`132:684`)                       | Workspace name with a hex icon and a plus button                                                                    | `heading` plus optional `headingAction` (the hex icon is not reproduced)               |
| "SPACES" plus button (`132:683`)                            | Small plus at the end of the label row                                                                              | Section `action`                                                                       |
| Divider above "SPACES" (saved rendering)                    | A horizontal line between the top group and "SPACES"                                                                | `border-t border-border` between sections                                              |

**Dimensions: exact versus inferred.** Everything in the first three columns marked 1:1 is an **exact 1:1 measurement** from `200:24` and was reproduced and measured in the browser (240, 56, 12, 215, 36, 32, 28, 20 and 195 px). Values from the Home frame (scaled by about 1.19) are **inferred**; that frame computes to a 224 px sidebar and 28.8 px rows, which disagrees with the 240 px of both the 1:1 frame and the project frames (281.25 divided by 1.1719). 240 px is used because it is exact in one frame and consistent in the others.

**Differences between frames (unresolved):** the Home frame has four top items (Home, Inbox, My Tasks, Favorites) while the 1:1 frame has three (no Favorites); child rows are 12 px text with dots in the 1:1 frame and 14 px text with folder icons in the Home and project frames; the 1:1 frame lists "Chits App" and the Home frame "Creative Casting" as the fourth project. Rows use 14 px text throughout (the larger, more common size), which is **provisional**.

**Not specified in Figma:** hover, pressed, focus and disabled states, any collapse or expand control or chevron (children are always shown), badges other than Inbox's, a tablet or mobile layout, and any tooltip. A "more" (ellipsis) button appears on the active project row in one frame; it opens a context menu, which is out of scope and not implemented.

### 17.2 Navigation inventory and the Inbox exclusion

| Kind                  | Items                                                                                                                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Verified labels       | Home, Inbox, My Tasks, Favorites, SPACES, a space ("BU-1") and its projects (Roadscope, TuneConnect, Subzillo, Chits App or Creative Casting). These are sample content, not a confirmed navigation inventory |
| Approved product      | **No standalone Inbox**; project group chat is supported later                                                                                                                                                |
| Unresolved            | The routes and modules behind every label, which items are permanent versus per-workspace content, and whether Favorites is part of the final navigation                                                      |
| Deferred destinations | All of them. Only `/` exists as a route today                                                                                                                                                                 |

**Inbox.** Figma draws an Inbox row with a badge showing 4 (`Link - Inbox with Badge` in `132:683`, the second row of `200:24`). **The approved product decision takes precedence:** there is no Inbox row, no badge support (Inbox is the only badge in the design) and no destination, and it was **not** replaced by a Chat row. Project group chat remains a later feature. Nothing links the Primary Sidebar icons to this content.

### 17.3 Public interface

The component is controlled; it has no selection or expansion state. All data comes from props, and the component contains no labels or destinations of its own.

| Prop            | Type                                  | Default     | Effect                                                                     |
| --------------- | ------------------------------------- | ----------- | -------------------------------------------------------------------------- |
| `label`         | string                                | `Secondary` | Accessible name of the `nav` landmark (the primary sidebar's is `Primary`) |
| `heading`       | string                                | none        | Title row, rendered as an `h2`; wraps when long                            |
| `headingAction` | `{ label, onClick }`                  | none        | Plus button in the title row; rendered only when `onClick` is supplied     |
| `sections`      | `{ id, heading?, action?, items? }[]` | `[]`        | Groups, separated by a divider; an optional `h3` names the section's list  |
| `activeId`      | string                                | none        | The current link item, at the top level or nested. Owned by the parent     |

Item: `{ id, label, icon?, mark?, to?, onClick?, disabled?, action?, children? }`. `mark` (short text) shows a brand-colored tile instead of an icon. `children` renders **one** nested level (the projects of a space); deeper levels are ignored, and there is no recursive configuration.

**Item rules (one rule per kind):** `to` renders a router `Link`; otherwise `onClick` renders a `button`; an item with neither, or with `disabled`, renders a **disabled button** (explicitly unavailable). A disabled item cannot navigate or call back even if `to` or `onClick` is supplied. `disabled` applies to the **row only**. `action` adds a separate plus button at the end of the row and is rendered only with an `onClick`; its `label` is the accessible name. **The action is an independent control (a sibling of the row, never nested in it): it does not depend on the row's `to`, `onClick` or `disabled`, and activating it never navigates or calls the row's callback. A disabled row therefore keeps a working plus action if one is supplied. This is the intended and tested behavior; to make an action unavailable, omit it.**

```jsx
<SecondarySidebar
  heading="Workspace"
  activeId="home"
  sections={[
    {
      id: 'main',
      items: [{ id: 'home', label: 'Home', icon: House, to: '/' }],
    },
  ]}
/>
```

**Active-state ownership.** The parent decides `activeId` (later from the router location). A click does not mark an item current until the parent says so (tested). Only links are ever current; buttons never show the current style or `aria-current`. **Expansion state:** none exists, because Figma shows no expand control.

### 17.4 Tokens, typography, layout

- **Tokens:** `surface` (background), `border` (right edge, heading and section dividers, tree guide), `fg` (heading), `fg-secondary` (items and plus buttons), `fg-muted` (section labels and unavailable items), `brand` and `brand-subtle` (current item, tile fill), `fg-inverse` (tile letter), `page` (hover), `focus`, `font-ui`. No hex values and no custom CSS.
- **Typography (Inter via `font-ui`, applied on this component only, not globally):** heading 16 px semibold; rows 14 px medium; section label 12 px semibold uppercase. The section label uses `fg-muted` (4.76:1) instead of Figma's lighter grey.
- **Layout:** a flex column, 240 px wide, `shrink-0`, with no fixed or viewport-based height. The heading stays in place, and only the list below it scrolls (`overflow-y-auto` with `scroll-py-1`, as in the primary sidebar) when the height it is given is too short. Positioning, height, the header offset and visibility are the parent layout's job.
- **Long content:** headings, section labels and row labels **wrap** instead of truncating, so no text is clipped and no tooltip is needed; rows and the heading grow. Row and action padding reserves room so the plus buttons never cover text.

### 17.5 Accessibility behavior and verification

Verified in a real browser with the real component and stylesheet (temporary harness, removed):

- **Geometry matched the 1:1 frame:** 240 px wide, heading 56 px, first item at y=68, rows 36, space row 32, nested rows 28 at a 20 px offset and 195 px wide, Inter applied.
- **Viewports:** no overlap of labels, no clipping and no horizontal overflow at 320 by 568, 375 by 812, 768 by 1024, 1366 by 768 and 1920 by 1080 (the sidebar is 240 px wide in each; combined shell behavior was not tested).
- **Long content:** a very long heading, section heading, space name and project name wrapped (heading 89 px, a project row 88 px high) with nothing clipped, and 20 projects scrolled inside the sidebar.
- **Short containers:** at 568 px with 20 projects, and in a 200 px container, the list scrolled while the heading stayed fixed; Tab and Shift+Tab reached every enabled item, including the last, and each item's focus ring stayed fully inside the scroll area, with no horizontal scrollbar.
- **Keyboard:** Tab order was heading action, links and actions in reading order; both disabled items were skipped; every focused control showed the 2 px brand outline with a 2 px offset; Enter followed links and Enter and Space triggered buttons.
- **Hover (real pointer):** a hovered row became `#f8fafc` (`page`) with `#334155` text; the current item was unchanged.
- **Parent-controlled selection:** after navigating, the parent's `activeId` moved the current style and `aria-current="page"` to the new link.
- **Text size:** with the root font size at 200 percent (a text-size check, **not** browser zoom) there was no clipping or horizontal overflow; the sidebar doubled to 480 px (rem sizing), and the plus buttons stayed clear of the text.
- **Semantics:** a `nav` landmark with a label distinct from the primary sidebar's, an `h2` title, `h3` section labels that name their lists, lists for groups and children, `aria-current="page"` on the current link, native `disabled` on unavailable items, decorative icons and the space tile `aria-hidden`, named icon-only plus buttons, and no `title`-only names.
- **Contrast (computed from token values):** current text `brand` on `brand-subtle` 5.29:1; item text `fg-secondary` on white 10.35:1 and on `page` 9.90:1; section labels `fg-muted` on white 4.76:1; the focus ring `brand` on white 5.75:1; the tile letter white on `brand` 5.75:1. The current item is also distinguished by shape (a filled background) and `aria-current`, not color alone. Unavailable items use `fg-muted` and are exempt as disabled controls.
- **Targets:** rows 28 to 36 px high and 24 px plus buttons, meeting the WCAG 2.2 AA 24 px minimum (nested rows and the plus buttons are the smallest targets).
- **Not verified:** real browser zoom (the zoom shortcut had no effect in this tooling and was not retried), the pressed state (only the generated `active:bg-brand-subtle` rule), screen readers, forced-colors mode, touch devices, and reduced motion (there is no animation). There is no automated visual-regression test, and this is not a full WCAG assessment. The geometry matches the 1:1 frame, but no pixel-level comparison was made.

### 17.6 Deviations and provisional decisions

| Decision                                                          | Figma or default                                    | Reason                                                                  | Kind                      |
| ----------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------- |
| No Inbox row or badge                                             | Drawn in Figma                                      | Approved product decision                                               | Product decision          |
| Section label and unavailable items use `fg-muted`                | Lighter grey                                        | Small text needs 4.5:1                                                  | Accessibility adjustment  |
| Row text 14 px, nested rows included                              | 12 px nested text in the 1:1 frame, 14 px elsewhere | The larger, more common size; frames disagree                           | Provisional               |
| Hover `page`, pressed `brand-subtle`, focus `focus`               | Not specified                                       | Existing tokens                                                         | Provisional               |
| Labels, headings, destinations and actions are all props          | Figma shows sample content                          | No navigation inventory is confirmed                                    | Deferred                  |
| Space tile is a text initial; the workspace hex icon is not drawn | A tile and an icon                                  | The tile is a text initial in Figma; the icon asset must not be redrawn | Provisional               |
| Children always visible, no collapse control                      | No control in Figma                                 | Do not invent expand behavior                                           | Deferred                  |
| One nested level, no tree guide connectors                        | Guide line plus short horizontal connectors         | Only a vertical guide line is reproduced                                | Provisional               |
| Long text wraps, no truncation or tooltip                         | Not specified                                       | Avoids clipping without a tooltip system                                | Accessibility requirement |
| Active project "more" menu not implemented                        | Ellipsis button in one frame                        | A context menu is out of scope                                          | Deferred                  |

### 17.7 Deferred functionality and integration requirements

- **Not built:** any real routes or labels, Inbox or Chat, project, workspace or space creation (the plus buttons only call what the parent supplies), search, filters, favorites behavior, collapse or expand, context menus, drag and drop, permissions and a mobile drawer.
- **MainLayout integration (Phase E):** place the header, the 56 px primary sidebar and this 240 px column with the parent owning height and scrolling (the pages' own `<main>` and `min-h-screen` need revisiting); derive `activeId` from the router location; supply confirmed labels, routes and actions from the modules that own them; decide how both sidebars behave below 768 px (together they take 296 px of a 320 px screen, so they cannot both stay visible); and decide the heading level if an `h2` is wrong for the page structure. The 480 px width at a 200 percent root font size is an isolated component result and does not establish usable small-screen reflow for the shell: the parent layout owns the overall shell dimensions, the sidebars' responsive visibility and any collapse, and that must be solved and verified in Phase E.
- **Known limitations:** sizes beyond the 1:1 frame are inferred from scale factors, the verification used a standalone harness (not the real application shell), and the sample content in Figma is not a confirmed navigation structure.

## 18. Implemented in Phase E: application shell (`MainLayout`)

`src/app/layouts/MainLayout.jsx` now renders the `AppHeader`, `PrimarySidebar` and `SecondarySidebar` around the matched route, so **the running application shows the integrated shell on Home**. The standalone 404 stays outside it. No business module, route or data was added.

### 18.1 Composition and the Figma discrepancy

The Figma screens (saved metadata of `139:582` and its siblings, and saved renderings of the Home and project screens) place the **primary rail at the full height of the left edge** and the **header to the right of the rail**, above the secondary sidebar and the content. That differs from the illustrative tree in the Phase E brief (header across the whole top, then both sidebars beneath it). The brief made its tree "subject to verified Figma placement", so **the Figma arrangement is implemented**:

```
MainLayout (flex row, h-dvh)
├── skip link
├── primary rail wrapper (md and wider) → PrimarySidebar        (full height)
└── column (flex-1, min-w-0)
    ├── AppHeader
    └── body (flex row, min-h-0, flex-1)
        ├── navigation panel → [PrimarySidebar copy, below md only] + SecondarySidebar
        └── <main id="main-content"> → <Outlet />
```

**Decision record.** The conceptual arrangement described before implementation differed from the saved Figma evidence; the implementation followed the saved Figma evidence, and the **Figma-based arrangement was then explicitly accepted** (full-height primary rail at the left edge, header to its right, secondary sidebar and content below the header). This rests on **saved** node metadata and renderings, not on live Figma verification (the Figma access limit still applied), and no pixel-level equivalence is claimed. Future material design conflicts are to be reported before implementation.

The three dimensions from earlier phases are unchanged and were re-measured in the real app: header 57 px (56 plus its border), rail 56 px, secondary sidebar 240 px. **Unresolved Figma differences are unchanged** (224 versus 240 px, three versus four top items, nested-row typography, conflicting sample project names, the temporary text brand tile, the simplified tree guide). The responsive behavior below is **not** from Figma.

### 18.2 Production navigation inventory

Only what exists is shown: the primary rail has **Home**, and the secondary sidebar has the heading **Krify PMS** (the product name, as in Figma's heading) and one **Home** link. Home is the only implemented route (`ROUTE_PATHS.HOME`). Everything else in Figma stays out until confirmed: the sparkle, layers, analytics, grid and more icons, Favorites, Spaces, projects, creation actions, search, notifications, the account menu, Inbox and chat. **These are deferred product decisions, not missing component support**: the components already accept every one of these structures through props, and `MainLayout` supplies only a subset. Since Phase E.1 the header's search, notification, invite, help and account controls are **shown as unavailable controls** (section 19) because their callbacks are not supplied; they are visible but not functional. The duplicate Home entries (rail and secondary column) mirror Figma's structure, where Home appears in both.

### 18.3 Route integration and active state

`AppRoutes` is unchanged: Home is a child of the pathless `MainLayout` route, and `*` renders the standalone `NotFoundPage`. Direct loads, refresh, back and forward, and Back to Home were verified in the browser. The active item is **derived from the router** (`useMatch` on `ROUTE_PATHS.HOME`, exact) and passed down as `activeId`; there is no stored selection, Redux slice or synchronization effect.

### 18.4 Landmarks and typography

- **One `main`.** `MainLayout` owns `<main id="main-content" tabindex="-1">`. `FoundationPage` was changed from its own `<main>` (with `min-h-screen` and a page background) to a plain content `div` (`min-h-full`, centered, `break-words` on its text). `NotFoundPage` was not changed and keeps its own `<main>`.
- **Landmarks:** `banner` (header), `navigation` named "Primary", `navigation` named "Secondary", `main`.
- **Inter** is applied once, on the shell root with `font-ui`, so shell pages inherit it. The standalone 404 and the body stay on the system font, and the 404 does not download Inter (0 loaded fonts observed).

### 18.5 Responsive strategy (provisional engineering defaults)

| Width                    | Primary rail | Secondary sidebar                      | Header menu button | Content                                        |
| ------------------------ | ------------ | -------------------------------------- | ------------------ | ---------------------------------------------- |
| 1024 px and wider (`lg`) | always       | always                                 | hidden             | the rest (728 px at 1024)                      |
| 768 to 1023 px (`md`)    | always       | on demand, beside the content          | shown              | the rest (727 px at 1023 with it open)         |
| below 768 px             | on demand    | on demand (in the panel with the rail) | shown              | full width, **hidden while the panel is open** |

**Reasoning.** The thresholds are Tailwind's `md` (48 rem) and `lg` (64 rem) defaults, chosen by content: at 1024 px both sidebars (296 px) leave 728 px for content, while at 768 px they would leave 472 px; and 768 px is where the header already changes from two rows to one. The thresholds are in rem, so they follow the browser's own text-size setting. They are **not** designer-confirmed.

**Navigation disclosure (the smallest accessible interaction).** The menu button in the header (`aria-label` "Navigation menu", `aria-expanded`, `aria-controls` the panel) toggles an **in-flow, non-modal panel**. It was chosen over a modal drawer because it needs no focus trap, inert handling or scroll locking, no dependency and no fixed positioning, and it works with native Tab order: the panel sits between the header and `main` in the DOM, so Tab enters it right after the menu button. **Escape** closes it and returns focus to the menu button; **choosing a link** closes it and returns focus to the menu button; growing past 1024 px closes it (a `matchMedia` listener, the only effect in the shell) so it cannot be stale-open. Below 768 px the panel replaces the content while open, because side by side the content would be 24 px wide at 320 px. State is one local `useState`; nothing is persisted.

### 18.6 Height, width and scroll ownership

- **Height:** the shell root is `h-dvh` (dynamic viewport height). The header takes its natural height (it grew to 113 px at 200 percent text and wraps below 768 px when it has a search), and the body takes the rest with `flex-1 min-h-0`, so no header height is hard-coded.
- **Width:** the column and `main` use `min-w-0`, so long content cannot widen the shell. The `SecondarySidebar` was changed from `shrink-0` to `shrink min-w-0` so that, inside the below-768 panel, it narrows to the available width (see 18.9).
- **Scrolling:** there is **no document scrolling** in the shell. `main` scrolls its own content (`overflow-y-auto`); the rail and the secondary list scroll internally only when too short. There are no nested scrollers for the same content, and no global `overflow-hidden`.
- **Pages** should use `min-h-full` for full-height centering and avoid fixed heights; `main` is a block, so children are not shrunk.
- **Skip link:** "Skip to main content" is the first tab stop, visible on focus, and moves focus to `main`.

### 18.7 Actual browser verification

Verified in the **real production build served on my own port** (and read-only on the existing dev server), not in a harness. Browser measurements, in CSS pixels:

| Viewport     | Rail       | Header     | Secondary   | Main         | Menu button | Overflow |
| ------------ | ---------- | ---------- | ----------- | ------------ | ----------- | -------- |
| 1920 by 1080 | 56 by 1080 | 1864 by 57 | 240 by 1023 | 1624 by 1023 | hidden      | none     |
| 1366 by 768  | 56 by 768  | 1310 by 57 | 240 by 711  | 1070 by 711  | hidden      | none     |
| 1024 by 768  | 56 by 768  | 968 by 57  | 240 by 711  | 728 by 711   | hidden      | none     |
| 1023 by 768  | 56 by 768  | 967 by 57  | on demand   | 967 by 711   | 36 by 36    | none     |
| 768 by 1024  | 56 by 1024 | 712 by 57  | on demand   | 712 by 967   | 36 by 36    | none     |
| 767 by 1024  | on demand  | 767 by 57  | on demand   | 767 by 967   | 36 by 36    | none     |
| 375 by 812   | on demand  | 375 by 57  | on demand   | 375 by 755   | 36 by 36    | none     |
| 320 by 568   | on demand  | 320 by 57  | on demand   | 320 by 511   | 36 by 36    | none     |

Also observed: the panel open at 767 px (rail 56 plus secondary 240 side by side, content hidden) and at 1023 px (secondary beside a 727 px content); Tab entering the panel in order with the white ring on the rail and the brand ring on the secondary; Escape returning focus to the button; the panel closing when the viewport grew from 1023 to 1100 px and staying closed on return; the skip link (172 by 38 px, brand text on white) focusing `main` with an inset ring and no URL change; exactly one `main` and two active links (rail and secondary) on Home; direct load and refresh of `/` and an unknown path; Back to Home; browser back and forward; no console errors; and no requests other than the app's own assets (no API calls).

**Stress test (DOM-injected fixtures, not production code, since removed):** with 3,000 px of content in `main`, 40 extra secondary links (one with a very long label) and a 1366 by 420 window, `main` scrolled (3,363 px) and the secondary list scrolled, the header stayed at the top, and the window did not scroll; Tab reached the last of 41 secondary links with its ring inside the scroller, and reached controls inside `main` with their rings inside `main`.

**Text resizing (root font size at 200 percent, which is not browser zoom):** at 1366 px the rail was 112 px, the secondary 480 px and the header 113 px, with no overflow and no clipped labels; at 320 px the open panel stayed within the viewport (rail 112 px, secondary narrowed to 208 px) with no overflow. The first run found the Home heading overflowing its card at that size; `break-words` on the page text fixed it. Because media queries use the browser's default font size, this emulation does not move the breakpoints; a real browser text-size setting would.

### 18.8 Accessibility behavior

Automated tests cover the landmarks (one `banner`, one `main`, `navigation` names "Primary" and "Secondary"), the Home links and `aria-current`, the skip link, the menu button's `aria-expanded` and `aria-controls`, opening and closing, Escape with focus restoration, closing on a link, closing at the desktop width, the absence of search and other unsupported controls, and that the 404 has no header or navigation. The browser observations above cover visible focus, keyboard reach of overflowing content, reflow at 320 px and text resizing.

**Not verified:** real browser zoom (the zoom shortcut had no effect in the available tooling and was not retried), the pressed states, screen readers, forced-colors mode, touch devices, reduced motion (the shell has no animation), and pixel-level equality with Figma. There is no automated visual-regression test. This is **not a full WCAG assessment**. The jsdom tests do not prove CSS responsiveness; that was checked only in the real browser at the sizes listed.

### 18.9 Changes to earlier components

- **`AppHeader`:** one optional extension: `onMenuClick`, `isMenuOpen` and `menuControlsId` render a "Navigation menu" button, shown below 1024 px, as the first control. It follows the existing rule that a control is functional only when its callback is supplied. Four tests were added. Phase E.1 added `showUnavailableControls` (section 19).
- **`SecondarySidebar`:** `shrink-0` became `min-w-0 shrink` so it can narrow inside the below-768 panel at large text sizes; on desktop nothing shrinks it.
- **`PrimarySidebar`:** unchanged.
- **`FoundationPage`:** now content only (see 18.4). **`MainLayout.test.jsx`** was rewritten because its old test, that the layout adds no landmarks, is intentionally obsolete; the other old checks were kept in new form.

### 18.10 Bundle comparison

| Asset | Before Phase E             | After                      | Change                   |
| ----- | -------------------------- | -------------------------- | ------------------------ |
| CSS   | 20,191 B (gzip 4.97 kB)    | 21,495 B (gzip 5.21 kB)    | +1,304 B (+6.5 percent)  |
| JS    | 354,164 B (gzip 114.61 kB) | 369,397 B (gzip 119.40 kB) | +15,233 B (+4.3 percent) |
| Font  | 48,256 B                   | 48,256 B                   | none                     |

JS grew because the three layout components, the router matching hook and the Lucide icons they use are now bundled; the CSS grew by the shell's layout utilities (`h-dvh`, the `max-md` and `lg` variants, `sr-only`, and others). No dependency was added.

### 18.11 Deferred and unresolved

- **Product decisions:** the real navigation inventory and the routes, labels and meaning behind the sparkle, layers, analytics, grid and more icons; Favorites; Spaces and projects; whether the secondary heading is a workspace selector (in Figma) or just the product name (here); and whether the below-768 panel should be a modal drawer.
- **Design:** a designer-confirmed tablet and mobile layout, and the official brand mark.
- **Features not built:** search, notifications, invite, help, account and sign-out, Inbox and chat, and every business module.
- **Known limitations:** the panel replaces the content on small screens instead of overlaying it (a deliberate simplicity trade-off); the rail is rendered twice while the panel is open below 768 px, with only one copy visible (see 18.12); `AppHeader` places its right-hand actions in the middle grid column when there is no search field, which does not matter today because it renders none.

### 18.12 Final integration review: duplicated navigation, content preservation and focus transitions

The navigation disclosure is a **non-modal, in-flow** panel. It does not contain or trap focus, make the page inert, or claim modal behavior; the rest of the page is simply not displayed while it is open below 768 px.

**Duplicated navigation.** The primary rail is rendered **twice** only while the panel is open below 768 px: the permanent copy (`md` and wider) and a copy inside the panel (below `md`). The inactive copy is hidden with CSS (`display: none`), which removes it from the keyboard order and from the accessibility tree; the DOM-based page-reading tool lists hidden elements, so this was verified from computed styles and focusability, not from an accessibility-tree dump. Verified in the browser: at 1366, 1024, 1023, 768 and 767 px (closed and open) **no two elements share an `id`**, exactly one "Primary" landmark is rendered, the hidden copy's links cannot receive focus (programmatic `focus()` leaves focus elsewhere), the secondary sidebar exists once, and both copies show the same current-page state because both receive the same router-derived `activeId`. The panel's `id` is unique and is the target of the menu button's `aria-controls`. Unique ids are also checked by an automated test.

**Menu button.** It has the accessible name "Navigation menu", `aria-expanded` follows the state (tested), and `aria-controls` references the existing panel. At 1024 px and wider it is `display: none`, so it is neither rendered nor focusable (verified at 1366 px). Escape and choosing a link close the panel and return focus to the button, which is visible whenever the panel can be open.

**Content preservation.** Opening the panel hides `main` with `display: none` (below 768 px); it does not unmount the outlet. Verified two ways: an automated test with a stateful page (a counter, an uncontrolled input and a mount counter) shows the page mounts once and keeps its state and unsaved text across open, close and Escape; and in the real browser, with a DOM-injected input and tall content, the same `main` and page nodes persisted, the typed text and selection were unchanged, and the scroll position was preserved (1200 px before and after). Because nothing remounts, a future page will not refetch or lose state from the toggle alone. Keyboard focus moves to the menu button when the panel opens (the button was just activated) and stays there when it closes.

**Breakpoint listener.** One `matchMedia('(min-width: 64rem)')` listener is added once (empty dependency list) and removed on unmount (tested); the query is the same 64 rem as Tailwind's `lg` and matches the CSS behavior observed at 1023 and 1024 px. It only clears the open state when the viewport reaches desktop width.

**Focus across breakpoint transitions (real browser).**

| Transition                  | Focus before                      | Result                                                                                                                                                                         |
| --------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 767 to 768 px, panel open   | a link in the below-768 rail copy | that copy is hidden, so focus falls to the page body; the next Tab goes to the Secondary "Home" link (the browser keeps its position); the panel stays open beside the content |
| 1023 to 1024 px, panel open | a link in the secondary panel     | focus **stays** on the same link (now the permanent sidebar); the state is closed; the hidden menu button holds no focus                                                       |
| 768 to 767 px               | the permanent rail link           | the rail is hidden, so focus falls to the body; the next Tab goes to "Navigation menu"; reopening shows both navigations and hides `main`                                      |

Focus is never left inside hidden navigation, but when a resize hides the focused element the browser drops focus to the page and keyboard navigation continues from that position; the shell does not move focus itself, because resizing while using the keyboard is rare. This is a known behavior, not a verified-perfect one. **Not tested:** real touch devices, screen readers and real browser zoom.

## 19. Implemented in Phase E.1: header visual completeness

Before this phase the running application showed only the brand (and, below 1024 px, the menu button) in the header, because every Figma control rendered only when its callback was supplied and `MainLayout` supplies none. Phase E.1 separates **visibility** from **functional availability**, so the header shows its Figma structure without anything pretending to work.

### 19.1 Interface

`AppHeader` has one new optional prop, `showUnavailableControls` (default `false`). The default behavior, and every existing test of it, is unchanged. With the prop set, each control that has no implementation is rendered as an **unavailable** control; a control that does have a callback stays fully functional (and is not duplicated). `MainLayout` sets the prop and passes **no** callbacks, user, counts or data.

| Control       | Functional when             | With `showUnavailableControls` and no implementation                                            |
| ------------- | --------------------------- | ----------------------------------------------------------------------------------------------- |
| Search        | `onSearch`                  | a disabled field, name "Search, not available yet", with the existing placeholder               |
| Notifications | `onNotificationsClick`      | a disabled bell, name "Notifications, not available yet", **no** unread dot                     |
| Invite        | `onInviteClick`             | a disabled user-plus, name "Invite member, not available yet"                                   |
| Help          | `onHelpClick`               | a disabled help circle, name "Help, not available yet"                                          |
| Account       | `user` and `onAccountClick` | a disabled generic person icon, name "Account, not available yet" (no name, initials or avatar) |

### 19.2 Unavailable behavior and accessibility

- **Native `disabled`**, with the same treatment as the sidebars' unavailable items (60 percent opacity, `not-allowed` cursor). No handler exists, so nothing can fire.
- **The state is stated in the accessible name** ("not available yet"), not only by dimming. The wording is provisional.
- **The disabled search is not a `search` landmark**, so assistive technology is not given an unusable landmark. A functional search still is one.
- **Keyboard:** disabled controls are skipped by Tab; on desktop the tab order is the skip link, the rail Home, then the secondary Home (verified). The menu button stays the first header tab stop below 1024 px. **Tradeoff:** screen-reader users meet the disabled controls in browse mode, not by Tab; a focusable `aria-disabled` pattern would need a tooltip, which is not approved.
- **No invented data:** no unread dot, user name, initials, avatar, count or search result; this is covered by tests.

### 19.3 Appearance and actual browser measurements

Verified in the **real production build served on my own port**, with Inter applied and no console errors. Desktop shows the brand and tagline on the left, the disabled search centered (576 px wide, 36 px high; at 1366 px it is centered on the header column), and four disabled 36 px icon buttons on the right; the header stays 57 px high.

| Viewport     | Header     | Search            | Controls   | Brand                                    | Overflow / overlap |
| ------------ | ---------- | ----------------- | ---------- | ---------------------------------------- | ------------------ |
| 1920 by 1080 | 1864 by 57 | 576 by 36         | 5          | full                                     | none               |
| 1366 by 768  | 1310 by 57 | 576 by 36         | 5          | full                                     | none               |
| 1024 by 768  | 968 by 57  | 576 by 36         | 5          | full                                     | none               |
| 1023 by 768  | 967 by 57  | 576 by 36         | 6 (+ menu) | full                                     | none               |
| 768 by 1024  | 712 by 57  | 366 by 36         | 6          | full                                     | none               |
| 767 by 1024  | 767 by 97  | 735 by 36 (row 2) | 6          | full                                     | none               |
| 375 by 812   | 375 by 97  | 343 by 36 (row 2) | 6          | full                                     | none               |
| 320 by 568   | 320 by 97  | 288 by 36 (row 2) | 6          | **truncated** ("Krify ...", 64 px of 74) | none               |

Also observed: hovering a disabled control changes nothing (transparent background, `not-allowed` cursor, 60 percent opacity); the disabled search takes no focus and shows the muted `surface-disabled` fill with the muted placeholder; at a 200 percent root font size on desktop the header was 113 px high with the search narrowed to 186 px and no overlap or overflow (this is not browser zoom).

**Findings to be aware of:**

- **Below 768 px the header is two rows (97 px)** because the search moves to its own row, so the content area loses 40 px of height. Hiding the disabled search below 768 px would save that height; it was kept for consistency with the layout already verified, and is a provisional decision.
- **At 320 px the brand truncates** to an ellipsis because the menu button and four controls leave 64 px for the 74 px name. Reducing the header gaps at that width would fit it; this was reported, not changed.

### 19.4 Verification and limits

Automated: 9 new header tests (default unchanged; all five controls unavailable, named and disabled; no search landmark; no invented data; skipped by the keyboard; a control with a callback stays functional and is not duplicated; a generic account control when a user lacks a callback; the functional account button replaces the unavailable one; the unread name and dot only when functional), and the `MainLayout` header test now asserts the unavailable controls instead of "only the menu button". Not verified: real browser zoom, pressed states, screen readers, forced-colors mode, touch devices, pixel-level equality with Figma (no live Figma read was made), or visual regression. This is not a full WCAG assessment.

### 19.5 Bundle comparison

| Asset | Before E.1                 | After E.1                  | Change                  |
| ----- | -------------------------- | -------------------------- | ----------------------- |
| CSS   | 21,495 B (gzip 5.21 kB)    | 21,563 B (gzip 5.22 kB)    | +68 B                   |
| JS    | 369,397 B (gzip 119.40 kB) | 370,434 B (gzip 119.68 kB) | +1,037 B (+0.3 percent) |
| Font  | 48,256 B                   | 48,256 B                   | none                    |

The growth is the unavailable-control branches and the added Lucide icon (`CircleUserRound`). No dependency was added.

### 19.6 Deferred

Everything these controls would do remains deferred: global search, notifications, invites, help, the account menu and sign-out, user identity and avatars. They become functional only when their callbacks (and, for the account, a real user) are supplied by the features that own them; passing them requires no change to `AppHeader`.

## 20. Implemented in Phase 1.1: Login page (`modules/auth`)

The first business-facing screen: a public `/login` route outside the application shell. **No authentication is implemented**; the page is the UI and an honest unavailable state for sign-in. This section describes the **corrected** implementation (the first version was rejected for deviating from Figma).

### 20.1 Figma frame and how it was read

- **Frame:** "Login", node `116:3` (1920 by 1200), in the PMS-Tool file.
- **Access:** the Figma MCP was **still rate-limited**, and was not retried. The values below were read through an **authorized browser route**: the user's own signed-in Figma session in Chrome, using Figma's context menu (**Copy as SVG** for assets, **Copy as code, CSS (all layers)** for exact layer styles) and reading the clipboard from that page. Nothing was changed in the Figma file (the session has view access; an export setting added in the Export panel is local to the session and was not saved), and no access restriction was bypassed. A file download did not complete (Chrome asks where to save), so assets were captured as text and verified with a checksum computed in the browser and again on the saved files (all exact).
- **Exact values used:** every position, size, font size, line height, letter spacing, radius, border, shadow and color in `login.css` is a value read from the frame's layers, in design pixels (a Figma value can be fractional, for example 63.28 px). The frame is authored at an inferred 1.17 scale of a 1638 px design, so values look unusual (for example 28.12 px); they are used as exported.
- **Exact frame specifications:** headline Inter 800, 63.28 px, line height 63, letter spacing −1.58, `#0F172A`, in a 675 px box at (222.2, 56.2) with 37 px top padding; description Inter 400, 22.26 px, line height 36, `#475569`, 17.51 px below; card 514 by 620 at (1233, 290), `#FFFFFF`, radius 23; brand name Inter 800, 28.12 px, letter spacing −0.7; tagline Inter 700, 11.13 px, letter spacing 2.22, uppercase, `#64748B`; "Welcome back!" Inter 800, 44.53 px, line height 56, letter spacing −1.11; subtitle Inter 400, 21.09 px, line height 33, `#64748B`; Google button 430 by 64.16, padding 16.4 by 28.12, border 1.17 `rgba(226,232,240,.9)`, radius 14.06, text Inter 600, 18.75 px, `#1E293B`; hint Inter 400, 15.23 px; divider 1.17 `#E2E8F0` with 42.18 px above and below; help text Inter 400, 16.4 px; link Inter 500, 16.4 px, `#0052FF`; feature tiles 51.56 px, `#EFF6FF`, radius 14.06, titles Inter 700, 18.75 px, descriptions Inter 500, 14.06 px, `#64748B`; the page background is two radial gradients over `#F8FAFC` plus a soft curve (1500 by 1200, opacity 0.4).

### 20.2 Assets

| Asset                                    | Source                                                                                                                                 | Status                                                                               |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Krify logo mark (K)                      | `116:210`, Copy as SVG                                                                                                                 | **Exact original SVG** (`assets/krify-logo-mark.svg`)                                |
| Google logo                              | `116:232`, Copy as SVG                                                                                                                 | **Exact original SVG** (`assets/google-logo.svg`)                                    |
| Plan, Collaborate, Deliver icons         | `116:176`, `116:188`, `116:198`, Copy as SVG                                                                                           | **Exact original SVGs** (`assets/feature-*.svg`)                                     |
| Background curve                         | `116:7`, Copy as SVG                                                                                                                   | **Exact original SVG** (`assets/login-background-curve.svg`)                         |
| Background gradients                     | `116:5`, `116:6`, CSS                                                                                                                  | Exact CSS radial gradients                                                           |
| External-link icon beside the admin link | `116:251`                                                                                                                              | Not exported; Lucide `ExternalLink` stands in (only shown when a destination exists) |
| **Product dashboard illustration**       | `116:17`, supplied by the design owner as a 2x raster (1854 by 1356 WebP, the 927 by 678 design-pixel export including shadow margins) | **Supplied** (`assets/dashboard-illustration.webp`); a raster, not an SVG            |

The brand wordmark and tagline are real text (Inter), as in the frame.

### 20.3 The dashboard illustration

The illustration was supplied as `assets/dashboard-illustration.webp` (458,912 B, 1854 by 1356, which is the 927 by 678 design-pixel export at 2x). It is a raster, so it is sharp at 1920 by 1200 (displayed 927 by 678) and slightly soft on very high-density screens. Replacing it with an SVG export of node `116:17` needs no code change (`assets/index.js` accepts `dashboard-illustration.svg` or `.webp`).

**Placement (measured, no longer assumed):** the export is larger than the layer box (808.59 by 663.4 at 155.4, 311.7) because it includes shadow margins, and they are not symmetric. The origin was first derived from the Figma checklist card (left -28.12, bottom -27.69 of the 519.4 high mockup that starts 68.7 into the layer), then registered by shifting a render against a Figma capture at 0.78 scale. The slot is at (92.3, 312) with width 927; the residual offset is about 0.5 design pixels, the noise of that comparison.

### 20.4 Structure, interface and ownership

```
src/modules/auth/
├── index.js                      # public interface: exports LoginPage only
├── login.css                     # the module's exact Figma geometry, type and color
├── assets/                       # exported Figma SVGs and index.js (asset URLs)
├── pages/LoginPage.jsx           # composes the two columns and the responsive order
└── components/
    ├── BrandIntro.jsx            # h1 and description
    ├── FeatureHighlights.jsx     # the three highlights (static product copy, original icons)
    ├── LoginCard.jsx             # the sign-in card
    ├── GoogleSignInButton.jsx    # the button
    └── DashboardIllustration.jsx # the decorative illustration slot
```

The route is declared in the application layer (`AppRoutes.jsx`, `ROUTE_PATHS.LOGIN = '/login'`) and imports `LoginPage` through `@/modules/auth`. The module imports only `shared` (the `Spinner`) and `lucide-react`; nothing in `shared` or `modules` imports `app` (checked by the lint rule). There is **no `AuthLayout`**: only one authentication screen exists; add one when a second screen shares this structure.

| Component                         | Props                                                      | Responsibility                                                                      |
| --------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `LoginPage`                       | `onGoogleCredential?`, `isSigningIn?`, `adminContactHref?` | the `main` landmark, the two-column grid and the mobile order; passes props through |
| `LoginCard`                       | the same three                                             | the card content; shows what is unavailable                                         |
| `GoogleSignInButton`              | `onSignIn?`, `isLoading?`                                  | the button; only reports the click                                                  |
| `DashboardIllustration`           | `src?`                                                     | renders the decorative image, or nothing                                            |
| `BrandIntro`, `FeatureHighlights` | none                                                       | presentation of fixed product copy                                                  |

`/login` passes **no props**, so the page shows its unavailable state. A future auth feature supplies the three props from the module; the components need no change. State is local or absent: no Redux, query, API call or storage.

**Why not the shared `Button`:** the Google button's design (64 px high, 18.75 px semibold text, 14 px radius, soft shadow) conflicts with the shared button's size and radius classes, and conflicting Tailwind utilities do not resolve by order. A new variant would affect a shared component for one screen, so the button is module-local. It reuses the shared `Spinner` and the same busy semantics (`aria-busy`, `aria-disabled`, clicks ignored while loading).

### 20.5 Layout, scale and responsive behavior

The layout mirrors the Figma auto layout (read from the frame's CSS: `MainSplitLayout`, the two `Section` layers, the margin wrappers) and **does not position boxes absolutely**:

- **1024 px and wider:** a CSS grid of two columns, 1082 : 816 (Figma's split; the two total 1898 of the 1920 frame and start at the left edge). The left column is a centered flex column with Figma's padding (56.25, 56.25, 75, 93.75): the title block (675 wide, 37 above), the illustration area (takes the free height, centers the picture, Figma's own minimum is 517.97; 600 is used here so the picture's visible content never overlaps the text), and the highlights (37.5 above, a hairline, then three equal items 28.12 apart). The right column centers the card (514 wide, minimum 620 high, padding 75 and 83.75). The background curve is the only absolutely positioned element (a decorative image).
- **Scale `--u` (one design pixel):** `min(width / 1920, max(height / 1200, 0.5px))`, so it is exactly 1px at 1920 by 1200 and shrinks with the window. Nothing has a pinned height: minimum font sizes (the tagline never below 9px, small text 12 to 14px) push content instead of overlapping it, and extra window height goes to the illustration area as in Figma. Highlight text boxes are a ceiling (40 percent over Figma's box, never below 0.9px per design pixel) so words do not break into extra lines.
- **Below 1024 px:** there is no Figma variant (provisional engineering decision). A fluid single column in the order intro, card, illustration, highlights, with `--u` at `0.04375rem` so card proportions follow the text-size setting.
- The width is measured with container units (`100cqw`) so a scrollbar never widens the layout.
- The illustration's negative margins give its slot the Figma layer's width and (almost) height. Its origin is (-63.1, 0.3) from the layer corner, derived from the Figma checklist card and checked on a 1:1 capture of the frame.

### 20.6 Browser verification (production build, own port)

**1:1 comparison at 1920 by 1200 (100 percent zoom, no browser chrome).** The Figma frame was captured at 100 percent in the browser in 11 overlapping tiles (Copy as PNG cannot be read from the page and downloads are blocked) and stitched into a 1920 by 1200 image; each tile was registered to its neighbors (residual about 0.1 grey levels on the right column, exact frame edges on the left). It was compared with the page at 1920 by 1200 by side-by-side, 50 percent blend, red/cyan overlay, difference map and measured element boxes (section 20.13). Mean absolute difference over the frame is 2.47 grey levels; 1.4 percent of pixels differ by more than 32, almost all on text edges (font build) and in the card's added unavailable line.

| Viewport (width by height)          | Vertical scroll | Horizontal overflow | Overlaps or clipped text | Layout                                                                           |
| ----------------------------------- | --------------- | ------------------- | ------------------------ | -------------------------------------------------------------------------------- |
| 1920 by 1200 and 1920 by 1080       | none            | none                | none                     | two columns, scale 1 and 0.9                                                     |
| 1600 by 900, 1440 by 900            | none            | none                | none                     | two columns                                                                      |
| 1366 by 768, 1280 by 720            | none            | none                | none                     | two columns, scale 0.64 and 0.6                                                  |
| 1260 by 800, 1260 by 620            | none            | none                | none                     | two columns (1260 is the width of a 1920 laptop at 150 percent with a scrollbar) |
| 1024 by 768                         | none            | none                | none                     | two columns, scale 0.53                                                          |
| 768 by 1024, 375 by 812, 320 by 568 | natural         | none                | none                     | single column                                                                    |

Desktop line breaks equal Figma's from 1260 to 1920 px (headline 2 lines, description 2, tagline 3, highlights 2, 1 and 2). At 1024 px "Work better as a team" wraps to two lines.

### 20.7 Remaining differences from the Figma frame

1. **Inter build** (section 20.12): widths differ by -1.5 to +1.9 percent; a known visual limitation.
2. **Authentication-related, intentional:** the line "Google sign-in is not available yet." sits in the 42-pixel gap above the divider, out of flow, so the card geometry is unchanged; the Google button keeps Figma's appearance but is natively disabled (not focusable, cursor not-allowed) and named "Continue with Google, not available yet"; "Contact your administrator" is muted plain text (Figma: `#0052FF` with an external-link icon) until a verified destination exists, then it becomes the blue link.
3. The external-link icon is Lucide's `ExternalLink`, not the Figma vector.
4. The hairline above the highlights **is part of the design** (`border-top: 1.17188px solid rgba(226, 232, 240, 0.6)` on the layer "Bottom Feature Highlights") and is kept.
5. Below 1024 px the layout is provisional; desktop text sizes follow the window, not the text-size setting.

### 20.8 Google sign-in and the administrator link (pending)

- **Google sign-in:** the frontend SDK integration exists (Phase 1.2, [Google Sign-In](google-sign-in.md)) but the Login page **does not enable it**: without `onGoogleCredential` the button is **disabled**, named "Continue with Google, not available yet", and no SDK is loaded. No backend call, session or token storage exists. When enabled, Google's own button replaces the Figma-styled control and differs visually (height 40 px, width at most 400 px, Google's typography); `isSigningIn` shows a disabled busy control instead.
- **Administrator contact:** the destination is a **pending requirement** (for example a mailto or help page).
- **Pending API integration:** the backend authentication contract, the OAuth flow and where its handler lives (a module-owned hook), the post-login redirect, and route guards. No guard or redirect was added: `/` still renders the shell for everyone.

### 20.9 Accessibility

One `main`; `h1` (the product headline) then an `h2` ("Welcome back!") naming the sign-in region; images are decorative (`alt=""`) and the illustration slot is hidden from assistive technology; the highlights are a list; the unavailable button states its state in its name and in visible text. The enabled button (tested) has a 2 px focus ring. Muted text (`#64748B` on white, 4.76:1) meets contrast; the blue "Delivery." (5.5:1 on the page background) meets large-text contrast; disabled controls are exempt. **Not verified:** real browser zoom, screen readers, forced-colors mode, touch devices, the pressed state, a pixel-level overlay, and visual regression. This is not a full WCAG assessment.

### 20.10 Bundle comparison

| Asset | Before Phase 1.1           | After                      | Change                   |
| ----- | -------------------------- | -------------------------- | ------------------------ |
| CSS   | 21,563 B (gzip 5.22 kB)    | 29,146 B (gzip 6.78 kB)    | +7,583 B (+35.2 percent) |
| JS    | 370,434 B (gzip 119.68 kB) | 381,933 B (gzip 123.19 kB) | +11,499 B (+3.1 percent) |
| Font  | 48,256 B                   | 48,256 B                   | none                     |

The growth is the login page, its stylesheet and its small SVG assets (Vite inlines them in the JavaScript); no dependency was added. The login page is part of the main bundle (no route splitting).

### 20.11 Final visual review

Figma frame `116:3` was captured in the browser (frame fit, and the illustration at 0.78 scale) and compared with renders of the production build: side by side, 50 percent blend, and a red/cyan overlay. Mean absolute difference of the whole frame is about 2.8 grey levels at 0.41 scale, from text anti-aliasing and the unavailable-state differences below. Findings fixed in this review: (1) the illustration offset, measured instead of assumed (it was about 2 design pixels too high); (2) at 1024 px the scaled canvas overlapped lines (minimum font sizes against pinned line heights), (this was later replaced by the flow layout of section 20.5, which has no pinned heights and applies from 1024 px); (3) at 1366 px "Set goals & milestones" broke into three lines, so highlight text boxes are a ceiling (a quarter wider) instead of a fixed width, and every minimum font size now has a matching minimum line height. Not verified: pixel-level equality (the Figma capture is a 0.41 and 0.78 scale screenshot).

### 20.12 Text and typography review

Every text layer of Figma `116:3` (35, including those inside the illustration) was read with "Copy as code, CSS (all layers)" and compared with the computed styles of the rendered page at 1920 by 1200. **Wording, capitalization, punctuation, font size, weight, line height, letter spacing, color, alignment and the desktop line breaks match** for all 18 text layers outside the illustration. One source difference was corrected: the tagline is now `PROJECT MANAGEMENT SYSTEM` as in the layer (it was uppercase only through CSS).

**Known visual limitation: Inter font build.** Figma names the family `Inter`; the page uses the centralized `Inter Variable` (@fontsource-variable/inter 5.3.1, weight axis), and no separate font is used for this page. Measured text widths differ from Figma by between -1.5 and +1.9 percent, with **mixed signs** (impl / Figma: "Delivery." 1.019, "Drive" 1.010, "Having trouble signing in?" 1.015, "Welcome back!" 1.002, "Continue with Google" 0.985, "Work better as a team" 0.987). Every CSS value (size, weight, line height, letter spacing, color, box width) is identical to Figma's, so a wrong specification would move all widths the same way; mixed signs per word are what two Inter builds with different glyph advances and kerning produce. No letter spacing, scaling or size adjustment is used to hide it. Effect: a few pixels of width, no change of line breaks (desktop: headline 2 lines, description 2, tagline 3, highlights 2, 1 and 2 lines at 1260 to 1920 px), no clipping or overflow at 1920, 1600, 1440, 1366, 1280, 1024, 768, 375 and 320 px. An optical-size build was tried and rejected (headline far narrower than Figma). Matching exactly needs Figma's Inter build as a deliberate project-wide font decision.

**Intentional, authentication-related differences (not Figma mismatches):** the "Google sign-in is not available yet." line, the dimmed disabled button (60 percent opacity) with its accessible name, and "Contact your administrator" as plain muted text (Figma: `#0052FF` with an icon) until a destination exists.

### 20.13 Layout fidelity review (measured)

Rendered boxes against the 1:1 Figma capture at 1920 by 1200, in pixels (x, y, width, height; ink bounds): headline 0, 0, +2, 0; description 0, 0, -5, 0; logo mark -1, 0, 0, 0; "Krify PMS" -2, 0, +4, 0; tagline -2, -1, -1, -1; "Welcome back!" 0, +1, 0, 0; button label +2, 0, -2, -1; hint -1, 0, +2, 0; help text -1, -1, +4, -1; highlight tiles and texts 0 to +1 vertically and horizontally. Layout boxes: title (222.3, 93.3, 675 by 127) against Figma (222.2, 93.2, 675 by 127); card (1233, 290, 514 by 620); button (1275, 598.9, 430 by 64.2); highlights (93.8, 1012.8, 932 by 112.2) against (93.75, 1012.6, 932 by 112.39); illustration (92.3, 311.8, 927 by 678). The width differences are the font build, not geometry. The earlier report of left content "shifted toward the centre" was caused by the single-column layout used below 1280 px (a 1920 laptop at 150 percent zoom is about 1260 px wide); two columns now apply from 1024 px.

## 21. Implemented in Phase 2.1: Dialog, Badge, Avatar and the development preview

Three generic shared primitives and a development-only preview page. Page 3 of the Figma file (the workspace and list design) is the **provisional** working direction; the designer and team lead have not confirmed it, Page 1 has not been declared obsolete, and nothing here combines the two. Switch, Tabs, Table, AvatarGroup and every feature screen are deferred.

### 21.1 Components (`src/shared/ui/`)

| Component | Responsibility                                                      | Props                                                                                                                                                |
| --------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Dialog`  | Modal dialog on the native `<dialog>` and `showModal()`             | `open`, `onClose`, `title`, `description`, `children`, `footer`, `showCloseButton` (default true), `closeLabel` (default "Close"), `initialFocusRef` |
| `Badge`   | Short inline label (status, count, tag); no business mapping inside | `children`, `variant` (`neutral` default, `brand`, `success`, `warning`, `danger`), `className`, other span props                                    |
| `Avatar`  | Round image with initials fallback; no user model                   | `src`, `name`, `initials`, `size` (`sm` 20 px, `md` 32 px default), `decorative`, `className`                                                        |

**Dialog behavior.** Controlled: it never closes itself; Escape, the close button and a native close (for example `<form method="dialog">`) call `onClose`, and the parent sets `open`. The browser provides the modal behavior: the page behind is inert, focus is contained, Escape requests a close, and focus returns to the opening element. Content renders only while open, so reopening starts fresh. Initial focus defaults to the first focusable element (the close button); pass `initialFocusRef` for a form field. There is no close on backdrop click (a stray click must not discard a form). Width is at most 36 rem (the two small Figma dialogs are about 530 and 585 px) and never wider than the viewport minus 1 rem; height is capped to the viewport and the content scrolls inside while the title and footer stay. The accessible name is the title (`aria-labelledby`); the description is linked with `aria-describedby`. Business forms and submit logic stay in the content the caller passes. StrictMode is safe (guarded open and close; a late asynchronous `close` event is ignored if the dialog was reopened). **Known limit:** the document behind a modal dialog can still scroll by scroll chaining; the component does not lock it.

**Badge.** Meaning is carried by the text, not color alone. Long text wraps (`break-words`, `max-w-full`). Statuses, priorities and their colors are mapped by the caller (for example `statusVariants[status]`). An unknown variant falls back to `neutral`.

**Avatar.** The image is decorative inside a `role="img"` container labelled by `name`; with `decorative` the avatar is hidden from assistive technology (use it when the name is shown beside it). If `src` is missing or the image fails, the initials are shown; a failure is remembered per `src`, so a new `src` is tried again. Without `name` and `initials` it is an empty circle. `AvatarGroup` (overlapping avatars and a "+3" count appear in the Figma project header) is a future extension with no confirmed screen in this phase.

### 21.2 Figma references and measurements

| Reference                                    | Node                          | What was used                                                                                      |
| -------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| Create Project dialog                        | `146:3914`, dialog `146:3875` | Dialog structure: title, close, fields, footer action                                              |
| Add Dependencies dialog                      | within `202:3160`             | Dialog 695 px wide, radius 16, 1 px border, padding 28; `Dialog` uses `rounded-2xl`, `px-7`        |
| Home: avatars (header profile, table owners) | `132:624`                     | Two sizes, 32 px and 20 px (read from layer metadata)                                              |
| Home: status pills                           | `132:624`                     | Pill, 1 px border, 8 px by 2 px padding, 11 px semibold (authored at 1.19 times: 13.08 px in file) |

The Figma MCP was rate-limited, so these were read through the browser route (layer metadata and CSS), as in earlier phases.

### 21.3 Provisional engineering decisions (not designer-confirmed)

- **Badge colors use the existing semantic tokens**, not Figma's pill colors. Figma uses `#059669` text on `#ECFDF5` with a `#A7F3D0` border (success), `#D97706` on `#FFFBEB` (warning) and `#DC2626` on `#FEF2F2` (danger). The tokens (`success`, `warning`, `danger` and their subtle fills) are the approved provisional values, pass WCAG AA, and Figma's success and warning text would not at 12 px. No token was changed or added; reconciling them is a designer question.
- **Badge text is `text-xs` (12 px)** with the 22 px pill height; Figma shows 11 px. The base text size is itself unconfirmed (Page 3 is authored at 1.19 times, Page 1 mostly at 12 px).
- **Variants limited to the confirmed ones**: neutral, brand (the "In Progress" status), success, warning, danger. The purple tag color in Figma has no token and is not included.
- **Avatar fallback colors** are the brand tint tokens. Figma shows varied pastel colors per person, which is not a confirmed color set. The 20 px initials use `text-[10px]` (Figma about 9 to 10 px), the only arbitrary value, because 12 px initials do not fit a 20 px circle.
- **Dialog**: a single width (36 rem), because only two small dialogs are confirmed; a wider variant for the task detail modal waits for that screen.

### 21.4 Development preview

`/__preview` renders the existing shared components and the new primitives with their relevant states (variants, sizes, image failure, long text; dialogs that are basic, form with initial focus, long content and without a close button). It is available **only under `vite` (development)**: `AppRoutes.jsx` loads `src/dev/preview/PreviewPage.jsx` lazily behind `import.meta.env.DEV`, which the build replaces with `false`, so the route, the page and its fixtures are removed from production output. It has no authentication, no bypass, no API, no shared state and no link from the app. `src/dev` is excluded from Tailwind's class scan so its classes do not enter the production CSS. ESLint forbids `shared` and `modules` from importing `src/dev`, and `src/dev` from importing `app` or `modules`.

### 21.5 Verification

- **Production exclusion:** `src/test/devPreviewExclusion.test.js` runs a real `vite build` (with `NODE_ENV=production`) and checks that the output has no preview text, route path or fixture, only one JavaScript file, and no CSS used only by the preview. A development-mode build of the same code contains the preview in a separate chunk, so the test can fail.
- **Real browser (Chromium, development server):** the dialog is a real modal (`:modal`); the initial focus is the close button, or the named field with `initialFocusRef`; Tab and Shift+Tab stay inside the dialog (Close, Cancel, Confirm, back to Close); Escape closes it and returns focus to the opening button; Enter reopens it; a repeated Escape leaves a consistent state. At 1366 by 768 the dialog is 576 px wide and centered; at 768 by 1024 it is centered; at 375 by 600 it is 343 by 568 with a four-line title, scrolling content and a visible footer; at 320 by 480 it is 288 by 448 with scrolling content and a visible footer; no horizontal page overflow at any size.
- **Not verified:** screen readers, forced-colors mode, touch devices, Safari and Firefox (the native `<dialog>` is supported by current versions of all major browsers; the focus restoration and Escape behavior were verified only in Chromium).
