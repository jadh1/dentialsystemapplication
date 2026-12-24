# DentisApp · source review and release boundaries

Reviewed 24 December 2026 against [jadh1/dentalsystem at 10b5cd7](https://github.com/jadh1/dentalsystem/tree/10b5cd726b465d6ea525794830613825b7b48719). The mobile repository initially had no branch. Its first implementation commit is 561620e. [100 issue review](BACKLOG.md) includes scope and acceptance conditions. The project items API returned an error, so the project membership check used GitHub issue search filtered by project:jadh1/3 and compared issue IDs with the repository. No status changes.

## Source evidence and ownership

The paths below are relative to the pinned main repository. API paths use /api/v1. Static inspection establishes source behavior only. No production or patient data was accessed.

| Area | Source or operation | Mobile decision |
|---|---|---|
| Session | backend/app/main.py, core auth router and schemas under backend/app/core/auth, frontend/app/composables/useAuth.ts | POST /auth/login with form username and password. TokenResponse currently includes access_token and refresh_token. GET /auth/me with bearer returns data.user, clinics, permissions and timezone. POST /auth/logout accepts the refresh token and bearer, expects 204. POST /auth/forgot-password accepts email and locale, expects the same 202 for every account. |
| Tenancy | backend/app/core/auth/dependencies.py, router.py get_me, frontend/app/composables/useApi.ts | The Nuxt client supplies clinic_id. The current /me response computes permissions using the first membership. The app only displays that account context. No patient ownership derived from memberships, names or matching contact details. |
| Patient and family | backend/app/modules/patients/router.py and patient_relationships/router.py | patients.read and patient_relationships.read are staff operations. No verified mobile self or guardian grants. Fictional profile switch only. |
| Teeth | backend/app/modules/odontogram/{router,schemas,constants}.py | GET /patients/{patient_id}/odontogram relative to the module needs odontogram.read, validates clinic access and collects teeth and treatments. No patient release filter established for this route. Never call it with a patient-supplied ID. |
| Display | backend/app/modules/odontogram/frontend/components/odontogram/ToothSVGPaths.ts and frontend/app/app.config.ts | Reused lateral crown and root path data and primary tooth mapping. Original occlusal illustrations use FDI orientation and M, D, O, V, L. Sky accents follow the web palette. Confirm upstream SVG redistribution rights before store release. |
| Agenda | backend/app/modules/agenda/router.py, schemas.py and frontend/pages/p/check-in/[token].vue within that module | /appointments needs agenda.appointments.read. POST /agenda/public/check-in/{token} supports explicit patient redemption. Require HTTP 200, appointment_id and checked_in. Server owns status, expiry, clinic and timing. Related [system #376](https://github.com/jadh1/dentalsystem/issues/376). |
| Costs | backend/app/modules/budget/public_router.py and budget/frontend/pages/p/budget/[token].vue | GET /budget/public/budgets/{token}/meta supplies clinic_name, locked and expired. Hand off the exact validated link to the existing web page for verification and financial details. No card collection. |
| Finance and prescriptions | backend/app/modules/payments/router.py and prescriptions/router.py | payments.record.read and prescriptions.read provide no evidence of patient publication. No self-service calls. |
| Documents and messaging | backend/app/modules/documents/router.py, notifications/router.py and notifications/public_router.py | Clinic context and permissions, template management and public push subscription are distinct from a patient document library and private threads. No chat or native push transport enabled. |
| AI | backend/app/modules/copilot/router.py | copilot.chat and copilot.history.read alone do not establish patient-safe AI entitlement. No direct provider, model request or uploaded clinical material. |

## Dependencies in implementation order

1. System team and DAPP-016 through 025 need an invitation redemption and scoped membership contract that resolves actor, organization, clinic, patient, delegation, expiry and capabilities on the server. Require server rejection after revocation and cross-family tests. Staff invitations are insufficient. No matching dedicated system issue was confirmed for this requirement.
2. DAPP-073, 076 and 080 require a self-scoped, publication-filtered dental projection with multiple findings per tooth, mixed dentition, timestamps, released descriptions, treatment status, and clinic attribution. Exclude private notes. Missing records never imply healthy or absent teeth. A financial reversal alone cannot erase a clinical finding. The current samples show one procedure per tooth and do not implement the release contract.
3. Verify native cookie handling and bearer support with the system team. The login implementation calls the token response transitional. Validate redirects on native HTTP stacks before deploying. Confirm rotation, reuse handling, remote revoke, recovery and account deletion against the existing backend. No token persistence or automatic refresh in this build.
4. Require scoped agenda, finance, document, family, communication and professional permissions independently. Verify booking idempotency and server timestamps, release withdrawal, separate financial authority, professional MFA, and plan enforcement before enabling these screens. No new server or shadow database.

## Verification limits

Jest uses synthetic HTTP replies. Browser smoke exercises the exported React Native Web UI. No independent OpenAPI comparison was possible while the QA tunnel was disconnected. Device-level network behavior, screen capture prevention, assisted navigation, typography, storage, accessibility, memory and clinical fidelity remain open. No signed builds or store distribution. No claim of full ticket acceptance.

The client does not explicitly persist credentials or charts. Account exit clears local state and requests revocation. Backgrounding ends the account view. A network failure can leave the remote family active. Verify server, proxy and OS logs redact token paths and authorization headers. No analytics or third-party error reporting is configured. Do not enable real patient traffic before the checks above.
