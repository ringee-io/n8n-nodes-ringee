# Give your n8n AI Agent an approved Ringee phone call tool

> Unmerged correction candidate; production and prior validation remain at their recorded hashes. Calling candidates refuse queue-enabled Ringee Cloud before submission. Review the correction notes and activation blockers below.

Let an internal AI assistant use native Ringee tools for a single pre-approved phone call and retrieve its result.

[Download workflow JSON](workflow.json) · [Example input](example-input.json) · [Workflow graph](workflow.svg) · [Distribution and QA](../../../docs/distribution/README.md)

## Business problem and audience

Let an internal AI assistant use native Ringee tools for a single pre-approved phone call and retrieve its result.

For AI automation agencies, agent developers and internal operations teams.

## How it works

An authenticated staff request carries a persistent authorization ID and an approved target. Deterministic gates run before the native AI Agent. Its Ringee Start Call tool has a fixed phone, selected voice agent and stable key. A subsequent public agent-call list read matches that exact external key, withdraws queued work and waits for the actual result.

Expected outcome: An assistant that can make the approved call, explain its call ID and look up supported conversation results.

## Requirements and credentials

- Install n8n-nodes-ringee@0.1.2 from the verified n8n editor listing on Cloud, or Settings → Community nodes on compatible self-hosted n8n.
- Create a Ringee account and a workspace Custom Integration. Keep its API key and, for Ringee Trigger, Signing Secret in an n8n Ringee API credential.
- Prepare dedicated demonstration resources and retention settings. All service destinations must be configured before activation.
- A Ringee Organization with credits, an eligible caller number and a voice agent configured in Ringee; no agent management API operation is required.
- Recipient permission evidence, a current suppression check, explicit do-not-call state, an IANA recipient timezone, and a persistent source record ID.

Credentials: Ringee API; Google Sheets OAuth2; Slack OAuth2; n8n HTTP Header Auth for the intake webhook; Chat-model API credential. The export contains no credential references. Select credentials on every applicable node, including error/status readers and the separate trigger branches.

## Install and configure

1. Import workflow.json as a new, inactive workflow. Connect every credential and choose your external resources.
2. Read the overview and section notes, and configure the Configuration node. Keep callsEnabled false until a controlled acceptance test is authorized.
3. Set a unique clientNamespace, select the voice agent in Start authorized call / Approved phone call tool, and map that agent’s actual variable fields.
4. Map input fields exactly as example-input.json. Consent, authorization and suppression evidence come from the trusted source; never from the language model.
5. Verify the destination record and every held/error branch using dedicated demonstration resources before activation.

Only a trusted internal approval system may send approved=true with a persistent authorizationId. A customer or model cannot grant that approval. The native AI Agent has a selectable chat model and direct Ringee Tool connections. Its billable target, voice agent and idempotency key are fixed outside $fromAI. Read tools discover contacts, agents, caller numbers and a known call result. Example operator request: “Call the pre-approved contact about their requested appointment, once, and return the call ID.” The assistant call ID is reconciled against the selected voice agent’s recent calls using metadata.external_id equal to the persistent approval key. Select the same voice agent in the tool and in Find calls for the approved voice agent. A missing or ambiguous match stops for manual reconciliation. The workflow then withdraws a queued call and reads its result with bounded waits, just like the deterministic calling templates. It never trusts a model-written call ID for cancellation.

Configuration values: callsEnabled=false prevents every outbound call by default; clientNamespace must be unique per client and unchanged for retries; maxCallsPerRun defaults to 1 and has a hard cap of 5; startHour/endHour define a same-day local window; callingDays uses ISO weekday numbers 1–7. Every source row must explicitly supply authorized, consent, consentRecordedAt, suppressionChecked, doNotCall, attemptCount, timezone and recordId. Missing evidence fails closed. Use the IANA zone where the recipient is located; the workflow never infers it from a phone country code.



## Sheets and example data

- **Save actual call result**: `recordId`, `callKey`, `call_id`, `status`, `outcome`, `summary`, `sentiment`, `route`, `attemptCount`.

For any input or permission sheet, use the exact fields in example-input.json as column headers. Source record IDs must be unique. Select the result tab deliberately: qualification/booking/controlled-sheet workflows use their input queue for call results; callback permissions must be kept in a separate tab so result writes cannot erase permission evidence. Results and tasks tabs must not share a schema.

The examples deliberately set consent and authorization to false. Their phone numbers are fictional; a successful import is not permission to call. Test representative inputs with a local mock first, then an expressly authorized number you control.

## Expected output and routing

Business result includes recordId, call_id, status, outcome, summary, sentiment, extracted_data, analysisReady, route and needsAttention. A missing result is not success. Supported final statuses include completed, no_answer, busy, voicemail, failed, cancelled and expired. Nonfinal or missing analysis produces a manual-review state.

## Failure handling and operational limits

Fail closed on missing eligibility evidence or calling hours. Default one call per execution, hard cap five, one record at a time. A queued call is immediately withdrawn rather than allowed to drift outside the calling window. Two bounded result reads follow; unresolved or delayed analysis is recorded for manual review. No automatic redial and no retryOnFail on any paid operation. Ringee enforces DNC, financial, concurrency and provider capacity gates.

