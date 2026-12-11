# Basa Vara Project Audit

**Audit date:** 2026-10-01  
**Scope:** Workspace root and all five `basa-vara-agent-*` directories. No existing source/configuration file was edited; the only intentional project file created is this report. Vite logged dependency re-optimization during browser inspection, so its ignored `node_modules/.vite` cache may have been refreshed. Build outputs were written to the system temp directory.  
**Evidence standard:** Findings below are grounded in current source, repository docs, build output, or the local browser run. Backend behavior that cannot exist or be reached in this workspace is marked **Needs runtime verification**.

## A. Executive Summary

The root application is a substantial Vue 3/Vite front-end prototype with public, tenant, landlord, and admin pages. Its routes render, its current mock workflows cover discovery, saved listings, messaging, wallet presentation, listing editing, moderation, and account screens, and the production build succeeds. However, it is not a production rental marketplace yet: the configured default is mock mode, all state is stored client-side, no backend or database implementation exists in this workspace, no payment provider integration exists, and frontend route guards are not authorization controls.

The most urgent risk is landlord private phone data: `contactSecrets` and user phone numbers are stored in the same browser-local database as public listings. Other release blockers include arbitrary-password demo login, fake OTP/reset flows, unverified/pending-only payments, non-idempotent refunds, client-side chat authorization gaps, and a contact form that displays success without sending a message. Four routed screens also visibly render literal Markdown fences.

**Issue totals:** 24 findings: 2 Critical, 10 High, 9 Medium, 3 Low.  
**Route inventory:** 45 root router records, including the named catch-all; all routed pages were smoke-visited.  
**Live verified API integrations:** 0. There are 36 conditional HTTP call-site variants in frontend services, but no backend was available to verify them.  
**Existing mock-only service methods without an HTTP branch:** 31, in addition to domain workflows that have no service at all.

## B. Complete Page and Route Inventory

Routes below are from [src/router/index.js](src/router/index.js). `Mock` means the rendered page currently sources behavior/data from `src/mocks/db.js` or static local state, not that a production service was verified. All listed routed pages have a page component and rendered an H1 during browser smoke checks. Dynamic IDs represent one router record each.

