# Commercial workflow QA report

Updated **3 December 2026**. Twelve templates pass the recorded **local/mock** checks. All twelve were also imported and read back in n8n Cloud. The first template is published. Remaining-template distribution reuses this evidence with the template-specific live integration gaps disclosed; no additional connected-service runs or calls are required for preparation.

## What actually ran

| Layer                                 | Result                                                                                                                                     | Scope                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository validation                 | Passed: lint, types, **556 tests across 10 files**, build and clean package check.                                                         | Includes 50 commercial tests for gates, outputs, exports and graph wiring. Other preexisting work in this checkout is covered by the repository suite, not included in the distribution release.                                                                                                                                                                                                                                                                                |
| Official community scanner            | Passed local pre-publication security scan for package 0.1.2.                                                                              | A local scan does not create an npm release or verify post-publication provenance.                                                                                                                                                                                                                                                                                                                                                                                              |
| Native node definitions               | All twelve passed the validator against the real runtime's node catalog.                                                                   | Correct known types/versions, parameter names, resource mapping and required configuration structure. Blank destination selectors still need the user's resources.                                                                                                                                                                                                                                                                                                              |
| Clean JSON import                     | All twelve imported into actual n8n and read back with matching node counts, inactive state and no credentials.                            | A disposable localhost n8n, not a customer's environment.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Published Ringee credential/resources | Credential test, native agent/caller selectors and agent-variable resource mapper passed.                                                  | Actual published node and native editor parameter handlers, using a synthetic loopback API.                                                                                                                                                                                                                                                                                                                                                                                     |
| Native executions                     | **102 distinct template/scenario combinations** passed expected assertions.                                                                | Actual n8n execution engine and published Ringee node; mock Ringee, fixture destinations and accelerated waits. Expected error executions count as passed failure tests, not successful calls.                                                                                                                                                                                                                                                                                  |
| Additional safety checks              | Nine distinct checks passed.                                                                                                               | Five real serial batch-cap checks; repeated intake idempotency; destination failure after acceptance; real booking-event mapping; native signed/stale/duplicate webhook handling.                                                                                                                                                                                                                                                                                               |
| Website                               | All twelve local routes/downloads, canonical URLs, JSON-LD, campaign links, collection links, sitemap entries and unknown-slug 404 passed. | Disposable copy of the existing Next.js app. Download hashes equal the final workflow files. The six changed frontend source files passed Next lint without warnings and focused TypeScript checks with no imported-source diagnostics. An isolated full production build also passed with unchanged auth middleware and fonts, 95 frontend tests, lint and full frontend TypeScript checks. The first-template-only release refinement is tracked in website/qa-evidence.json. |
| Visual review                         | Appointment page reviewed on desktop and at 393 × 852.                                                                                     | Readable sections, working page layout and CTA rendering. Preview-only middleware/fonts and existing browser diagnostics limit full-production equivalence.                                                                                                                                                                                                                                                                                                                     |
| Live Ringee production API            | **Passed read-only scope**                                                                                                                 | Native credential test and seven published-node read operations completed against the authorized production organization. No billable operation ran.                                                                                                                                                                                                                                                                                                                            |
| Appointment Calendar/Sheets/Slack     | **Pending**                                                                                                                                | Only Ringee is connected in Cloud. OAuth credentials and dedicated demo destinations are required. The other eleven templates are outside the owner’s current acceptance scope.                                                                                                                                                                                                                                                                                                 |
| n8n Cloud                             | **12 imports passed; appointment partial execution passed**                                                                                | Published Ringee 0.1.2 on n8n 2.49.7. Original result-read, final-status and business-result nodes processed two historical reminder calls correctly. This is not a complete connected-service run.                                                                                                                                                                                                                                                                             |
| Real telephone calls                  | **0**                                                                                                                                      | None authorized or initiated. No customer data was written.                                                                                                                                                                                                                                                                                                                                                                                                                     |

The local runtime was **n8n 2.49.7 / Node.js 24.21.0** with the actual npm **n8n-nodes-ringee 0.1.2**, installed into that runtime through its supported community-package mechanism. The local unpublished node source was not substituted for the published package. This baseline does not claim that 2.49.7 is the latest n8n version.

## Runtime scenario coverage

The nine calling templates each exercised: successful outcome, absent consent, after-hours hold, delayed analysis, missing analysis, queued/cancelled handling, Ringee DNC rejection, queue-full rejection, lost initiation response and unavailable result reads. Callback detail failure stops before a callback. Other accepted calls are reconciled through the failure path without a second Start Call.

The summary and receptionist templates each exercised: ready analysis, delayed analysis, unavailable analysis and unavailable call-detail reads. They produced an explicit `analysis_pending` state when bounded waits ended without analysis. Neither started an outbound call.

