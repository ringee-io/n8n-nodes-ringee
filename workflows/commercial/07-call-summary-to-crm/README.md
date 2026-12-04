# Summarize Ringee phone calls and update HubSpot automatically

> Unmerged correction candidate; production and prior validation remain at their recorded hashes. Calling candidates refuse queue-enabled Ringee Cloud before submission. Review the correction notes and activation blockers below.

Keep actual call summaries and outcomes with the HubSpot contact and queue supported follow-ups. Available transcript text stays in Ringee and the Conversation record by default.

[Download workflow JSON](workflow.json) · [Example input](example-input.json) · [Workflow graph](workflow.svg) · [Distribution and QA](../../../docs/distribution/README.md)

## Business problem and audience

Keep actual call summaries and outcomes with the HubSpot contact and queue supported follow-ups. Available transcript text stays in Ringee and the Conversation record by default.

For Sales operations, account managers and CRM automation agencies.

## How it works

Signed completion or recording events initiate bounded call-detail reads. The workflow waits for AI analysis, labels missing transcripts, writes a record keyed by call ID and updates HubSpot only for an existing caller email. Callback outcomes create a task.

Expected outcome: Call context in the CRM and a visible queue for conversations that still need review.

## Requirements and credentials

- Install n8n-nodes-ringee@0.1.2 from the verified n8n editor listing on Cloud, or Settings → Community nodes on compatible self-hosted n8n.
- Create a Ringee account and a workspace Custom Integration. Keep its API key and, for Ringee Trigger, Signing Secret in an n8n Ringee API credential.
- Prepare dedicated demonstration resources and retention settings. All service destinations must be configured before activation.
- A publicly reachable HTTPS Ringee Trigger Production URL in the Custom Integration Outbound URL, and subscriptions matching the canvas.

Credentials: Ringee API; HubSpot OAuth2; Google Sheets OAuth2; Slack OAuth2. The export contains no credential references. Select credentials on every applicable node, including error/status readers and the separate trigger branches.

## Install and configure

1. Import workflow.json as a new, inactive workflow. Connect every credential and choose your external resources.
2. Read the overview and section notes, and configure the Configuration node. Keep callsEnabled false until a controlled acceptance test is authorized.
3. Verify the destination record and every held/error branch using dedicated demonstration resources before activation.

Subscribe to Call Completed and Recording Ready. Events may arrive before analysis or without a transcript. Two reads wait up to seven minutes; ready=false remains visible. The full detail is read using Call → Get with Simplify off. Transcript text is available in Conversation record but is not sent to Slack or copied to the CRM by default. Keep recording/transcription consent and retention policies in your own systems. Tasks are upserted into a Tasks sheet, not created as duplicate-prone CRM engagements.



Create HubSpot contact properties ringee_last_call_id, ringee_last_outcome, ringee_last_summary and ringee_last_route as text fields. The native HubSpot node updates by real contact email. Without an email it skips that write; no synthetic address is substituted.

## Sheets and example data

- **Save actual call result**: `recordId`, `callKey`, `call_id`, `status`, `outcome`, `summary`, `sentiment`, `route`, `attemptCount`.
- **Upsert follow-up task**: `taskId`, `recordId`, `status`, `dueAt`, `reason`, `call_id`.

For any input or permission sheet, use the exact fields in example-input.json as column headers. Source record IDs must be unique. Select the result tab deliberately: qualification/booking/controlled-sheet workflows use their input queue for call results; callback permissions must be kept in a separate tab so result writes cannot erase permission evidence. Results and tasks tabs must not share a schema.

The examples deliberately set consent and authorization to false. Their phone numbers are fictional; a successful import is not permission to call. Test representative inputs with a local mock first, then an expressly authorized number you control.

## Expected output and routing

Conversation/report records use only fields returned by Ringee’s public call detail/list operations. Analysis and transcript readiness are separate.

## Failure handling and operational limits

Signed Ringee events are verified by the published trigger where used. Two bounded reads label analysis and transcript availability. Destination failures retain a visible execution error; no call is placed.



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

Setup estimate: **25–45 minutes**. Planning estimate for an already approved Ringee account and existing service credentials; not a timed live-account setup.

## Documentation and next step

[Ringee integration setup](https://ringee.io/integrations/n8n) · [Public API](https://docs.ringee.io/api/overview) · [Events and results](https://github.com/ringee-io/n8n-nodes-ringee/blob/main/docs/events-and-results.md) · [Idempotency](https://github.com/ringee-io/n8n-nodes-ringee/blob/main/docs/idempotency.md).

[Create your Ringee account and configure a first authorized test](https://ringee.io/integrations/n8n?utm_source=n8n&utm_medium=template&utm_campaign=ringee_workflows&utm_content=07-call-summary-to-crm).

## Publication review and live-test limits

Core outcome: Read supported Ringee conversation results and write summary/outcome contact properties to HubSpot, with a Sheets follow-up queue.

The workflow JSON is unchanged from its recorded local validation and successful native Cloud import. External operations not live-tested: Genuine production completion/recording events for this workflow; HubSpot contact-property upsert; Sheets result/task upserts and Slack message delivery.

- Available transcript text stays in the Conversation record/Ringee; the export does not copy it to HubSpot or Slack by default. CRM summary writes are essential to the advertised CRM sync and require configuration.
- Analysis/transcripts can be missing or delayed; bounded reads retain analysis_pending. A real email is required for the CRM match. Follow-up tasks use Sheets, not duplicate-prone CRM engagements. This workflow initiates no calls.

This is not a complete live end-to-end test claim. Configure required services and retained outputs using native credentials; no additional demonstration connection or call was performed for this release. Official n8n submission is prepared but held until n8n resolves its catalog issue. [Full risk review](../../../docs/distribution/template-risks.md#07-call-summary-to-crm).

## Unmerged safety correction candidate — 4 December 2026

The export in this PR is a reviewed correction candidate. Production publication and prior mock/Cloud-import evidence refer to the hashes recorded before this revision. This revision has not been deployed, submitted or approved by n8n; complete connected-service acceptance before activation. See the [current audit](../../../docs/release-audit-2026-12-04.md).

Result observations use recordId = call ID plus ready/pending state, with sourceRecordId retaining the call ID; a delayed pending observation cannot overwrite the ready observation. Status comes from the actual call. Slack suppression is recorded after successful posting and remains bounded, best effort; concurrent delivery can repeat a notification. Configure an authoritative serialized writer before relying on ringee_last_* as chronological CRM state.

Select the same Tasks tab on Read existing follow-up task, Upsert follow-up task and Create new follow-up task. Existing task status/dueAt are not rewritten. Concurrent first-time task creation still requires atomic destination uniqueness or an authoritative serialized writer; native Sheets does not provide it.

All Sheets writes use literal RAW cell values. Server-side append avoids competing new records selecting the same row, but does not establish exactly-once task insertion. Preserve separate schemas for source queues, result observations and Tasks.
