# CMS app features (React + Vite + Tailwind + shadcn/ui)

> Read `00-shared-foundations.md` first. Whole app is **[T2]** unless marked; items marked **[T2-core]** are the minimum CMS we keep if time is short.
> Purpose: change page layouts, content, navigation and translations of the **mobile and web apps** without a release (server-driven UI).
> Design frames needed: desktop (1440) primarily; laptop (1280). Light theme first; dark optional. CMS UI itself is English-only, but it edits English and Arabic content and previews both LTR and RTL. Hosted on Vercel.

## 1. Access and shell

- **Sign in with Google** [T2-core]; only allowlisted admin emails get in. Others see "You don't have access" with sign out.
- Shell: left sidebar (Pages, Translations, Navigation/Routes reference, Activity, Settings), top bar with environment badge ("Preview"/"Production"), user menu.
- Unsaved-changes guard when leaving a page with edits.

## 2. Pages list [T2-core]

- Table: page name, slug, status (Draft changes / Published), published version, last edited by/at, used in apps (Home, Detail, custom).
- Actions: open editor, create page (name + slug, slug validated as URL-safe and unique), duplicate, archive [T2].
- System pages that always exist: `home`, `stock-detail` (controls section order of the detail screen).
- Empty state for custom pages: "Create a page to link to it from any widget".

## 3. Page editor [T2-core]

Three-column layout on desktop:

| Left: Section outline | Centre: Live preview | Right: Inspector |
|---|---|---|
| Ordered list of sections with widget icon, name, visibility badges; drag to reorder [T2]; up/down buttons [T2-core]; add section; delete; duplicate | Real `@sarwa/ui` web widgets rendered with live (simulated) data. Toolbar: device frame (Phone / Tablet / Desktop), language (EN / AR, flips to RTL), theme (Light / Dark), signed-in toggle | Form for the selected section, generated from the widget's schema |

### 3.1 Add section
- Dialog listing registered widgets with thumbnail, name, short description, supported size classes and minimum app version. Search by name.

### 3.2 Inspector (per section)
- **Content** tab: fields generated from the widget's schema (text, rich text, image URL, number, select, toggle). Localised fields show **English | العربية** side by side with RTL input for Arabic; missing Arabic flagged.
- **Data** tab: pick a **data source** from the registered list (`topMovers`, `featuredStocks`, `watchlist`, `marketSummary`, `stockQuote`, `stockHistory`) and its params (limit, symbols picker, direction gainers/losers). Shows a sample of the data the app will get.
- **Actions** tab: for each event the widget exposes (`onPress`, `onPricePress`, `onCtaPress`, `onItemPress`) choose an action: Navigate to route (dropdown from route registry + param fields, can bind to `$item.symbol`), Open CMS page (page picker), Open URL (allowlisted domains only), Toggle watchlist, Track event (event name). "Test action" shows what would happen.
- **Layout** tab [T2]: per size class (compact / medium / expanded): variant (e.g. carousel vs grid), columns, width (full/half/third), visible or hidden.
- **Visibility** tab: show to all / guests only / signed-in only; locale filter; PostHog feature flag key; schedule (start/end date) [T3].
- Validation inline; invalid sections marked red in the outline.

### 3.3 Draft, publish, rollback
- Autosave drafts; "Draft saved" indicator.
- **Publish** opens a dialog: summary of changes (sections added/removed/edited), validation results (broken routes, missing Arabic, unknown data sources), required note. Blocked if errors.
- After publish: toast "Version 7 published · apps updated live".
- **Version history** panel [T2]: list of versions with author, time, note; preview any version; **Roll back** (creates a new version from an old one).

## 4. Translations (UI strings) [T2-core]

- Table: key (e.g. `markets.search.placeholder`), English, Arabic, status (OK, Missing, Changed since publish), last edited.
- Filters: missing Arabic, changed, namespace (common, markets, detail, watchlist, settings, auth).
- Inline edit with RTL input for Arabic; interpolation check (`{{price}}` must exist in both languages) and length warning.
- Preview: pick a screen and see the string in context [T2].
- Publish creates a translation release; apps update live. History and rollback like pages [T2].

## 5. Navigation / routes reference [T2]

- Read-only list of the shared route registry (`home`, `markets`, `markets/:symbol`, `watchlist`, `settings`, `page/:slug`, `alerts`) with params, description and min app version, plus CMS pages available as `page/:slug`.
- "Where used" for each route and page (which sections link there).

## 6. Activity log [T2]

- Chronological list: who published what, when, with notes; filter by page, user, type.

## 7. Settings [T2]

- Admin allowlist (read-only, from env, shown for transparency).
- Allowed external URL domains for Open URL actions.
- Links to PostHog (feature flags) and to the web/mobile preview builds.

## 8. States to design

- Loading editor (skeleton three columns), preview error for one widget (red dashed box with message, rest renders), unknown widget in an old version (dashed placeholder "Not supported by app ≥ 1.0"), publish blocked, publish success, conflict (someone else published while you edited: "Reload latest" / "Overwrite").

## 9. Non-functional

- Desktop-first at the 1440 and 1280 design widths. At compact widths, navigation becomes a drawer, the Pages list presents labeled cards, and editor panels stack vertically. The CMS remains accessible down to 320 px.
- Keyboard: ⌘S save draft, ⌘Enter publish dialog, ↑/↓ move between sections.
- All writes go through the API with validation; the CMS never calls data sources directly beyond preview endpoints.