Reporting exercised a normal period, zero calls, **205 records over three pages**, and unavailable call-list reads. Pagination aggregated all 205 records. Empty periods still produced a report. Metrics use actual timestamps, recorded duration and canonical outcomes; they do not infer sales or revenue.

The final exports were reimported and their successful paths rerun after the pre-dial time check and canvas changes. The extended failure cases use the same generated business logic. Sanitized per-case coverage and final workflow hashes are in [qa-evidence.json](qa-evidence.json); private execution dumps and local credentials are not included in this repository.

## Safety evidence

- Seven eligible input rows produced **five** mock calls in each of appointment, qualification, booking, invoice and controlled-sheet workflows. Processing remained serial within the execution.
- Executing the same intake twice used the original stable call key and produced one mock call in total.
- A destination write failure after accepted initiation left one accepted mock call and an error requiring reconciliation. It did not redial.
- A synthetic genuine `meeting.created` event synchronized its meeting ID/time into the booking log without creating a second calendar event.
- The real published Ringee Trigger registered its test webhook against the local fixture. Invalid HMAC and stale timestamps returned **401**; a valid event and its duplicate returned **200**. The duplicate caused **one total downstream detail read**. The fixture was deactivated afterwards.
- Unit tests cover normalized international numbers, invalid zones/hours, DNC/source permission, future consent timestamps, stable identities, callback loop gates, invoice eligibility, final dial-time rechecking, canonical output classification and the absence of model-controlled billable tool parameters.

The API fixture uses the repository's mock contract. Mock results demonstrate behavior under that contract; they cannot prove every current production response. Waiting nodes were accelerated from minutes to fractions of a second, so elapsed-time behavior and actual asynchronous production delivery still need a controlled acceptance run. Native trigger and dedupe history are bounded rather than an exactly-once guarantee. Ringee's financial, concurrency and provider-CPS gates were not stress-tested on production.

## Reproduce safely

Use an **empty disposable** n8n instance. These helpers create local test credentials and inactive fixture workflows. Never point them at a production n8n database. The helper target is fixed to `127.0.0.1:5692`; Ringee and model transports are forced to loopback fixtures.

```sh
export RINGEE_QA_DIRECTORY=/absolute/path/to/an/empty/disposable-directory
export RINGEE_QA_DISPOSABLE=1
mkdir -p "$RINGEE_QA_DIRECTORY/runtime" "$RINGEE_QA_DIRECTORY/n8n"
npm install --prefix "$RINGEE_QA_DIRECTORY/runtime" n8n@2.49.7
```

Start its runtime in a separate terminal:

```sh
N8N_USER_FOLDER="$RINGEE_QA_DIRECTORY/n8n" \
N8N_PORT=5692 N8N_LISTEN_ADDRESS=127.0.0.1 N8N_HOST=localhost \
N8N_PROTOCOL=http N8N_SECURE_COOKIE=false \
N8N_DIAGNOSTICS_ENABLED=false N8N_VERSION_NOTIFICATIONS_ENABLED=false \
N8N_RUNNERS_ENABLED=false N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE=true \
node "$RINGEE_QA_DIRECTORY/runtime/node_modules/n8n/bin/n8n" start
```

Then, from this repository with its development dependencies installed:

```sh
npm run qa:commercial:setup
node scripts/validate-workflows.mjs "$RINGEE_QA_DIRECTORY/nodes.json" workflows/commercial/*/workflow.json
npm run qa:commercial -- --p0 --extended
npm run qa:commercial -- --p1 --extended
npm run qa:commercial -- --read-errors
npm run qa:commercial -- --edges
node scripts/build-commercial-workflows.mjs --check
node scripts/build-workflow-diagrams.mjs --check
npm run validate
npx @n8n/scan-community-package .
```

Do not run two QA harness processes simultaneously. Setup stores a randomly generated **local-only** owner password in a mode-0600 file inside the disposable directory. It is not exported or printed. The downloaded native-node definition catalog stays there too. The fixtures call only the local Ringee/model servers; all phone data is fictional.

## Historical connected-account acceptance plan (not a current publication gate)

The following plan is retained for future separately authorized live validation. The current commercial distribution task reuses completed evidence, discloses untested external integrations and requires final merge/deploy authorization. Do not execute this plan or initiate calls for this release.

