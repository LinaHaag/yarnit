# Anforderungen

Alle Anforderungen an Yarnit als User Stories. Die Inhalte sind unverändert aus der ursprünglichen Anforderungsliste (CSV-Datei) übernommen. Neu ist nur die Spalte **Progress**.

## So pflegt ihr den Fortschritt

Der Fortschritt steht **nur in der Übersichtstabelle** (Spalte **Progress**). Wenn ihr an einer Anforderung arbeitet, ändert ihr dort den Wert und committet die Änderung zusammen mit eurer Arbeit.

| Progress | Bedeutung |
|---|---|
| `Open` | Noch nicht begonnen |
| `In Progress` | Jemand arbeitet gerade daran |
| `Blocked` | Kommt nicht weiter, z. B. weil etwas anderes zuerst fertig sein muss. Grund in „Kommentar“ der Anforderung notieren. |
| `Done` | Umgesetzt und alle Akzeptanzkriterien erfüllt |

Die Spalte **Status** ist etwas anderes: Sie zeigt, wie weit die Anforderung selbst abgestimmt ist (z. B. `Draft` = Entwurf, noch nicht vom Team bestätigt).

## Übersicht

| ID | Epic | Feature | Priority | Status | Progress |
|---|---|---|---|---|---|
| [SEC-01](#sec-01-authentication) | Security | Authentication | High | Draft | Open |
| [SEC-02](#sec-02-authorization) | Security | Authorization | High | Draft | Open |
| [SEC-03](#sec-03-session-lifecycle) | Security | Session lifecycle | High | Draft | Open |
| [SEC-04](#sec-04-input-validation) | Security | Input validation | High | Draft | Open |
| [SEC-05](#sec-05-secrets-and-transport) | Security | Secrets and transport | High | Draft | Open |
| [SEC-06](#sec-06-dependencies) | Security | Dependencies | High | Draft | Open |
| [SEC-07](#sec-07-abuse-protection) | Security | Abuse protection | High | Draft | Open |
| [PRI-01](#pri-01-data-lifecycle) | Privacy | Data lifecycle | High | Draft | Open |
| [UX-01](#ux-01-viewport-layout) | Responsive UX | Viewport layout | High | Draft | Open |
| [UX-02](#ux-02-touch-interaction) | Responsive UX | Touch interaction | High | Draft | Open |
| [UX-03](#ux-03-browser-compatibility) | Responsive UX | Browser compatibility | High | Draft | Open |
| [A11Y-01](#a11y-01-conformance-scope) | Accessibility | Conformance scope | High | Draft | Open |
| [A11Y-02](#a11y-02-keyboard-and-focus) | Accessibility | Keyboard and focus | High | Draft | Open |
| [A11Y-03](#a11y-03-contrast-and-color) | Accessibility | Contrast and color | High | Draft | Open |
| [A11Y-04](#a11y-04-semantics-and-labels) | Accessibility | Semantics and labels | High | Draft | Open |
| [A11Y-05](#a11y-05-zoom-and-reflow) | Accessibility | Zoom and reflow | High | Draft | Open |
| [A11Y-06](#a11y-06-forms-and-errors) | Accessibility | Forms and errors | High | Draft | Open |
| [A11Y-07](#a11y-07-target-size-and-alternatives) | Accessibility | Target size and alternatives | High | Draft | Open |
| [A11Y-08](#a11y-08-media-and-authentication) | Accessibility | Media and authentication | High | Draft | Open |
| [DOC-01](#doc-01-project-readme) | Documentation | Project README | High | Draft | Open |
| [DOC-02](#doc-02-architecture-and-api) | Documentation | Architecture and API | High | Draft | Open |
| [DOC-03](#doc-03-operations-and-user-guide) | Documentation | Operations and user guide | High | Draft | Open |
| [VER-01](#ver-01-source-control) | Versioning | Source control | High | Draft | Open |
| [VER-02](#ver-02-release-identifiers) | Versioning | Release identifiers | High | Draft | Open |
| [VER-03](#ver-03-changelog) | Versioning | Changelog | High | Draft | Open |
| [QA-01](#qa-01-test-traceability) | Quality Assurance | Test traceability | High | Draft | Open |
| [QA-02](#qa-02-regression-and-ci) | Quality Assurance | Regression and CI | High | Draft | Open |
| [QA-03](#qa-03-release-gate) | Quality Assurance | Release gate | High | Draft | Open |
| [QA-04](#qa-04-post-deployment-verification) | Quality Assurance | Post-deployment verification | High | Draft | Open |
| [QA-05](#qa-05-rollback) | Quality Assurance | Rollback | High | Draft | Open |
| [REL-01](#rel-01-error-handling) | Reliability | Error handling | High | Draft | Open |
| [REL-02](#rel-02-backup-and-restore) | Reliability | Backup and restore | High | Draft | Open |
| [PERF-01](#perf-01-web-performance) | Performance | Web performance | Medium | Draft | Open |
| [FUN-01](#fun-01-create-record) | Functional example | Create record | High | Draft | Open |
| [FUN-02](#fun-02-edit-record) | Functional example | Edit record | High | Draft | Open |

## Security

### SEC-01: Authentication

> As a user, I want to authenticate securely so that I can protect my account

- **Beschreibung:** Secure sign-in and session creation
- **Voraussetzungen:** Registered account; authentication enabled
- **Akzeptanzkriterien:**
  - Valid credentials create a session
  - invalid credentials return a generic error
  - after 5 failures per account within 15 minutes apply a temporary 15-minute throttle
  - no passwords in logs
- **Nachbedingungen:** Authenticated session exists only after successful verification
- **Kommentar:** Example thresholds; adapt to risk

### SEC-02: Authorization

> As a data owner, I want to restrict access to my records so that I can prevent unauthorized disclosure

- **Beschreibung:** Server-side authorization for every protected operation
- **Voraussetzungen:** Two test accounts with different ownership; protected API available
- **Akzeptanzkriterien:**
  - Unauthenticated requests return 401
  - unauthorized requests return 403 or non-disclosing 404
  - changing record IDs never exposes another account's data
  - test read, write and delete
- **Nachbedingungen:** Unauthorized requests leave data unchanged
- **Kommentar:** Apply least privilege and deny by default

### SEC-03: Session lifecycle

> As a user, I want to end my session securely so that I can prevent reuse of my access

- **Beschreibung:** Session expiry and logout
- **Voraussetzungen:** Authenticated session exists
- **Akzeptanzkriterien:**
  - Logout invalidates the session or refresh token
  - replay fails
  - idle timeout is 30 minutes for sensitive sessions
  - expired sessions require reauthentication
- **Nachbedingungen:** Session invalidated; protected UI cleared
- **Kommentar:** Adapt timeout and token architecture

### SEC-04: Input validation

> As a operator, I want to validate untrusted input so that I can prevent injection and corrupt data

- **Beschreibung:** Server-side schema validation and safe output encoding
- **Voraussetzungen:** API and input forms available
- **Akzeptanzkriterien:**
  - Invalid types and oversized input return controlled 4xx errors
  - SQL injection test does not alter query behavior
  - script payload renders as inert text
  - rejected input creates no record
- **Nachbedingungen:** Only validated data persisted
- **Kommentar:** OWASP ASVS reference

### SEC-05: Secrets and transport

> As a operator, I want to protect credentials and traffic so that I can prevent secret exposure

- **Beschreibung:** Secure transport and secret management
- **Voraussetzungen:** Deployment and repository available
- **Akzeptanzkriterien:**
  - Production uses HTTPS with valid certificate
  - no secrets in repository, client bundle or logs
  - secret scan passes
  - exposed test secret can be rotated
- **Nachbedingungen:** Secrets remain server-side; encrypted transport active
- **Kommentar:** Use managed secret storage

### SEC-06: Dependencies

> As a maintainer, I want to identify vulnerable dependencies so that I can reduce supply-chain risk

- **Beschreibung:** Automated dependency scanning
- **Voraussetzungen:** Dependency manifest and lockfile available
- **Akzeptanzkriterien:**
  - CI scans dependencies on each release
  - unresolved critical or high exploitable findings block release
  - exceptions require documented risk approval and expiry
- **Nachbedingungen:** Scan report attached to release
- **Kommentar:** <https://owasp.org/www-project-application-security-verification-standard/>

### SEC-07: Abuse protection

> As a operator, I want to limit abusive requests so that I can maintain service availability

- **Beschreibung:** Rate limits for sensitive endpoints
- **Voraussetzungen:** Test endpoint and load client available
- **Akzeptanzkriterien:**
  - Configured limit is enforced
  - excess requests return 429 and retry guidance
  - normal traffic below limit succeeds
  - limits cannot be bypassed by changing client-side state
- **Nachbedingungen:** Service remains available; abuse event recorded
- **Kommentar:** Set endpoint-specific limits before approval

## Privacy

### PRI-01: Data lifecycle

> As a user, I want to control my personal data so that I can reduce unnecessary exposure

- **Beschreibung:** Data inventory and retention controls
- **Voraussetzungen:** Personal data processed; retention policy defined
- **Akzeptanzkriterien:**
  - Each data field has purpose and retention period
  - authorized deletion request removes or lawfully restricts data
  - expired records are purged by scheduled job
  - backup exceptions documented
- **Nachbedingungen:** Deletion outcome recorded without retaining unnecessary content
- **Kommentar:** Assess applicable Swiss FADP and GDPR obligations

## Responsive UX

### UX-01: Viewport layout

> As a user, I want to use the application on different screens so that I can complete tasks on any supported device

- **Beschreibung:** Responsive layout for web UI
- **Voraussetzungen:** Representative pages and test devices available
- **Akzeptanzkriterien:**
  - Test at 320, 375, 768, 1024 and 1440 CSS px
  - no clipped controls or unintended horizontal scrolling
  - primary actions remain reachable
  - intentional two-dimensional content documented
- **Nachbedingungen:** Layout adapts without losing functionality
- **Kommentar:** Example viewport matrix

### UX-02: Touch interaction

> As a mobile user, I want to operate controls by touch so that I can avoid accidental actions

- **Beschreibung:** Touch-friendly navigation and forms
- **Voraussetzungen:** Touch device or emulator available
- **Akzeptanzkriterien:**
  - Primary touch targets at least 44 by 44 CSS px as project target
  - no essential hover-only action
  - virtual keyboard does not hide active field or submit action
- **Nachbedingungen:** Core flows usable by touch
- **Kommentar:** 44 px is a project target, not WCAG AA minimum

### UX-03: Browser compatibility

> As a user, I want to use a supported browser so that I can avoid platform-specific failures

- **Beschreibung:** Cross-browser compatibility
- **Voraussetzungen:** Supported browser matrix documented
- **Akzeptanzkriterien:**
  - Core flows pass on current Chrome, Firefox, Edge and Safari plus iOS Safari and Android Chrome
  - unsupported features have fallback or clear notice
- **Nachbedingungen:** Compatibility evidence recorded
- **Kommentar:** Adapt matrix to project audience

## Accessibility

### A11Y-01: Conformance scope

> As a user with a disability, I want to access all core functionality so that I can participate independently

- **Beschreibung:** Target WCAG 2.2 AA for web content
- **Voraussetzungen:** Pages, states and complete processes inventoried
- **Akzeptanzkriterien:**
  - All applicable level A and AA criteria assessed
  - automated and manual checks documented
  - no unresolved applicable failures for a conformance claim
- **Nachbedingungen:** Accessibility report records scope and results
- **Kommentar:** <https://www.w3.org/TR/WCAG22/> ; examples below are not exhaustive

### A11Y-02: Keyboard and focus

> As a keyboard user, I want to navigate without a pointer so that I can complete all workflows

- **Beschreibung:** Keyboard operation and visible focus
- **Voraussetzungen:** Interactive UI available
- **Akzeptanzkriterien:**
  - All functionality operable by keyboard except essential path-based input
  - logical focus order
  - no keyboard trap
  - visible focus not entirely obscured
  - dialogs restore focus on close
- **Nachbedingungen:** Keyboard workflow completes without pointer
- **Kommentar:** WCAG 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11

### A11Y-03: Contrast and color

> As a user with low vision, I want to distinguish text and controls so that I can read and operate the UI

- **Beschreibung:** Contrast and non-color cues
- **Voraussetzungen:** Final design tokens and UI states available
- **Akzeptanzkriterien:**
  - Normal text contrast at least 4.5:1
  - large text at least 3:1
  - required non-text UI indicators at least 3:1
  - information not conveyed by color alone
  - applicable exceptions documented
- **Nachbedingungen:** Contrast results recorded
- **Kommentar:** WCAG 1.4.1, 1.4.3, 1.4.11

### A11Y-04: Semantics and labels

> As a screen reader user, I want to understand interface structure so that I can navigate and act independently

- **Beschreibung:** Accessible names and semantic structure
- **Voraussetzungen:** Rendered UI and screen reader available
- **Akzeptanzkriterien:**
  - Controls expose correct name, role and value
  - form fields have associated labels
  - meaningful images have text alternatives
  - decorative images ignored
  - headings and landmarks reflect structure
- **Nachbedingungen:** Assistive technology exposes meaningful UI
- **Kommentar:** WCAG 1.1.1, 1.3.1, 4.1.2

### A11Y-05: Zoom and reflow

> As a user with low vision, I want to enlarge content so that I can read without losing functionality

- **Beschreibung:** Text resizing and reflow
- **Voraussetzungen:** Representative pages available
- **Akzeptanzkriterien:**
  - Text resizes to 200% without loss
  - at 320 CSS px width content reflows without two-dimensional scrolling except permitted content
  - WCAG text-spacing overrides cause no clipping or loss
- **Nachbedingungen:** Content remains readable and operable
- **Kommentar:** WCAG 1.4.4, 1.4.10, 1.4.12

### A11Y-06: Forms and errors

> As a user, I want to understand validation errors so that I can correct input independently

- **Beschreibung:** Accessible form feedback
- **Voraussetzungen:** Forms and invalid test data available
- **Akzeptanzkriterien:**
  - Errors identify affected fields in text
  - correction suggestions provided when known and safe
  - status messages announced without moving focus unnecessarily
  - labels and instructions available before entry
- **Nachbedingungen:** Invalid data rejected; accessible feedback shown
- **Kommentar:** WCAG 3.3.1, 3.3.2, 3.3.3, 4.1.3

### A11Y-07: Target size and alternatives

> As a user with limited dexterity, I want to activate controls without precise gestures so that I can operate the interface

- **Beschreibung:** Accessible pointer interactions
- **Voraussetzungen:** Interactive controls available
- **Akzeptanzkriterien:**
  - Pointer targets meet 24 by 24 CSS px or documented WCAG exceptions
  - dragging has a single-pointer alternative unless essential
  - multipoint gestures have alternatives unless essential
- **Nachbedingungen:** Controls operable through accessible alternatives
- **Kommentar:** WCAG 2.5.1, 2.5.7, 2.5.8

### A11Y-08: Media and authentication

> As a user, I want to access media and sign in without unnecessary barriers so that I can use relevant content and features

- **Beschreibung:** Accessible media and authentication where applicable
- **Voraussetzungen:** Media or authentication present
- **Akzeptanzkriterien:**
  - Prerecorded synchronized media has captions and required audio description
  - authentication does not require cognitive function tests unless permitted alternative or exception exists
  - password managers and paste supported
- **Nachbedingungen:** Applicable media and login checks pass
- **Kommentar:** WCAG 1.2.2, 1.2.5, 3.3.8; assess remaining criteria separately

## Documentation

### DOC-01: Project README

> As a developer, I want to set up the project from scratch so that I can contribute reproducibly

- **Beschreibung:** README with prerequisites and setup
- **Voraussetzungen:** Repository and clean environment available
- **Akzeptanzkriterien:**
  - README lists runtime versions, install, configuration, test and start commands
  - sample environment file contains no secrets
  - another team member completes setup using instructions alone
- **Nachbedingungen:** Reproducible local environment verified
- **Kommentar:** Update with every relevant change

### DOC-02: Architecture and API

> As a maintainer, I want to understand system boundaries so that I can change software safely

- **Beschreibung:** Architecture, data model and interface documentation
- **Voraussetzungen:** System components identified
- **Akzeptanzkriterien:**
  - Diagram shows components, trust boundaries and data flows
  - API contracts document auth, inputs, outputs and errors
  - schema and migrations documented
  - docs match released implementation
- **Nachbedingungen:** Versioned documentation available
- **Kommentar:** Use OpenAPI where applicable

### DOC-03: Operations and user guide

> As a operator, I want to operate and troubleshoot the application so that I can recover from incidents

- **Beschreibung:** Runbook and user guidance
- **Voraussetzungen:** Deployment workflow available
- **Akzeptanzkriterien:**
  - Runbook covers deployment, rollback, logs, backup and incident contacts
  - user guide covers core workflows
  - another team member verifies instructions
- **Nachbedingungen:** Operational knowledge available to team
- **Kommentar:** No production secrets in documentation

## Versioning

### VER-01: Source control

> As a developer, I want to track changes in Git so that I can maintain traceability

- **Beschreibung:** Repository and review workflow
- **Voraussetzungen:** Git repository available
- **Akzeptanzkriterien:**
  - Each change has a descriptive commit
  - main branch protected from unreviewed changes
  - merge requires passing CI and one review where team size permits
  - secrets excluded
- **Nachbedingungen:** Approved changes traceable to commits
- **Kommentar:** For solo projects document self-review evidence

### VER-02: Release identifiers

> As a maintainer, I want to identify every deployed version so that I can reproduce and compare releases

- **Beschreibung:** Semantic versioning and release tags
- **Voraussetzungen:** Release artifact built from Git
- **Akzeptanzkriterien:**
  - Version follows MAJOR.MINOR.PATCH with optional prerelease suffix
  - tag identifies exact commit
  - artifact and deployed version match
  - released tags not reused
- **Nachbedingungen:** Unique release traceable to source
- **Kommentar:** <https://semver.org/>

### VER-03: Changelog

> As a user, I want to understand release changes so that I can anticipate new behavior

- **Beschreibung:** Versioned release notes
- **Voraussetzungen:** Release candidate and change list available
- **Akzeptanzkriterien:**
  - Changelog lists version, date, changes, fixes, breaking changes and migration notes where relevant
  - links to requirement IDs or issues
- **Nachbedingungen:** Release notes stored with version
- **Kommentar:** Update before release approval

## Quality Assurance

### QA-01: Test traceability

> As a tester, I want to map tests to requirements so that I can verify acceptance criteria

- **Beschreibung:** Requirement-based test cases
- **Voraussetzungen:** Approved requirements and candidate build available
- **Akzeptanzkriterien:**
  - Every in-scope High requirement has test evidence
  - each acceptance criterion mapped to a test or documented inspection
  - positive, negative and boundary cases included
- **Nachbedingungen:** Traceable test results available
- **Kommentar:** QAM = measurable acceptance criteria

### QA-02: Regression and CI

> As a developer, I want to run repeatable tests for every release so that I can prevent regressions

- **Beschreibung:** Automated build and regression pipeline
- **Voraussetzungen:** Candidate commit and test environment available
- **Akzeptanzkriterien:**
  - Every release runs build, lint, unit, integration and critical end-to-end tests as applicable
  - failures block promotion
  - skipped tests documented and approved
- **Nachbedingungen:** CI evidence linked to exact commit
- **Kommentar:** No arbitrary coverage percentage substitutes for risk-based tests

### QA-03: Release gate

> As a release owner, I want to approve only verified builds so that I can avoid unsafe deployments

- **Beschreibung:** Pre-deployment quality gate
- **Voraussetzungen:** Versioned candidate in staging; test results available
- **Akzeptanzkriterien:**
  - Functional, security, accessibility, responsive and performance checks completed for applicable scope
  - zero unresolved critical or high release-blocking defects
  - lower-risk exceptions documented with owner and expiry
  - approval recorded
- **Nachbedingungen:** Approved artifact eligible for production
- **Kommentar:** Run for every production deployment

### QA-04: Post-deployment verification

> As a operator, I want to verify production after deployment so that I can detect release failures quickly

- **Beschreibung:** Smoke tests and monitoring
- **Voraussetzungen:** Approved release deployed
- **Akzeptanzkriterien:**
  - Within 15 minutes verify health endpoint, core workflows and version
  - compare error rate to agreed baseline
  - failed critical smoke test triggers incident and rollback decision
- **Nachbedingungen:** Release marked verified or failed
- **Kommentar:** Example 15-minute target

### QA-05: Rollback

> As a operator, I want to restore a safe version so that I can minimize downtime and data loss

- **Beschreibung:** Rollback and migration recovery
- **Voraussetzungen:** Previous artifact and recovery plan available
- **Akzeptanzkriterien:**
  - Rollback rehearsed in staging
  - incompatible migrations have tested forward recovery or restore plan
  - production rollback restores critical flows within agreed RTO
  - data integrity verified
- **Nachbedingungen:** Recovery outcome and incident recorded
- **Kommentar:** Define RTO and RPO before release

## Reliability

### REL-01: Error handling

> As a user, I want to recover from service failures so that I can avoid losing work

- **Beschreibung:** Controlled errors and safe retries
- **Voraussetzungen:** Network and server failures can be simulated
- **Akzeptanzkriterien:**
  - Timeout or 5xx shows actionable message without stack trace
  - safe retry does not duplicate writes
  - unsaved input retained where safe
  - logs contain correlation ID without secrets
- **Nachbedingungen:** No unintended duplicate or partial transaction
- **Kommentar:** Test offline and interrupted requests

### REL-02: Backup and restore

> As a operator, I want to restore persistent data so that I can recover from data loss

- **Beschreibung:** Backup policy and recovery test
- **Voraussetzungen:** Persistent data and backup environment available
- **Akzeptanzkriterien:**
  - Backup frequency meets agreed RPO
  - restore test meets agreed RTO
  - restored records checked for integrity
  - backup access restricted
- **Nachbedingungen:** Recovery evidence recorded
- **Kommentar:** Example RPO 24h and RTO 4h; adapt

## Performance

### PERF-01: Web performance

> As a user, I want to load key pages quickly so that I can complete tasks efficiently

- **Beschreibung:** Measurable performance budget
- **Voraussetzungen:** Representative pages and mobile test profile defined
- **Akzeptanzkriterien:**
  - Target LCP at most 2.5s, INP at most 200ms and CLS at most 0.1 at 75th percentile when field data available
  - prelaunch lab checks documented separately
  - regressions reviewed
- **Nachbedingungen:** Performance evidence stored with release
- **Kommentar:** <https://web.dev/articles/vitals>

## Functional example

### FUN-01: Create record

> As a user, I want to create a record so that I can save information for later use

- **Beschreibung:** Generic create workflow
- **Voraussetzungen:** Authenticated user; create permission; form available
- **Akzeptanzkriterien:**
  - Required fields validated server-side
  - valid submission creates exactly one record
  - duplicate submission does not create duplicates
  - failed submission shows error and retains safe input
- **Nachbedingungen:** Record persisted and confirmation displayed
- **Kommentar:** Replace record with project-specific entity

### FUN-02: Edit record

> As a user, I want to edit my record so that I can keep information current

- **Beschreibung:** Generic update workflow
- **Voraussetzungen:** Existing record; update permission
- **Akzeptanzkriterien:**
  - Valid changes persist
  - invalid changes rejected
  - unauthorized update denied
  - concurrent update conflict handled without silent overwrite
- **Nachbedingungen:** Updated record visible; original retained on failure
- **Kommentar:** Adapt concurrency strategy
