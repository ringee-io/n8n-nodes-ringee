# Technical compatibility matrix

Validated locally on **n8n 2.49.7**, Node.js **24.21.0**, with the actual published **n8n-nodes-ringee 0.1.2**. This is a tested baseline, not a claim about every n8n version or the current Cloud runtime. Ringee is verified and installable on Cloud; all twelve Cloud imports passed, and the first template’s production read/result-mapping execution passed; full connected-service acceptance remains pending.

Published package evidence: [npm](https://www.npmjs.com/package/n8n-nodes-ringee), [registry tarball](https://registry.npmjs.org/n8n-nodes-ringee/-/n8n-nodes-ringee-0.1.2.tgz), gitHead `8df3f2e61c917d528ea5f17019574d34f00101da`. Registry integrity: `sha512-asQMWfvEXpU98HidngbG4uXX6CjlG6hFRmaBZnVjP4PPevFOVWuUx65dm3HGNFXmbCX2WDv7K+sPx90TJ8H+0A==`. No new package release is required.

## Per-template integration coverage

| Candidate | Native services | Ringee operations/events | Actual service acceptance |
| --- | --- | --- | --- |
| [Automatically confirm Google Calendar appointments with Ringee AI phone calls](../../workflows/commercial/01-appointment-confirmation/README.md) | Ringee, Google Calendar, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Qualify new leads with Ringee AI voice calls and Google Sheets](../../workflows/commercial/02-lead-qualification/README.md) | Ringee, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Call new inbound leads instantly with Ringee AI and HubSpot](../../workflows/commercial/03-instant-inbound-leads/README.md) | Ringee, Authenticated webhook, HubSpot, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Recover missed inbound calls with authorized Ringee AI callbacks](../../workflows/commercial/04-missed-call-recovery/README.md) | Ringee, Ringee Trigger, Google Sheets, Slack | Ringee Trigger: call.missed; Call: Get; Contact: Get Many; Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Give your n8n AI Agent an approved Ringee phone call tool](../../workflows/commercial/05-ai-agent-phone-tool/README.md) | Ringee, Authenticated webhook, n8n AI Agent, OpenAI-compatible chat model, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call (native AI Tool); Contact: Get Many (native AI Tool); AI Voice Agent: Get Many (native AI Tool); Phone Number: Get Many (native AI Tool); AI Voice Agent: Get Call Result (native AI Tool); AI Voice Agent: Get Many Calls; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Automate authorized HubSpot sales follow-up calls with Ringee](../../workflows/commercial/06-crm-sales-follow-up/README.md) | Ringee, Authenticated webhook, HubSpot, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Summarize Ringee phone calls and update HubSpot automatically](../../workflows/commercial/07-call-summary-to-crm/README.md) | Ringee, Ringee Trigger, HubSpot, Google Sheets, Slack | Ringee Trigger: call.completed, recording.ready; Call: Get | Pending; service nodes replaced by fixtures in local execution |
| [Connect your Ringee AI receptionist to Slack and HubSpot](../../workflows/commercial/08-ai-receptionist-handoff/README.md) | Ringee, Ringee Trigger, HubSpot, Google Sheets, Slack | Ringee Trigger: call.completed; Call: Get | Pending; service nodes replaced by fixtures in local execution |
| [Book appointments through Ringee AI calls and sync the booking log](../../workflows/commercial/09-ai-appointment-booking/README.md) | Ringee, Google Sheets, Ringee Trigger, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result; Ringee Trigger: meeting.created | Pending; service nodes replaced by fixtures in local execution |
| [Send authorized invoice reminder calls with Ringee AI and Google Sheets](../../workflows/commercial/10-authorized-payment-reminders/README.md) | Ringee, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Turn Google Sheets contacts into controlled Ringee AI call batches](../../workflows/commercial/11-controlled-sheet-calling/README.md) | Ringee, Google Sheets, Slack | Contact: Create or Update; AI Voice Agent: Start Call; AI Voice Agent: Cancel Call (queued only); AI Voice Agent: Get Call Result | Pending; service nodes replaced by fixtures in local execution |
| [Send daily or weekly Ringee sales call reports to Slack](../../workflows/commercial/12-sales-call-performance-report/README.md) | Ringee, Slack | Call: Get Many | Pending; service nodes replaced by fixtures in local execution |

## Supported output and important limits