1. Import the exact clean file into a fresh workflow on the intended n8n version. Install published Ringee and select credentials on every action, trigger, tool and fallback reader. Test the credential and each resource selector using an authorized demonstration organization. Read current production capabilities and existing demo calls before any billable test.
2. Create dedicated Calendar/Sheets/Slack/HubSpot resources. Add the documented sheet columns and HubSpot text properties. Keep callback permission data in a separate tab. Verify destination writes using fictitious contacts and actual authorized accounts.
3. Keep `callsEnabled=false` and test a held record, missing fields, invalid phone/zone, after-hours input and an attempted row. Verify that no call starts. Check the authenticated intake or raw-body signed trigger on its real production webhook URL.
4. Obtain explicit approval for a bounded real call to a number controlled by the tester. Record the chosen agent/caller, actual permission, local hours and spending limit. Do not use a customer number or assume account access authorizes calls.
5. Enable one approved record. Verify the accepted call, actual asynchronous terminal state and eventual analysis, then inspect the real Calendar color, CRM properties, results/tasks rows and Slack message. Repeat the source event with the same key and verify that no second billable call occurs.
6. Use existing authorized demo records to check unrecognized outcomes and delayed/missing transcript/analysis. Validate actual inbound direction and receptionist handoff; use a genuine booking event for the booking sync. Do not manufacture a production missed-call event by contacting a real customer.
7. Verify relevant Google/CRM pagination and selected resources with real demonstration data, an empty report and the intended daily/weekly timezone. Time the setup from a new-user perspective; replace planning estimates only with measured evidence.
8. Verify the same exact export on n8n Cloud when available, with no local fixture replacements. Update the tracker and catalog only for the scopes actually completed. Review the public JSON once more for credentials, pins, production IDs and private execution history.

If any accepted call has an ambiguous result, reconcile its call ID and idempotency key before another action. Never change the key to bypass a failed test. No complete connected-service acceptance or new telephone call has been recorded. Historical production reads are documented below.

## Controlled Cloud acceptance — 3 December 2026

The owner selected Ringee Prospection and the existing n8n Cloud account. The Cloud instance runs n8n 2.49.7 with published Ringee 0.1.2 installed from the verified listing. A separate Custom Integration was created without rotating the existing N8N integration. Its API key and signing secret remain in native n8n credentials.

All twelve exact exports were imported into fresh inactive Cloud workflows and read back with matching node counts. Native credential testing reached production GET /api/v1/capabilities. Agent/caller selectors and the variable mapper populated from the authorized organization. One read-only Cloud execution completed agents, caller numbers, AI call list/result, general call list/detail and contact search successfully.

At the owner’s direction, further acceptance is limited to **01-appointment-confirmation**. The existing reminders_notifications agent exposed first_name, last_name, notification, appointment_date, appointment_time and additional_context. Sixteen genuine reminder records were read. Two existing calls with confirmed and cannot_attend outcomes were then fetched with the original Read call result node and passed through the exact Final status and analysis? and Business result nodes. Cloud returned confirmed / green color 10 and cancelled_by_customer / red color 11, both with analysis ready. A separate inspection node reported the intended colors; **no actual Calendar update, Sheet write or Slack message occurred**. Synthetic event identities were used only in that read-only helper, not represented as genuine source appointments.

This reused completed telephone records without placing another call. It does not validate new call initiation, elapsed waits or in-flight asynchronous completion in this session. No additional telephone call is needed for the pending destination-write check; a new initiation test would require separate destination, duration and price approval.

Only Ringee is connected in Cloud. The first template remains gated on Google Calendar, Google Sheets and Slack OAuth plus demonstration resources, followed by observing the real event color, result upsert and team notification. The remaining eleven retain their local QA and successful Cloud imports; no additional end-to-end testing is planned under the current owner instruction. [Sanitized evidence](live-acceptance.json) separates these scopes.

The isolated publication candidate passed its own npm run validate: lint, types, **542 tests in 9 files**, build and package check. The full working checkout passed **556 tests in 10 files**. The candidate excludes preexisting unpublished qualification code and tests; its runtime and original starter exports match published commit 8df3f2e. These completed suites were not repeated for this read-only acceptance update.

## Owner publication acceptance

On 3 December 2026 the owner accepted the existing local validation and production read-only evidence as sufficient for first-template distribution. Google Calendar colors, Sheets copies and Slack alerts are optional outputs, with exact configure-or-remove instructions in the first template guide. No new service connections, phone calls or tests of the other eleven are required. Live Calendar intake, Ringee contact write/new initiation and elapsed waits remain explicitly unverified in this session; optional external writes are also untested live. Their local/fixture coverage is retained. Publication eligibility is an owner acceptance decision and does not change any live-test flag to true.

The earlier connected-destination publication gate is superseded for the first template only. Final merge, deployment and official human-review submission still require owner authorization.

## Collection distribution preparation — 4 December 2026

The owner requested preparation of the remaining eleven for Ringee.io/GitHub using the existing 556-test workspace baseline, 102 runtime scenarios, twelve Cloud imports, documentation and website implementation. No runtime scenario, Cloud import, connected-service test or phone call was repeated. See the [per-template risk review](template-risks.md). Publication eligibility records evidence sufficient for preparation; liveServiceAcceptance and cloudExecutionValidated stay false. PR CI validates the actual release revisions; final merge/deployment authorization remains pending. All official submissions are held for the external n8n catalog investigation of #24211.