A serial loop limits work inside one execution; concurrent executions still rely on Ringee’s server gates. maxCallsPerRun is a count cap, not a currency budget. The API does not expose a hard spending-budget operation or public DNC lookup. Check authoritative source suppression state and Ringee DNC protection; set an appropriate workspace credit balance and monitor usage. Do not clear call keys or change record IDs to bypass a refusal.

Ringee Trigger authenticates the exact raw body using HMAC and checks timestamp freshness. Its event cache and native Remove Duplicates history are bounded, best-effort deduplication, not an atomic exactly-once delivery guarantee. Sheets and CRM contact writes use stable upserts. Slack notifications can repeat after a crash or history eviction; do not trigger additional paid work from those notifications. An output failure stops remaining batch work and exposes a failed execution for reconciliation.

## Troubleshooting

- **No call:** inspect Held for manual review and holdReasons, then check configuration, permission timestamps, local hours, attemptCount, selected agent, credits and Ringee’s rejection.
- **Unknown node:** install the verified Ringee package and use a supported n8n release. Self-hosted AI tools require community tool usage enabled.
- **Blank dropdown:** test the matching credential, select the correct workspace and refresh the list. Never paste production IDs into a public export.
- **Trigger rejected:** configure the Signing Secret in the Ringee credential, use the Production URL, enable the named events and check server clocks. Do not disable signature verification.
- **No AI analysis/transcript:** inspect the call in Ringee; the workflow labels missing data after bounded waits. Reconcile that call, rather than starting a replacement.
- **CRM/schema error:** create the documented properties/columns, refresh the resource mapper and select the correct tab. A failed destination does not undo an accepted call.
- **Repeated notification:** reconcile by call ID; notification delivery is not exactly once.

## Compatibility and QA

Target: n8n 2.49.7, published n8n-nodes-ringee 0.1.2 and its generated native AI Tool variant. Built-in integrations only; no additional community packages. This exact export successfully imported into n8n Cloud. Existing local/mock execution evidence is retained; connected services remain untested live as listed below. Do not infer compatibility with every older or newer n8n release.

Imported into real n8n: true; real definitions checked: true; published Ringee executed with mock API: true; live third-party end-to-end: false. See the current [QA report](../../../docs/distribution/qa-report.md) for evidence and limitations.

Setup estimate: **35–60 minutes**. Planning estimate for an already approved Ringee account and existing service credentials; not a timed live-account setup.

## Documentation and next step

[Ringee integration setup](https://ringee.io/integrations/n8n) · [Public API](https://docs.ringee.io/api/overview) · [Events and results](https://github.com/ringee-io/n8n-nodes-ringee/blob/main/docs/events-and-results.md) · [Idempotency](https://github.com/ringee-io/n8n-nodes-ringee/blob/main/docs/idempotency.md).

[Create your Ringee account and configure a first authorized test](https://ringee.io/integrations/n8n?utm_source=n8n&utm_medium=template&utm_campaign=ringee_workflows&utm_content=05-ai-agent-phone-tool).

## Publication review and live-test limits

Core outcome: Let a native n8n AI Agent use a Ringee phone tool for an already approved fixed recipient and call identity.

The workflow JSON is unchanged from its recorded local validation and successful native Cloud import. External operations not live-tested: Live OpenAI/model-provider credentials, tool invocation and selected model behavior; Production authenticated intake; Sheets result upsert, Slack post and fresh telephone lifecycle.

- Recipient, agent and idempotency key stay outside model control. A model response cannot grant consent or change the approved billable target. Destructive operations are not tools.
- Use the documented n8n 2.49.7/Ringee 0.1.2 native generated Tool variant. Configure a tool-capable chat model; self-hosted community-tool usage must be enabled where required.

This is not a complete live end-to-end test claim. Configure required services and retained outputs using native credentials; no additional demonstration connection or call was performed for this release. Official n8n submission is prepared but held until n8n resolves its catalog issue. [Full risk review](../../../docs/distribution/template-risks.md#05-ai-agent-phone-tool).

## Unmerged safety correction candidate — 4 December 2026

The export in this PR is a reviewed correction candidate. Production publication and prior mock/Cloud-import evidence refer to the hashes recorded before this revision. This revision has not been deployed, submitted or approved by n8n; complete connected-service acceptance before activation. See the [current audit](../../../docs/release-audit-2026-12-04.md).

Calling requires **Ringee Cloud with queuedCalls explicitly false**. The added read-only policy check uses the same Ringee API credential and refuses queue-enabled or unknown deployments before Start Call. Published node 0.1.2 cannot attach a recipient-window dispatch deadline; immediate cancellation is not a replacement for that guarantee. Set the Ringee credential Base URL to https://api.ringee.io. Do not activate this candidate against a queue-enabled server.

Use numeric attemptCount=0 or the explicit string "0". Client namespaces may contain letters, digits, underscore, dot and hyphen; colon is refused without rewriting existing valid call keys. Never migrate in-flight work or change accepted call keys; reconcile old accepted calls before importing a replacement workflow.

Result IDs are never chosen by the model. Both model success and failure reconcile the exact persistent approval key. The authenticated intake returns the accepted authorization ID, call ID and status; completion still arrives later.

All Sheets writes use literal RAW cell values. Server-side append avoids competing new records selecting the same row, but does not establish exactly-once task insertion. Preserve separate schemas for source queues, result observations and Tasks.