| Section | Route(s) | Component(s) | Source-backed status |
|---|---|---|---|
| Public | `/` | `HomePage.vue` | Renders; property sections/search are mock-backed. |
| Public | `/properties` | `PropertySearchPage.vue` | Renders; mock filtering, sorting, and paging. |
| Public | `/property/:id` | `PropertyDetailsPage.vue` | Renders; mock detail/gallery; contact display is gated in UI only. |
| Public | `/how-it-works` | `HowItWorksPage.vue` | Renders static copy. |
| Public | `/about` | `AboutPage.vue` | Renders static copy. |
| Public | `/contact` | `ContactPage.vue` | Renders, but submit is local-only and produces Vue warnings; see BV-011. |
| Public/legal | `/terms`, `/privacy` | `TermsPage.vue`, `PrivacyPage.vue` | Render static legal copy; legal/product accuracy needs owner review. |
| Authentication | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-otp` | Corresponding files under `src/pages/public/` | Render; all service behavior is mock or conditional future HTTP. See BV-003/BV-004. |
| Tenant | `/dashboard`, `/dashboard/saved`, `/dashboard/messages`, `/dashboard/wallet`, `/dashboard/wallet/checkout`, `/dashboard/transactions`, `/dashboard/notifications`, `/dashboard/profile`, `/dashboard/settings` | Corresponding files under `src/pages/tenant/` | All render; data and writes are mock-backed by default. Messages, notifications, and checkout visibly contain literal fences; see BV-018. |
| Landlord | `/landlord`, `/landlord/properties`, `/landlord/properties/new`, `/landlord/properties/:id/edit`, `/landlord/properties/:id/analytics`, `/landlord/messages`, `/landlord/profile`, `/landlord/settings` | Corresponding files under `src/pages/landlord/` | All render; listing CRUD and most metrics are mock-backed. New/edit property visibly contains literal fences; see BV-012/BV-018. |
| Admin | `/admin`, `/admin/users`, `/admin/users/:id`, `/admin/landlords`, `/admin/tenants`, `/admin/properties`, `/admin/properties/pending`, `/admin/reports`, `/admin/payments`, `/admin/coin-transactions`, `/admin/analytics`, `/admin/notifications`, `/admin/settings`, `/admin/logs` | Corresponding files under `src/pages/admin/` | All render; most records/actions are mock-only; settings are component-local. See BV-009/BV-015/BV-019. |
| Fallback | `/:pathMatch(.*)*` | `NotFoundPage.vue` | Renders a 404 state with home/back/property links. |

**Route access:** `/dashboard`, `/landlord`, and `/admin` use `requiresAuth` plus role metadata. A tenant session was redirected away from `/admin` to the tenant dashboard in the browser. These checks are client-side only, not proof of server authorization (BV-005).

**Routed pages that are missing or disconnected:** tenant applications have no route or tenant page. `TenantApplicationsPage.vue` exists as fixed sample data but is not routed. `AddPropertyPage.vue` and legacy admin pages `UsersPage.vue`, `ReportsPage.vue`, and `PropertiesPage.vue` are not the components selected by the current router. See BV-013/BV-020.

## C. Identified Issues

### Critical

**BV-001 | Critical | Privacy / contact unlock | Property details and browser data**  
**Evidence:** [src/mocks/db.js](src/mocks/db.js#L97) seeds landlord phone values into `contactSecrets`; [src/mocks/db.js](src/mocks/db.js#L697) persists the whole database; [src/utils/storage.js](src/utils/storage.js#L3) reads it directly from `localStorage`. `getDb()` seeds/persists this object on first use. In the browser run, the mock store contained a phone-shaped value before unlock while the public detail text did not.  
**Impact:** Any visitor with browser devtools or script access can read landlord contacts without spending coins. The UI modal is not a privacy boundary.  
**Recommendation / prerequisite:** Remove private contact fields from public/client seed and property DTOs. Store contacts server-side and return them only after server-verified entitlement, with no-store caching. Requires an authoritative backend and a reviewed contact disclosure policy.

**BV-002 | Critical | Platform architecture / data integrity | Whole project**  
**Evidence:** Root [package.json](package.json) contains only Vue/Pinia/Vue Router/Vite dependencies and `dev`, `build`, `preview` scripts. The five `basa-vara-agent-*` directories also contain Vue/Vite apps with the same route table and 139 source files apiece; none contains server, migration, ORM, schema, or database-driver files. [basa-vara-agent-database/docs/DATABASE_DESIGN.md](basa-vara-agent-database/docs/DATABASE_DESIGN.md) and [basa-vara-agent-backend/docs/API_DOMAIN_CONTRACT.md](basa-vara-agent-backend/docs/API_DOMAIN_CONTRACT.md) explicitly describe proposed designs/contracts, not implementations. [src/services/apiClient.js](src/services/apiClient.js#L5) defaults to mock mode; `.env.example` sets `VITE_USE_MOCK=true` and leaves the API base URL blank.  
**Impact:** No durable or server-authoritative users, listings, moderation, wallet, contact entitlement, audit trail, or authorization can be provided by this workspace as it stands. Production behavior cannot be inferred from UI.  
**Recommendation / prerequisite:** Select and implement a backend and database, migrations, authentication/session model, authorization policy, and server-owned domain transactions before production or real user data. Existing docs are useful proposals, not deployed infrastructure.

### High

**BV-003 | High | Authentication | `authService.login`**  
**Evidence:** [src/services/authService.js](src/services/authService.js#L13) validates email/password format, finds a seeded account, and checks account status, but never compares the submitted password to a credential; seeded users contain no password hashes. A browser login with a disposable test value succeeded for a seeded account.  
**Impact:** Any person knowing a seeded account email can enter that account, including the seeded admin, in default mock mode.  
**Recommendation / prerequisite:** Disable demo auth outside isolated development. Implement server password hashing/verification, throttling, lockout/risk controls, and non-production seed credentials.

**BV-004 | High | Authentication / recovery | OTP, password reset, password change**  
**Evidence:** [src/services/authService.js](src/services/authService.js#L76) accepts any OTP string of length at least four and manufactures a reset token; [src/services/authService.js](src/services/authService.js#L83) treats any non-empty reset token as sufficient and returns success without storing a new password. [src/services/userService.js](src/services/userService.js#L18) checks only that `currentPassword` is non-empty in mock mode.  
**Impact:** OTP verification, password reset, and password change do not authenticate the user or change credentials. UI success is not a completed recovery workflow.  
**Recommendation / prerequisite:** Implement expiring, one-use server challenges, delivery, attempt/rate limits, verified reset tokens, actual password updates, and session revocation. Requires an auth backend and email/SMS provider.

**BV-005 | High | Authorization / session security | Route guards and auth store**  
**Evidence:** [src/router/guards.js](src/router/guards.js) authorizes from the Pinia `user.role`; [src/stores/authStore.js](src/stores/authStore.js#L17) persists the session/user in browser storage. The persisted role/token can be edited by the client. No server exists here to enforce role, status, ownership, or resource scope. [src/services/userService.js](src/services/userService.js#L7) also applies arbitrary `payload` fields with `Object.assign` in mock profile updates.  
**Impact:** UI guards can be bypassed and client state can be forged; role and profile state cannot safely authorize property, admin, wallet, or contact operations. Persisted bearer tokens are also exposed to same-origin script compromise.  
**Recommendation / prerequisite:** Treat guards as navigation UX only. Server derives principal/roles from a protected session, performs object-level authorization and allowlisted profile updates, and uses an appropriate secure session/token storage design. Requires backend security design and threat review.

**BV-006 | High | Payments / coin issuance | `paymentService` and checkout**  
**Evidence:** [src/services/paymentService.js](src/services/paymentService.js#L7) creates a `Pending` mock payment; `verifyPayment` only returns the stored status and does not contact a provider or credit a wallet. [src/pages/tenant/PaymentCheckoutPage.vue](src/pages/tenant/PaymentCheckoutPage.vue#L9) displays “pending” and never polls/verifies or handles success/failure/cancel. No payment webhook/provider integration exists in the workspace.  
**Impact:** A tenant cannot complete an actual coin purchase through this UI; displayed seeded coins are not evidence of settled payment. A client-controlled verify endpoint would also be unsafe without trusted provider confirmation.  
**Recommendation / prerequisite:** Integrate a selected licensed gateway server-side, verify signed callbacks/reconcile provider transactions, transition payment states idempotently, and credit coins once from the server. Requires provider/merchant configuration and finance policy.

**BV-007 | High | Finance / refunds | `adminService.refund`**  
**Evidence:** [src/services/adminService.js](src/services/adminService.js#L164) marks any found payment `Refunded` without checking its prior status, refund amount, or existing refund. It clamps the wallet at zero while adding a new refund transaction on every call.  
**Impact:** Repeated or inappropriate refunds can duplicate ledger rows, debit coin entitlements repeatedly, hide negative coin exposure, and misstate cash/coin balances.  
**Recommendation / prerequisite:** Move refunds to an authorized server workflow with provider refund confirmation, idempotency keys, refund limits, immutable compensating ledger entries, and explicit policy for coins already spent. Requires payment provider and accounting rules.

**BV-008 | High | API coverage / mock fallback | Frontend services**  
**Evidence:** There are 31 defined service methods with no `apiConfig.useMock` HTTP branch and therefore they continue mutating/reading local mock data even when `VITE_USE_MOCK=false`: property `recentlyViewed`, `duplicate`, `setStatus`, `remove`, `analytics`; wallet `getUnlockedContact`, `unlockedCount`; payment `cancelPayment`; user `blocked`, `unblock`; chat `block`, `report`; notification `markAll`; admin `user`, `setUserStatus`, `updateUser`, `deleteUser`, `properties`, `approve`, `reject`, `suspendProperty`, `reports`, `updateReport`, `payments`, `refund`, `coinTransactions`, `analytics`, `settings`, `saveSettings`, `logs`, `sendNotification`. Examples: [src/services/propertyService.js](src/services/propertyService.js#L165), [src/services/walletService.js](src/services/walletService.js#L86), [src/services/adminService.js](src/services/adminService.js#L45).  
**Impact:** Production-mode pages can silently show or modify local fixtures while adjacent operations call HTTP. Workflows are incomplete and behavior differs depending on which method is invoked.  
**Recommendation / prerequisite:** Add and contract-test HTTP branches for every supported method, or explicitly disable unsupported actions in production. The proposed API contract in the agent docs is not proof those endpoints exist. Requires backend endpoints and response schemas.

**BV-009 | High | Admin authorization / audit**  
**Evidence:** Only `adminService.overview()` and `.users()` have HTTP branches; most moderation, user, report, payment, refund, settings, and log operations mutate mock state (BV-008). Mock `log()` writes placeholder IP/device/status values. [src/pages/admin/AdminSettingsPage.vue](src/pages/admin/AdminSettingsPage.vue#L4) holds settings in a local `reactive()` object only.  
**Impact:** Admin views may look operational while changes are not persisted or authorized by a server; the mock activity trail is not a trustworthy audit log.  
**Recommendation / prerequisite:** Implement admin-only server endpoints with permission checks, validated state transitions, immutable audit events, pagination, and durable settings. Requires backend role/permission model and admin action policy.

**BV-010 | High | Chat authorization / IDOR | `chatService`**  
**Evidence:** [src/services/chatService.js](src/services/chatService.js#L47) checks that a conversation exists and is not blocked before `sendMessage`, but does not verify `userId` is a participant. `block` and `report` likewise operate by conversation ID without participant validation. `startConversation` accepts caller-supplied tenant/landlord IDs and does not verify roles, property ownership, or listing status.  
**Impact:** In the mock API boundary, callers can act against another conversation or impersonate a sender. Equivalent server authorization must not be inferred from the UI. Block/report calls also have no HTTP branch.  
**Recommendation / prerequisite:** Derive sender/actor from authenticated server identity and check participant, property ownership, role, account status, and block rules for every read/write. Add authorization and IDOR tests.

**BV-011 | High | Public support / form integrity | `/contact`**  
**Evidence:** [src/pages/public/ContactPage.vue](src/pages/public/ContactPage.vue#L7) submit only sets `sent.value = true`; no service/API call is made. The template references undefined `sending`, `successMessage`, and `errorMessage` ([same file](src/pages/public/ContactPage.vue#L216)); browser runtime emitted Vue warnings, and the success copy is undefined.  
**Impact:** Visitors receive a false success state and support requests are discarded; loading/error UI is broken.  
**Recommendation / prerequisite:** Implement a support submission endpoint or real mail/ticket integration with validation, anti-abuse controls, pending/success/failure states, and correct status text. Requires a support destination/workflow.

**BV-012 | High | Landlord listings / media / moderation**  
**Evidence:** [src/pages/landlord/PropertyFormPage.vue](src/pages/landlord/PropertyFormPage.vue#L30) sends a reduced payload with fixed size/floor/deposit defaults, an area reused as full address, empty amenities, and `images: []`; status is copied from form state. No upload/finalize service exists. This routed form is the actual add/edit component; the separate `AddPropertyPage.vue` is not routed.  
**Impact:** A landlord cannot create a complete, photo-bearing listing with accurate property fields; status/moderation transitions and private exact address are not safely controlled.  
**Recommendation / prerequisite:** Complete validated listing fields, image upload and ownership checks, draft/submit workflow, server-owned statuses/moderation, and owner-only edit/delete operations. Requires backend listing/media APIs and image storage.

### Medium

**BV-013 | Medium | Rental applications | Tenant and landlord workflows**  
**Evidence:** No application service, persisted application collection, tenant application/history route, or database entity exists in the app. [src/pages/landlord/TenantApplicationsPage.vue](src/pages/landlord/TenantApplicationsPage.vue#L4) renders three fixed sample records and is not present in the router.  
**Impact:** Tenants cannot apply or track applications, and landlords cannot review actual applicants.  
**Recommendation / prerequisite:** Define application fields, privacy/retention policy, lifecycle, duplicate/resubmission rules, and tenant/landlord permissions, then add persistence, APIs, routes, and tests.

**BV-014 | Medium | Contact-to-chat workflow | Property detail and chat**  
**Evidence:** `chatWithLandlord()` in [src/pages/public/PropertyDetailsPage.vue](src/pages/public/PropertyDetailsPage.vue#L95) only navigates to the role's messages inbox. No caller of `chatService.startConversation()` is wired from the detail page; contact unlock does not start/open a property conversation.  
**Impact:** The action may send tenants to an unrelated existing conversation or empty inbox; unlocking contact does not meet the stated “contact the landlord” workflow.  
**Recommendation / prerequisite:** Define whether unlocked contact means phone/email only, in-app chat, or both. Wire a server-authorized property conversation creation/open action after eligibility checks.

**BV-015 | Medium | Analytics / data integrity | Admin and landlord analytics**  
**Evidence:** [src/pages/landlord/PropertyAnalyticsPage.vue](src/pages/landlord/PropertyAnalyticsPage.vue#L2) hard-codes views, shortlist, applications, and conversion. Admin analytics consumes `db.analyticsSeries` seeded in [src/mocks/db.js](src/mocks/db.js#L668); property service series are fixed arrays. Seeded property `savedCount`/`contactUnlocks` totals do not correspond to the actual `saved`/`contactUnlocks` rows.  
**Impact:** Dashboard figures and time-series charts are not reliable or reconcilable to underlying records; landlords/admins could make decisions from fictional numbers.  
**Recommendation / prerequisite:** Define metric semantics and derive aggregates from authoritative events/rows, use BDT consistently, handle empty/error states, and reconcile projections against source records. Requires backend analytics/data definitions.

**BV-016 | Medium | API contracts / filtering and pagination**  
**Evidence:** `adminService.users({role,status,q})` applies filters only in mock mode; the HTTP branch calls plain `GET /admin/users` without those query parameters ([src/services/adminService.js](src/services/adminService.js#L32)). Admin list methods generally return full arrays in mock mode and do not implement pagination. The property search store expects `{items,total,page,pageSize}`.  
**Impact:** Filters/pagination can disappear when switching to HTTP, large lists will be unbounded, and mismatched backend response shapes can break views.  
**Recommendation / prerequisite:** Specify and validate list response envelopes; send supported filter/sort/page or cursor query parameters consistently and add bounded server pagination. Requires backend contract agreement.

**BV-017 | Medium | Notifications / interaction**  
**Evidence:** [src/pages/tenant/NotificationsPage.vue](src/pages/tenant/NotificationsPage.vue) renders notification text without a read/open action. `notificationStore.markRead/markAll` exist, but this page does not call them; `markAll` has no HTTP branch.  
**Impact:** Users cannot clear/read notifications from this screen and notification counts may remain stale.  
**Recommendation / prerequisite:** Add per-item/open and mark-all interactions, update unread state optimistically with error recovery, and implement authenticated server operations.

**BV-018 | Medium | UI quality / source artifact**  
**Evidence:** Runtime `body.innerText` contains literal triple-backtick delimiters on four routed pages: [src/pages/tenant/MessagesPage.vue](src/pages/tenant/MessagesPage.vue#L23), [src/pages/tenant/NotificationsPage.vue](src/pages/tenant/NotificationsPage.vue#L23), [src/pages/tenant/PaymentCheckoutPage.vue](src/pages/tenant/PaymentCheckoutPage.vue#L28), and [src/pages/landlord/PropertyFormPage.vue](src/pages/landlord/PropertyFormPage.vue#L49).  
**Impact:** Raw Markdown artifacts are visible in primary workflows and reduce usability/polish.  
**Recommendation / prerequisite:** Remove delimiter text from rendered templates; add a route smoke assertion that user-visible content contains no source-format markers. No external prerequisite.

**BV-019 | Medium | Admin settings | `/admin/settings`**  
**Evidence:** [src/pages/admin/AdminSettingsPage.vue](src/pages/admin/AdminSettingsPage.vue#L4) declares local `reactive()` settings; toggles/selects have no save handler or `adminService.settings/saveSettings` call. No coin price/unlock cost control is exposed there.  
**Impact:** The UI suggests platform controls that disappear on navigation/reload and cannot configure operational settings.  
**Recommendation / prerequisite:** Either label/remove nonfunctional controls or persist validated settings through admin-only APIs with confirmation/audit. Business must decide whether coin price/unlock cost are fixed policy or configurable.

**BV-020 | Medium | Dead code / duplicate pages**  
**Evidence:** `AddPropertyPage.vue` only logs its tiny form and is not routed; `TenantApplicationsPage.vue` is static/unrouted; legacy `src/pages/admin/UsersPage.vue`, `ReportsPage.vue`, and `PropertiesPage.vue` are not selected by current routes. Five agent-named directories each contain a standalone Vue app with the same 139-file source footprint and router topology.  
**Impact:** Multiple apparent sources of truth make it unclear which implementation is deployed and allow UI behavior to drift.  
**Recommendation / prerequisite:** Assign ownership/status to each subdirectory, retire/archive only after owner approval, and make root-versus-agent deployment boundaries explicit. Audit report does not remove any files.

**BV-021 | Medium | Quality gates / accessibility verification**  
**Evidence:** Root and agent `package.json` files expose only `dev`, `build`, and `preview`; no test, lint, or type-check script/framework exists. Static diagnostics reported no editor errors, but runtime ContactPage Vue warnings were observed.  
**Impact:** Behavioral regressions, keyboard/accessibility gaps, API authorization, payment state, and data integrity have no automated regression gate.  
**Recommendation / prerequisite:** Add focused unit/component tests, API contract/integration tests, e2e workflows, lint/type/static checks, keyboard/focus/reduced-motion checks, and CI gates. Requires selecting a test stack and backend test environment.

### Low

**BV-022 | Low | Documentation / onboarding**  
**Evidence:** Root [README.md](README.md) and the frontend/QA/reviewer READMEs are stock Vue/Vite starter text and do not describe Basa Vara setup, roles, mock accounts, deployment, or service modes.  
**Impact:** Developers/operators cannot reliably distinguish demo behavior from production requirements.  
**Recommendation / prerequisite:** Replace with product-specific setup, env-key names, mock limitations, architecture, build/test commands, and deployment guidance. Do not include secret values.

**BV-023 | Low | Public configuration / support contacts**  
**Evidence:** `ContactPage.vue` hard-codes an email and phone destination in its contact-information panel. Their ownership, availability, and routing were not verifiable from code.  
**Impact:** A deployed site could send support requests/calls to an inactive or placeholder destination.  
**Recommendation / prerequisite:** Confirm these are approved operational contacts, then move them into reviewed product configuration and monitor delivery. **Needs runtime verification.**

**BV-024 | Low | Mock media / asset operations**  
**Evidence:** Property fixtures in `src/mocks/db.js` use externally hosted Unsplash image URLs; the landlord form sends an empty image array (BV-012). No asset storage/API is configured.  
**Impact:** Demo image availability depends on an external host and production listings cannot upload/own media through the current workflow.  
**Recommendation / prerequisite:** Use authorized listing media and controlled object storage with upload type/size validation and fallback states. Requires media provider/storage decisions.

## D. Broken, Blank, and Incomplete Pages

- **Blank routed pages:** None found in the 45 route records during smoke navigation; each displayed a heading or 404 content. This is not a guarantee for all backend failure states because no backend exists.
- **Observed broken UI:** Contact form emits runtime warnings for undefined `sending`/`errorMessage` and accesses undefined `successMessage`; it always sets a local sent flag. Checkout, tenant Messages/Notifications, and landlord Add/Edit pages display literal triple-backtick text.
- **Incomplete/disconnected:** The landlord application page is static and unreachable; the separate AddPropertyPage logs a tiny form and is unreachable; no tenant application history/creation page is routed. Legacy admin `UsersPage`, `ReportsPage`, and `PropertiesPage` are not routed.
- **Working navigation:** The wildcard 404 renders, route links load, and role redirects were observed. Inappropriate-role redirection is expected UX, not server permission verification.

## E. Responsive Design and Sidebar

The app was run locally and checked at **320, 375, 390, 430, 768, 1366, and 1440 CSS px**. Public/auth pages, all tenant route records, all landlord route records, and all admin route records showed no document/body horizontal overflow at those widths. A property detail page was also captured at 320px; mobile dashboard snapshots showed the responsive header and mobile navigation. No blank headings were detected across routed pages.

The source includes responsive breakpoints in the dashboard shell/sidebar and reduced-motion rules in shared shell/components. No reproducible route-level overflow was found. This check does not establish that every modal, dropdown, table's internal scroll, keyboard focus state, animation, or landscape viewport is correct. Sidebar open/close interaction, focus trapping/restoration, and reduced-motion behavior still need dedicated runtime accessibility QA (BV-021).

## F. Authentication, Security, and Privacy

- Mock sign-in is not password authentication (BV-003); OTP and reset token checks are not security controls (BV-004).
- Auth session/user/role persist in browser storage; route guards are client navigation checks, not backend authorization (BV-005).
- Private landlord contact values are in the same persisted client object as public listing data (BV-001). Runtime check found a phone-shaped value in mock storage before unlock and none in the visible public detail text.
- Chat mutation methods do not enforce participants in their mock implementation (BV-010). User/profile and admin update functions also need server-side allowlists and object authorization.
- No `v-html` or `innerHTML` usage was found in the root-source search; ordinary Vue interpolation is used. This does not address API/DOM exposure, unsafe URLs, upload validation, session theft, or server-side injection.
- No production session expiration/revocation, rate limiting, CSRF policy, security headers, or server authorization can be confirmed because there is no backend/hosting configuration here. **Needs runtime verification** after backend deployment.
- No secret values are included in this report. `.env` was not read for values; only `.env.example` key names/config were inspected.

## G. API, Backend, and Database Audit

### Frontend API matrix

The following are **conditional client call sites**, not verified/live endpoints. `VITE_USE_MOCK=false` selects them; the example env has no API base URL. `request()` attaches a persisted bearer token when present. Backend behavior and response compatibility remain **Needs runtime verification**.

| Feature | Frontend service/function | Endpoint(s) / method(s) | Current implementation | Missing work / evidence |
|---|---|---|---|---|
| Auth | `authService` | `POST /auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/verify-otp`, `/auth/reset-password`; `GET /auth/me` | Mock by default; conditional HTTP branches exist. | No server in workspace; password/OTP mock weaknesses BV-003/BV-004. |
| Property discovery | `propertyService.search/featured/latest/getById/recommended` | `GET /properties` (query variants), `GET /properties/{id}`, `GET /properties/recommended` | Mock filters/sort/page; conditional GETs. | Verify response envelope, visibility rules, filtering and page semantics. |
| Landlord properties | `propertyService.forLandlord/create/update` | `GET /landlord/properties`, `POST /properties`, `PUT /properties/{id}` | Mock-backed; conditional HTTP branches. | No HTTP delete/status/duplicate/analytics/recently-viewed branches; BV-008/BV-012. |
| Saved properties | `propertyService.save/unsave/savedList/isSaved` | `POST /saved`, `DELETE /saved/{propertyId}`, `GET /saved` | Mock-backed; `isSaved` calls `savedList` in HTTP mode. | Server ownership, idempotency, pagination and error contracts. |
| Wallet/contact preview/unlock | `walletService.getWallet/transactions/previewUnlock/unlockContact` | `GET /wallet`, `GET /wallet/transactions`, `GET /contacts/preview/{propertyId}`, `POST /contacts/unlock` | Conditional calls; mock calculation and mutation by default. | No verified server balance, atomic debit, entitlement uniqueness, or protected contact read. |
| Payment | `paymentService.createPayment/verifyPayment/getPaymentStatus` | `POST /payments`, `POST /payments/{paymentId}/verify`, `GET /payments/{paymentId}` | Conditional calls; mock creates pending rows. | No provider callback/webhook, trusted settlement, credit, cancel HTTP call, or refund HTTP call; BV-006/BV-007. |
| Self profile | `userService.updateProfile/changePassword/deleteAccount` | `PUT /me`, `POST /me/password`, `DELETE /me` | Conditional calls; mock updates local data. | Server field allowlist, current password checks, deletion/retention behavior. |
| Chat | `chatService` list/detail/messages/send/start | `GET /chat/conversations`, `GET /chat/conversations/{id}`, `GET /chat/conversations/{id}/messages`, `POST /chat/conversations/{id}/messages`, `POST /chat/conversations` | Conditional calls; mock chat available. | No HTTP block/report/read endpoints and no verified participant/role/ownership checks. |
| Notifications | `notificationService.list/markRead` | `GET /notifications`, `POST /notifications/{id}/read` | Conditional calls; mock-backed by default. | No HTTP mark-all branch; visible page has no read action. |
| Admin | `adminService.overview/users` | `GET /admin/overview`, `GET /admin/users` | Only these two methods have HTTP branches. | Nearly all admin reads/writes remain mock-only; user filter query is dropped; no live admin API. |

**Counts:** 36 conditional frontend HTTP call-site variants are present across the matrix (including the distinct `GET /properties` query variants); **0 endpoints were verified against a running backend**. There are **31 existing service methods with no HTTP branch** (listed under BV-008). Missing domain resources beyond those methods include application/lease APIs, image upload/finalization, provider webhook/event processing, authoritative payment refunds, and several admin/chat/user operations. Endpoint names in the agent contract docs are proposed only and are not counted as implemented.

### Database / persistence

- The only active data store is `src/mocks/db.js` serialized as one `localStorage` value. There are no implemented migrations, database constraints, indexes, relationships, ledger, or database transactions.
- Proposed PostgreSQL entities/invariants in [basa-vara-agent-database/docs/DATABASE_DESIGN.md](basa-vara-agent-database/docs/DATABASE_DESIGN.md) are design documentation, not schema.
- Mock counters (`views`, `savedCount`, `contactUnlocks`, `inquiries`) can disagree with saved/conversation/unlock rows. Seeded `analyticsSeries` are static fixture arrays (BV-015).
- Payment records and transaction records are separate mutable mock arrays; there are no provider event IDs, idempotency keys, immutable ledger entries, or reconciliation constraints.
- `pendingPayments` duplicates the payment store by ID and has no settlement processor. No application/lease records exist.

## H. Coin Wallet, Payment, and Contact Unlock

- **Pricing:** `COIN_PRICE_BDT` is 10, `UNLOCK_COST` is 1, and the three static packages are 1/5/10 coins for ৳10/৳50/৳100 in [src/utils/constants.js](src/utils/constants.js#L2) and [src/utils/constants.js](src/utils/constants.js#L64). The mock unlock transaction amount is cost × mock `coinPrice`; the package list is separately hard-coded. No 1% landlord commission calculation was found in root source. Price arithmetic is consistent in current seeded settings, but not authoritative or server-verified.
- **Balance/unlock:** The mock preview checks local `coinBalance`; unlock debits and appends unlock/transaction rows in `walletService`. Sequential duplicate calls in one mock state return the existing entitlement, but no database uniqueness/transaction protects concurrent clients or server retries. No active-listing check or role enforcement exists in the service itself.
- **Contact privacy:** UI hides contact before unlock, but private data is already in `localStorage` (BV-001). `getUnlockedContact()` has no HTTP branch; in production mode it remains mock-local (BV-008).
- **Payments:** Initiation only creates `Pending`; verify reads the existing row; the UI has no gateway redirect/status polling/completion/failure/cancel handling and no code credits purchased coins (BV-006).
- **Refunds:** Mock admin refund has no status/amount/idempotency checks and clamps a repeated debit at zero rather than recording exposure (BV-007). Cash refund and coin reversal are not separated.
- **Chat/contact:** Unlock does not open a conversation; property “chat” navigates to the inbox (BV-014). A phone/email action can only rely on the UI once contact is returned; backend entitlement checks are absent.
- **Disputes/reconciliation:** No provider webhook, charge dispute workflow, refund request state, or ledger reconciliation implementation exists. **Needs runtime verification** after payment provider/backend work.

## I. Tenant, Landlord, Admin, and Public Feature Matrix

| Audience / feature | Classification | Evidence / gap |
|---|---|---|
| Public homepage and property discovery | **Working based on code inspection; mock-data only** | Search/filter/sort/page and detail/gallery run against local fixtures; no live listing API. |
| Public About / How It Works / Terms / Privacy | **UI only** | Static copy; production legal review needed. |
| Public Contact | **Broken / UI only** | Local-only submit, undefined feedback/loading values (BV-011). Contact details need confirmation (BV-023). |
| Login / registration | **Mock-data only** | Seeded users; mock login ignores credential comparison (BV-003). Registration stores a local user only. |
| OTP / forgot / reset | **Mock-data only / broken as security workflow** | No delivery or credential mutation (BV-004). |
| Tenant search, filters, sorting, pagination | **Working based on code inspection; mock-data only** | Implemented in `propertyService.search`; HTTP response semantics unverified. |
| Tenant property details/gallery | **Working based on code inspection; mock-data only** | Mock detail and gallery; server privacy is not present. |
| Saved properties | **Working based on code inspection; mock-data only** | Local add/remove/list. |
| Tenant applications/history | **Missing** | No tenant route/service/data. |
| Tenant contact unlock | **Partially implemented / mock-data only** | UI preview and local debit; no server authority or contact privacy. |
| Tenant/landlord chat | **Partially implemented / mock-data only** | Local conversations/messages; start CTA and participant checks incomplete. |
| Notifications | **Partially implemented / mock-data only** | List and store methods exist; page read/open actions missing. |
| Wallet / coin purchase / transaction history | **UI and mock-data only** | Seed balance and local rows; no settled purchase or ledger. |
| Tenant profile/settings | **Partially implemented / mock-data only** | Local profile/preferences; change-password security and persistence absent. |
| Landlord profile/settings | **Partially implemented / mock-data only** | Client-only state/services; server persistence unverified. |
| Landlord create/edit/publish/delete listing | **Partially implemented / mock-data only** | Minimal payload, no upload, status/ownership server controls absent (BV-012). |
| Landlord lifecycle statuses | **Partially implemented** | Constants and mock moderation state exist; no validated server transitions or expiry process. |
| Landlord analytics | **UI only / hard-coded** | Four fixed metrics (BV-015). |
| Landlord applications | **UI only / unreachable** | Static rows; no application workflow or route (BV-013). |
| Admin dashboard/statistics | **Partially implemented / mock-data only** | Local counts plus fixture time series (BV-015). |
| Admin user/property management | **Partially implemented / mock-data only** | Local filtering and mutation; server authorization/pagination absent. |
| Admin reports/complaints | **Partially implemented / mock-data only** | Local reports/actions; no durable evidence or real audit API. |
| Admin payments/refunds/coin transactions | **Mock-data only / unsafe for production** | Local lists and refund code only (BV-006/BV-007/BV-009). |
| Admin logs | **Mock-data only** | Seeded/fabricated fields; not an audit trail. |
| Admin search/filter/pagination/permissions | **Partially implemented** | Some local filters; HTTP list drops filters and has no pagination (BV-016); roles only client-side (BV-005). |
| 404/error route | **Working based on code inspection** | Catch-all page loads; service failure states need real API verification. |

## J. Analytics and Data Integrity

- Admin summary counts are computed from mock arrays, but time series are seeded constants. The landlord property analytics page does not use its property service at all and displays fixed figures.
- Seeded property `savedCount` and `contactUnlocks` counters substantially exceed the corresponding saved/unlock fixture rows; totals cannot be reconciled. Mock property analytics series are synthetic arrays with modulo-derived final values.
- `todayRevenue` uses local payment fixtures/status and BDT-like numeric amounts; there is no currency code/minor-unit model, provider settlement, or authoritative transaction source.
- Saved counts, views, contact unlocks, chat counts, coin sales, and revenue are not backed by event/ledger tables. Failed/empty backend responses and large datasets need runtime verification.
- No source evidence of 1% landlord commission exists; current visible package arithmetic has no commission line. Business policy should remain explicit in server contract/tests.

## K. Build, Tests, Accessibility, and Code Quality

**Commands/checks run:**

- Root: `npm run build -- --outDir "$env:TEMP\basa-vara-audit-build" --emptyOutDir` — **passed**, 208 modules transformed; output was outside the workspace.
- Each of the five `basa-vara-agent-*` packages: existing `build` script with per-package output under `$env:TEMP` — **passed**; all five temporary `index.html` outputs were present.
- `npm audit` — **found 0 vulnerabilities** for the dependency tree at audit time.
- VS Code diagnostics on the workspace — **no errors reported**. Browser runtime did report Vue warnings on ContactPage.
- No `test`, `lint`, or `typecheck` script exists in package manifests; no automated test suite was found.
- Browser smoke: all 45 root route records were visited, including role routes via seeded mock sessions; page headings rendered; 320/375/390/430/768/1366/1440 widths had no document-level horizontal overflow. Cross-browser, full keyboard, modal focus, real uploads, and backend failure tests were not run.

**Code quality/accessibility evidence:** Root app uses Vue 3 SFCs, Pinia, lazy route imports, common loading/empty/error components, skip-to-content, labels, image alt text, and reduced-motion rules in shared styles. No broken import/build failure was found. Remaining gaps are untested keyboard focus/modal handling, server/HTML output safety, endpoint response shapes, form/server validation, and the runtime warnings/artifacts already recorded.

## L. Features That Appear Correctly Implemented

These are **mock/UI-level** observations, not production verification:

- The root route table maps public, auth, tenant, landlord, admin, and catch-all pages; routed views rendered during smoke navigation.
- Client guards redirect unauthenticated users to login and redirect a tenant away from admin routes. This is not server-side security.
- Mock property search implements area/type/rent/bedroom/bathroom/size/furnishing/amenity/availability/tenant filters, sorting, and paging; details include a gallery and loading/error presentation.
- Saved-property toggling, wallet preview, sequential duplicate unlock handling, conversation list/message UI, notification loading, profile forms, landlord local CRUD, and admin moderation screens have local mock implementations.
- Coin constants/packages currently express 1 coin = ৳10 and no landlord commission was found in source.
- The tested viewports had no document-level horizontal overflow; mobile navigation and dashboard shells render.
- Root and all five copy builds succeed; full npm audit reports zero current advisories.

## M. Needs Runtime Verification

The following cannot be verified from this workspace and must not be treated as working:

- Any real API endpoint, response shape, authentication header acceptance, server-side role/ownership check, rate limit, session expiry/revocation, or database authorization.
- Database migrations/schema/constraints/indexes/backup/retention; the database design file is a proposal only.
- OTP/email delivery, password reset/change behavior, support ticket delivery, account deletion/retention, and contact email/phone routing.
- Payment provider initiation, callback signatures/replay protection, successful/failed/cancelled settlement, duplicate callbacks, refunds, chargebacks, and coin reconciliation.
- Atomic concurrent wallet debit/credit, unique unlock behavior across tabs/devices, contact authorization/cache behavior, and whether a conversation is permitted after unlock.
- Upload MIME/size validation, object storage, image permissions/availability, and whether all seeded remote images load in intended production environments.
- Hosted SPA deep links, TLS/security headers/CSP/CSRF, production browser matrix, keyboard/screen-reader behavior, reduced-motion behavior, and real-data pagination/performance.

## N. Prioritized Implementation Roadmap

1. **Critical security and data integrity:** Keep landlord contact out of browser fixtures/public DTOs; establish server identity, authorization, and protected sessions; prevent local client role/balance from authorizing operations.
2. **Broken builds and application blockers:** Keep the build gate; repair the Contact form state/false-success behavior and remove visible Markdown artifacts; add a failing UI test for each.
3. **Core API and database integration:** Implement backend, migrations, auth, users, properties, saved listings, notifications, chat, admin APIs, and consistent paginated response contracts; replace all 31 mock-only operations or disable them outside development.
4. **Wallet/payment/contact integrity:** Add payment provider confirmation/webhooks and idempotency; implement immutable ledger and atomic credit/refund/unlock transactions; protect contact reads; reconcile balances and histories.
5. **Tenant, landlord, and admin workflows:** Add tenant applications/history; finish landlord validated listing/media/moderation lifecycle; wire property-to-chat behavior; persist admin settings/actions and append-only audit records.
6. **Responsive design and blank/incomplete pages:** Remove/decommission dead duplicate pages only after ownership approval; complete static/unrouted workflows; recheck internal table scroll, dialogs, and mobile drawer interactions at target sizes.
7. **Accessibility, animation, and polish:** Verify keyboard/focus management, accessible dialogs/tables/forms, color contrast, reduced motion, and image failure states across browsers.
8. **Automated testing and final QA:** Add unit/component, API contract, backend authorization/financial invariant, and browser E2E suites; run in CI against real-like test services before launch.

## O. Production-Readiness Checklist

- [ ] Backend and database are implemented, deployed, migrated, backed up, and observable.
- [ ] No private phone/email is shipped to public/client storage; authorized contact retrieval is server-gated and cache-safe.
- [ ] Login, registration, OTP, reset, change password, session expiry, logout, and account status are server-verified.
- [ ] Every protected API enforces role, ownership, participant, and object-level access independently of Vue route guards.
- [ ] All 31 mock-only service operations are implemented as APIs or disabled in production; mock mode is not the production default.
- [ ] Coin package pricing is server-owned at ৳10/coin; one-coin unlock is charged once; no commission is applied unless explicitly specified by policy.
- [ ] Payment settlement, webhook idempotency, wallet ledger, refunds, disputes, reconciliation, and audit trails pass integration tests.
- [ ] Property create/edit/delete/publish/moderation, image upload, expiry, and status transition rules are validated server-side.
- [ ] Tenant applications, conversation creation, contact unlock, and notifications are complete and authorized.
- [ ] Admin mutations, settings, refunds, reports, and logs are protected, durable, searchable, paginated, and audited.
- [ ] Analytics reconcile to their defined source records and show correct BDT totals and empty/error states.
- [ ] Contact form has real delivery and valid loading/success/error behavior; operational contact destinations are verified.
- [ ] Visible Markdown artifacts and runtime warnings are removed; all routed and error states are tested.
- [ ] Automated tests, lint/type checks, accessibility checks, dependency checks, and CI gates are in place.
- [ ] Responsive, keyboard, screen-reader, reduced-motion, mobile drawer, dialog, and table behavior are verified on target browsers/devices.
- [ ] Privacy/terms, data retention, support, payment, dispute, and refund policies are reviewed for Bangladesh operations.

## Final Counts and First Areas to Address

- **Total findings:** 24 (Critical 2, High 10, Medium 9, Low 3).
- **Root pages/routes inspected:** 45 route records; every record is named, including the catch-all.
- **Verified live API integrations:** 0.
- **Conditional frontend HTTP call-site variants:** 36, none backend-verified.
- **Existing service operations that remain mock-only without HTTP branches:** 31, plus missing applications, leases, image-upload, and payment-provider workflows.

**Top 10 priorities:**

1. Remove landlord private contacts and account phone data from browser-persisted public/mock state.
2. Build the authoritative backend/database and define server identity/authorization boundaries.
3. Replace demo login and fake OTP/reset with real credential verification and recovery.
4. Enforce server-side tenant/landlord/admin permissions and resource ownership.
5. Implement signed, idempotent payment settlement and exactly-once coin credit.
6. Implement atomic wallet ledger debits, unlock entitlements, refund reversals, and reconciliation.
7. Close chat participant/IDOR gaps and wire property contact/chat start behavior.
8. Complete landlord listing validation, image upload, moderation, and application workflows.
9. Replace mock-only APIs/admin settings/notifications and reconcile analytics.
10. Fix Contact form and four visible Markdown artifacts, then add automated route/workflow/accessibility tests.

## P. Follow-up implementation status (2026-10-01)

This records follow-up code changes and does not declare the application production-ready.

| Finding | Status | Follow-up evidence / remaining work |
|---|---|---|
| BV-001 | PARTIALLY FIXED | Removed seeded phone values/contact secrets from browser mock data. Added server-only contact retrieval and unlock with entitlement check and no-store; API/database runtime and bundle audit remain unverified. |
| BV-002 | PARTIALLY FIXED | Added Express entry point, PostgreSQL Prisma schema, and setup docs. No generated migration, database, deployed API, or complete domain API exists. |
| BV-003 | PARTIALLY FIXED | Removed mock login. Login now calls server; server uses password hashing and HttpOnly session cookie. Not integration-tested. |
| BV-004 | PARTIALLY FIXED | Added old-password verification and hash update. OTP delivery and password-reset endpoints/tokens remain unimplemented. |
| BV-005 | PARTIALLY FIXED | Removed persisted frontend session/role; router restores identity through `/auth/me`; implemented server routes apply role checks. Most protected workflows lack server routes. |
| BV-006 | PARTIALLY FIXED | Payment models exist only. Provider initiation, signed webhooks, settlement, coin credit, and checkout integration remain missing. |
| BV-007 | NOT FIXED | Refund workflow, provider verification, idempotency, and compensating ledger behavior are not implemented. |
| BV-008 | NOT FIXED | Many service methods remain mock-only or have no backend counterpart. |
| BV-009 | PARTIALLY FIXED | Admin overview counts are database-derived and role-gated. Most admin APIs, settings, moderation, audit, and filtering remain missing. |
| BV-010 | NOT FIXED | Conversation/message APIs and participant authorization are not implemented. |
| BV-011 | PARTIALLY FIXED | Contact form calls the central API client and only shows success after a persisted support row is returned. Database runtime and email delivery remain unverified/unconfigured. |
| BV-012 | PARTIALLY FIXED | Added validated server property create/update and owner scoping. Delete/archive/submit/moderation/media and full form integration remain missing. |
| BV-013 | NOT FIXED | Application model only; APIs and UI workflow are missing. |
| BV-014 | NOT FIXED | Property-to-conversation flow remains unwired. |
| BV-015 | PARTIALLY FIXED | Admin overview counts are database-derived; landlord analytics and other series remain static/mock. |
| BV-016 | PARTIALLY FIXED | Public listing endpoint has paging and basic filters. Full filter/sort and admin pagination contracts remain missing. |
| BV-017 | NOT FIXED | Notification APIs/read interactions are not implemented. |
| BV-018 | FIXED | Removed fence lines from Messages, Notifications, Checkout, and Property Form pages. |
| BV-019 | NOT FIXED | Persistent admin settings API is missing. |
| BV-020 | NOT FIXED | Duplicate/unreachable pages have not been removed. |
| BV-021 | PARTIALLY FIXED | Vue build and `git diff --check` pass. Backend tests, browser/runtime, lint/type checks, accessibility, and responsive retest remain undone. |
| BV-022 | PARTIALLY FIXED | README includes API stack/setup; initial Prisma migration must still be generated. |
| BV-023 | NOT FIXED | Support destinations still need owner confirmation/configuration. |
| BV-024 | NOT FIXED | Production image upload/storage and replacement of mock remote listing images remain outstanding. |

### Authentication follow-up (2026-10-01)

The later login/registration investigation reproduced the concrete environment failures. The tracked `.env` had `VITE_USE_MOCK=true`, an empty legacy API URL, and no `DATABASE_URL`. Before the follow-up fixes, the API client rejected requests whenever mock mode was enabled and the Vite server had no `/api` proxy. The API had no PostgreSQL connection, the initial migration directory was absent, and the seed had never created the three accounts. A request through the Vite proxy reached Express, but login and valid-shape registration returned 500 because Prisma could not resolve `DATABASE_URL`; invalid registration returned 422 before touching the database. Port 5432 had no listener and no local PostgreSQL service/tool was found.

Follow-up changes remove the API client's mock-mode request rejection, add a Vite `/api` proxy and `VITE_API_URL`, approve only version-pinned Prisma lifecycle scripts, generate Prisma Client and an initial migration, add fail-fast database checks and safer validation messages, and untrack `.env` while preserving it locally. `npm install`, Prisma client generation, Prisma schema validation, and the Vue build pass. The local environment still has no `DATABASE_URL` or PostgreSQL server, so migration application, account seeding, successful/failed credential verification, new-user persistence, duplicate-email behavior, and role-dashboard browser flows remain **blocked by local database availability** and are not marked fixed or tested.

**Files/areas to address first:** `src/mocks/db.js`, `src/utils/storage.js`, `src/services/authService.js`, `src/router/guards.js`, `src/services/walletService.js`, `src/services/paymentService.js`, `src/services/adminService.js`, `src/services/chatService.js`, `src/pages/public/ContactPage.vue`, `src/pages/landlord/PropertyFormPage.vue`, and the missing backend/database implementation. Existing working-tree changes in `src/components/property/PropertyCard.vue`, `src/pages/public/HowItWorksPage.vue`, and `src/stores/propertyStore.js`, plus the five untracked agent folders, were preserved and audited in their current state.
