# Connect your Ringee AI receptionist to Slack and HubSpot

> Unmerged correction candidate; production and prior validation remain at their recorded hashes. Calling candidates refuse queue-enabled Ringee Cloud before submission. Review the correction notes and activation blockers below.

Bring completed inbound receptionist conversations into the team inbox and CRM without rebuilding the voice receptionist in n8n.

[Download workflow JSON](workflow.json) · [Example input](example-input.json) · [Workflow graph](workflow.svg) · [Distribution and QA](../../../docs/distribution/README.md)

## Business problem and audience

Bring completed inbound receptionist conversations into the team inbox and CRM without rebuilding the voice receptionist in n8n.

For Reception teams, local services, clinics and client-facing agencies.

## How it works

The receptionist already running in Ringee answers the phone. n8n verifies a signed completion event, confirms inbound AI direction, retrieves delayed analysis and upserts the CRM contact when an email exists. Slack receives the call reference and outcome, with review required for incomplete analysis.

Expected outcome: A team handoff backed by the actual receptionist conversation.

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

Configure the receptionist and incoming number inside Ringee before using this workflow. n8n does not answer or stream the audio. Only inbound AI conversations pass the use-case gate. The actual summary and extractedData remain available for your team to review; this template does not assume an urgency or department schema. Customize routing only after observing your own agent’s actual output. Missing email skips CRM upsert and still reaches Slack.



Create HubSpot contact properties ringee_last_call_id, ringee_last_outcome, ringee_last_summary and ringee_last_route as text fields. The native HubSpot node updates by real contact email. Without an email it skips that write; no synthetic address is substituted.

## Sheets and example data

- **Save actual call result**: `recordId`, `callKey`, `call_id`, `status`, `outcome`, `summary`, `sentiment`, `route`, `attemptCount`.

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

[Create your Ringee account and configure a first authorized test](https://ringee.io/integrations/n8n?utm_source=n8n&utm_medium=template&utm_campaign=ringee_workflows&utm_content=08-ai-receptionist-handoff).

## Publication review and live-test limits

Core outcome: Route the actual completed inbound Ringee receptionist conversation to a team channel and CRM contact.

The workflow JSON is unchanged from its recorded local validation and successful native Cloud import. External operations not live-tested: A genuine inbound receptionist call/event and delayed analysis; HubSpot contact properties, Sheets result upsert and Slack handoff.

- The receptionist answers inside Ringee and must already be assigned to a number. This workflow coordinates records and notifications; it is not a live phone-transfer operation.
- Use supported returned fields, not an assumed department/urgency schema. Missing email skips CRM; incomplete analysis requires human review. Configure retained handoff destinations. This workflow initiates no outbound call.

This is not a complete live end-to-end test claim. Configure required services and retained outputs using native credentials; no additional demonstration connection or call was performed for this release. Official n8n submission is prepared but held until n8n resolves its catalog issue. [Full risk review](../../../docs/distribution/template-risks.md#08-ai-receptionist-handoff).

## Unmerged safety correction candidate — 4 December 2026

The export in this PR is a reviewed correction candidate. Production publication and prior mock/Cloud-import evidence refer to the hashes recorded before this revision. This revision has not been deployed, submitted or approved by n8n; complete connected-service acceptance before activation. See the [current audit](../../../docs/release-audit-2026-12-04.md).

Result observations use recordId = call ID plus ready/pending state, with sourceRecordId retaining the call ID; a delayed pending observation cannot overwrite the ready observation. Status comes from the actual call. Slack suppression is recorded after successful posting and remains bounded, best effort; concurrent delivery can repeat a notification. Configure an authoritative serialized writer before relying on ringee_last_* as chronological CRM state.

All Sheets writes use literal RAW cell values. Server-side append avoids competing new records selecting the same row, but does not establish exactly-once task insertion. Preserve separate schemas for source queues, result observations and Tasks.
