# NOX — engineering change log

## 2026-12-27 — Nightfall UI polish (review candidate)

Base: public GitHub main commit `a16895ea3d4eca6ef00b34b1c9aa1444729f997f`. This is a presentation-only branch, not the separate Cloudflare migration. Do not merge or deploy until the owner approves and the browser QA checklist passes.

### Implementation

- `Deployments/assets/workspace.css`: cohesive dark graphite and warm light surfaces, retained user accent and semantic colors, editorial hero typography, restrained depth on landing bento grid/pricing, task shell, active navigation, side rails, calendar, inputs, analytics, habits, focus, notes, finance, rooms, reminders, arcs, login and settings/dialog treatments. Responsive overrides preserve existing pane breakpoints and artwork. Existing interactions and translations retained.
- Accessibility: more readable primary/secondary/caption tokens, visible focus outlines for keyboard controls, consistent control shapes and touch affordances, reduced-motion treatment. The standard text palette is tested against the four primary surfaces in both themes. This is not a complete WCAG audit.
- Performance: no new dependency, network font, image, animation script or JS runtime. Flat surfaces replace many expensive per-card backdrop filters; original artwork and motion subsystem kept. No measured performance claims.
- `Deployments/assets/legal.css`: consistent legal reading palette, hierarchy and navigation while preserving all legal copy and print styles.
- `Deployments/404.html`: matching palette and readable second headline line; original markup and behavior retained.
- `Deployments/sw.js`: public-shell cache version bumped for stylesheet refresh; fetch policies and notification logic unchanged.
- Design cues: Linear/Vercel (precise quiet workspace), Raycast (interaction feedback), Apple/ERA Residence (spacing and restrained surfaces), Framer/Bruno Simon (motion discipline and interaction), Shopify/Obys/Pentagram (editorial typography and grid hierarchy), Antigravity/Oryzo/Igloo (subtle atmosphere), Affinity/Santioni (controlled color and elegant detail). Original NOX moon, landscape artwork, functionality and visual identity preserved; no copied vendor interfaces or assets.

### Verification

Run from repository root:
```sh
node --test tests/*.test.cjs
find Deployments -name '*.js' ! -path '*/planner-vendor/*' -exec node --check {} \;
```

- 18/18 Node tests passed: 11 existing pure planner/Arc behavior checks; 7 presentation contracts (two palette contrast checks, dynamic accent preservation, offline stylesheet, legal stylesheet linkage, focus/reduced motion and no new fetches).
- All first-party external JS and executable inline HTML scripts passed Node syntax checks.
- Both revised stylesheets passed delimiter-balance checks.
- Worst contrast in the tested text/surface pairs: 6.31:1 dark, 4.95:1 light.
- No product logic, auth, database, storage, billing, user records, security headers or runtime integrations were changed. No live database request, deployment or production test performed.
- Browser QA attempted but unavailable: installed Chromium launcher points to a missing executable; separate cloud browser could not access the isolated localhost server. Therefore actual rendered desktop/mobile, interactive accessibility, visual regressions, offline refresh and authenticated flows are **not verified**. The public repository snapshot is older than the separately discussed migration; the Windows D: source folder was not accessible.

### Required before merge

Use a local checkout or explicitly isolated preview environment (never production data) and verify:

1. Landing: 320/390/768/1440 px, EN/UZ/RU, both themes; hero/feature/FAQ/pricing controls and no horizontal clipping.
2. Sign-in/sign-up/reset: all forms, keyboard focus, mobile input behavior; isolated Auth only.
3. Daily, weekly, habits, focus, analytics, notes, finance, rooms, reminders, arcs, settings/admin: empty/populated/long-text fixtures, narrow panes and expanded/collapsed rails; verify navigation and all existing CRUD interactions in staging.
4. Custom accents, reduced motion, touch/keyboard, dialogs and focus traps; check all rendered text/background combinations and contrast with real data.
5. Legal pages, 404, PWA refresh/offline and mobile performance; compare screenshots and performance scores with the base commit.

Do not add production secrets, change backend configuration, or merge the draft without approval.

## 2026-12-28 — Obsidian refinement of Nightfall (user feedback)

The owner reviewed Nightfall and rejected the decorative gradients as AI-template-like. Reworked the same draft branch, not main.

- Obsidian prioritizes neutral near-black/white surfaces, high legibility, flat fine borders, smaller corner radii and solid hover states; user-selected accent and semantic status/chart colors retain their purpose. No new decorative gradient in the new UI or legal polish.
- Removed Nightfall's hero/feature/header gradient fills and overrode inherited landing, AI demonstration, pricing, workspace, subscription and card glow/gradient effects. Existing functional color picker, authored custom note covers, SVG/art masks and task/progress/chart semantics stay intact. Original moon, Daily/Arc landscape and workspace iconography remain; decorative artwork is neutral or desaturated.
- Reduced ornamental motion (ambient moon/stars, AI button breathing and sheen); preserve working interaction, transitions and reduced-motion support. No new JS or dependencies; application HTML, auth, data, billing, storage and security behavior left alone. Updated legal/404 appearance and public-shell cache name to `nox-v11-obsidian`.
- 19/19 Node tests passed, including new monochrome/no-decorative-gradient contract. Tested text/surface minimum contrast 6.15:1 dark, 5.80:1 light. Revised CSS delimiter balance and SW JS syntax checks passed. The main HTML is byte-identical to original.
- Browser executable is still unavailable in this environment, so actual rendered mobile/desktop and end-to-end authenticated interaction QA remains pending. No claim of comprehensive WCAG or performance measurement. The earlier browser checklist still applies. Do not merge/deploy until checked and approved.