| Area | Implementation / limit |
| --- | --- |
| Public contract | Operations in [API capability matrix](../api-capability-matrix.md). No Ringee source imports or private endpoints in exported workflows. |
| Production verification | Native production credential/capabilities, resource selectors and seven read operations passed in n8n Cloud on 3 December. Appointment result mapping passed on two genuine historical reminder calls. Calendar/Sheets/Slack destination writes and new telephone initiation remain unverified. |
| Package versus local source | Local checkout includes unpublished qualification-management changes. Templates use only published 0.1.2 operations and events. |
| Call result | status, outcome, summary, sentiment and extracted_data; call detail also exposes available transcription/recording and timestamps. Analysis can lag completion. |
| Qualification | Canonical booking outcomes route to sales_ready, callback outcomes to follow_up; unknown or missing analysis requires review. No invented score or unsupported agent-management operation. |
| Scheduling | Select and configure the booking agent and calendar inside Ringee. The inspected result serializer does not emit the appointment object mentioned in a type declaration. Use real meeting.created fields and optional externalEventId. Never create a second calendar event from an outcome. |
| Missed calls | call.missed does not guarantee direction in the event. Call Get proves inbound direction before authorization. Only recent human missed calls can pass. |
| AI Agent tool | Native AI Agent, native OpenAI model node and generated RingeeTool. Fixed approved target/agent/key; model cannot choose billable parameters. Self-hosted community AI tools must be enabled. Live model/provider acceptance is pending; local model fixture proved tool wiring. |
| Idempotency | Stable client/source call key plus Ringee server idempotency. No automatic retry after an ambiguous Start Call failure. Do not change source IDs to force a retry. |
| Queues | Queued calls are withdrawn promptly and reconciled with bounded reads. Cancellation racing with dialing produces a read/review path, never a replacement call. |
| Calling hours | Recipient IANA timezone; explicit days and same-day hours checked at intake and immediately before the billable tool. Queued dialing can race cancellation; Ringee remains responsible for server-side queue behavior. |
| Concurrency and spend | Serial within one execution, default one / hard cap five calls and pacing. Concurrent executions rely on Ringee financial, concurrency and provider-CPS gates. No workflow-global mutex or hard currency budget API is claimed. |
| Suppression | Source must explicitly attest consent, authorization and a current authoritative suppression check. Ringee also enforces its DNC protections. No public DNC query operation is available. |
| Delivery | Ringee Trigger verifies raw-body HMAC and freshness. Trigger cache and native Remove Duplicates history are bounded; Slack delivery is best effort. Stable contact, result and task upserts reduce repeated writes. |
| Phone normalization | International + or 00 input only; normalized E.164 length/shape. Local numbers are held rather than guessed. Valid formatting does not prove ownership, reachability or permission. |
| CRM | Native HubSpot contact reads and email-based upserts with documented custom text properties. Missing email skips that write. Follow-up task queues are Sheets, not native CRM engagement creation. |
| Data | Fictional examples, inactive exports, no credential refs or pinned data. Actual conversations can contain personal data; choose private destinations and appropriate access/retention. |
| Other nodes | Built-in n8n integrations plus verified Ringee only. No extra community-node dependency. |

## Native node versions in the exports

| Node type | typeVersion |
| --- | --- |
| @n8n/n8n-nodes-langchain.agent | 3.1 |
| @n8n/n8n-nodes-langchain.lmChatOpenAi | 1.3 |
| n8n-nodes-base.code | 2 |
| n8n-nodes-base.googleCalendar | 1.3 |
| n8n-nodes-base.googleSheets | 4.7 |
| n8n-nodes-base.googleSheetsTrigger | 1 |
| n8n-nodes-base.hubspot | 2.3 |
| n8n-nodes-base.if | 2.3 |
| n8n-nodes-base.manualTrigger | 1 |
| n8n-nodes-base.noOp | 1 |
| n8n-nodes-base.removeDuplicates | 2 |
| n8n-nodes-base.scheduleTrigger | 1.3 |
| n8n-nodes-base.set | 3.5 |
| n8n-nodes-base.slack | 2.7 |
| n8n-nodes-base.splitInBatches | 3 |
| n8n-nodes-base.stickyNote | 1 |
| n8n-nodes-base.stopAndError | 1 |
| n8n-nodes-base.wait | 1.1 |
| n8n-nodes-base.webhook | 2.2 |
| n8n-nodes-ringee.ringee | 1 |
| n8n-nodes-ringee.ringeeTool | 1 |
| n8n-nodes-ringee.ringeeTrigger | 1 |

The node definitions from the real running n8n instance validated all twelve exports. Its downloaded native-node catalog is retained only in disposable QA storage; proprietary node definitions are not copied into this public repository. See [QA](qa-report.md) for exact test scope and reproduction.
