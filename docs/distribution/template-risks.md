# Template-specific risks and untested integrations

This review reuses the existing 556-test workspace baseline, 102 local runtime scenarios, nine additional safety checks and twelve successful n8n Cloud imports. Those are distinct from live connected-service and telephone acceptance. No new calls or live integration tests were performed for this publication.

Ringee 0.1.2 stays native and unchanged. Support confirmed its verified listing; the n8n submission-catalog incident is external. #24211 is not modified or resubmitted. Website/GitHub publication can proceed after review, CI and owner authorization.

These exports keep their exact validated hashes, inactive state and empty credentials/pins. Configure every connected service and resource before activation. A CRM write, booking sync or Slack report can be essential to the named outcome; lack of a live test is disclosed rather than hidden by calling every write optional.

## 02-lead-qualification

Qualify new leads with Ringee AI voice calls and Google Sheets

**Core outcome:** Read an approved Sheets queue, make the permitted Ringee conversation and retain its actual outcome for sales handoff.

**External operations not live-tested:** Google Sheets trigger and result upsert; Slack message delivery; New live call initiation and fresh asynchronous completion.

**Required setup:** Ringee, Google Sheets, Slack. Native credentials: Ringee API, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/02-lead-qualification/README.md).

- Published Ringee 0.1.2 does not expose a direct qualification score. Routing uses actual supported outcomes, not an invented score.
- Use a unique input record ID, current source permission/suppression evidence and a recipient IANA timezone. Configure the selected result tab and Slack channel.

**Evidence retained:** exact workflow SHA-256 `4ad1e0967c8f6bb01c8a9fa4ce708a031655fddd51df6308c1344accfa7e6a0b`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 03-instant-inbound-leads

Call new inbound leads instantly with Ringee AI and HubSpot

**Core outcome:** Accept a trusted authenticated lead payload, make the permitted call and update HubSpot contact properties when a real email is present.

**External operations not live-tested:** Production authenticated-intake delivery; HubSpot contact upsert and custom properties; Google Sheets result upsert and Slack post; New live call initiation and fresh completion.

**Required setup:** Ringee, Authenticated webhook, HubSpot, Google Sheets, Slack. Native credentials: Ringee API, HubSpot OAuth2, Google Sheets OAuth2, Slack OAuth2, n8n HTTP Header Auth for the intake webhook. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/03-instant-inbound-leads/README.md).

- A webhook payload must come from a trusted form/CRM and cannot invent permission. Configure native header authentication and replace source placeholders.
- HubSpot writes contact properties, not a timeline-note engagement. Missing email skips that write. Connected destinations must be configured; failure after initiation requires reconciliation, never a replacement call.

**Evidence retained:** exact workflow SHA-256 `99e29ebd6d07894ccd5682ee316f9aafdf2f6a95bac2597098eaa9396f071274`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 04-missed-call-recovery

Recover missed inbound calls with authorized Ringee AI callbacks

**Core outcome:** Verify a genuine missed inbound event and an authoritative permission row before one controlled callback per caller/local day.

**External operations not live-tested:** Genuine production missed-call delivery and detail reconciliation; Google Sheets permission lookup/result write; Slack notification and a new real callback.

**Required setup:** Ringee, Ringee Trigger, Google Sheets, Slack. Native credentials: Ringee API, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/04-missed-call-recovery/README.md).

- A missed call is not consent. Call Get establishes inbound human direction because call.missed alone does not. Keep callback permissions separate from result rows.
- Configure the native Ringee Trigger signing secret, HTTPS production URL and subscribed events. HMAC freshness, loop guards and bounded dedupe were checked locally; delivery is not exactly once.

**Evidence retained:** exact workflow SHA-256 `288b7a9193554ba33286e9272517ce672514be4b11be93015e552ab64d037732`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 05-ai-agent-phone-tool

Give your n8n AI Agent an approved Ringee phone call tool

**Core outcome:** Let a native n8n AI Agent use a Ringee phone tool for an already approved fixed recipient and call identity.

**External operations not live-tested:** Live OpenAI/model-provider credentials, tool invocation and selected model behavior; Production authenticated intake; Sheets result upsert, Slack post and fresh telephone lifecycle.

**Required setup:** Ringee, Authenticated webhook, n8n AI Agent, OpenAI-compatible chat model, Google Sheets, Slack. Native credentials: Ringee API, Google Sheets OAuth2, Slack OAuth2, n8n HTTP Header Auth for the intake webhook, Chat-model API credential. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/05-ai-agent-phone-tool/README.md).

- Recipient, agent and idempotency key stay outside model control. A model response cannot grant consent or change the approved billable target. Destructive operations are not tools.
- Use the documented n8n 2.49.7/Ringee 0.1.2 native generated Tool variant. Configure a tool-capable chat model; self-hosted community-tool usage must be enabled where required.

**Evidence retained:** exact workflow SHA-256 `c021b7a3ff755da85d838e63310239495cb6459bab6b0c773a3c1d61755b331d`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 06-crm-sales-follow-up

Automate authorized HubSpot sales follow-up calls with Ringee

**Core outcome:** Use an authorized due-activity webhook, enrich the HubSpot contact and retain the Ringee outcome with a follow-up task queue.

**External operations not live-tested:** CRM automation delivery, HubSpot contact read/upsert and properties; Sheets results/task upserts and Slack post; New live call initiation and fresh asynchronous completion.

**Required setup:** Ringee, Authenticated webhook, HubSpot, Google Sheets, Slack. Native credentials: Ringee API, HubSpot OAuth2, Google Sheets OAuth2, Slack OAuth2, n8n HTTP Header Auth for the intake webhook. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/06-crm-sales-follow-up/README.md).

- The customer CRM automation supplies a stable due-activity ID and permission evidence. This export does not poll or create a native HubSpot engagement.
- Follow-up tasks are upserted in a dedicated Sheets Tasks tab. Match real email and configure the four documented HubSpot text properties; preserve activity IDs for duplicate prevention.

**Evidence retained:** exact workflow SHA-256 `ab17e5764ab0c070ee2caea35e7e2d5ab4adf3ae829b3ba40b8709669b4dd3d3`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 07-call-summary-to-crm

Summarize Ringee phone calls and update HubSpot automatically

**Core outcome:** Read supported Ringee conversation results and write summary/outcome contact properties to HubSpot, with a Sheets follow-up queue.

**External operations not live-tested:** Genuine production completion/recording events for this workflow; HubSpot contact-property upsert; Sheets result/task upserts and Slack message delivery.

**Required setup:** Ringee, Ringee Trigger, HubSpot, Google Sheets, Slack. Native credentials: Ringee API, HubSpot OAuth2, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/07-call-summary-to-crm/README.md).

- Available transcript text stays in the Conversation record/Ringee; the export does not copy it to HubSpot or Slack by default. CRM summary writes are essential to the advertised CRM sync and require configuration.
- Analysis/transcripts can be missing or delayed; bounded reads retain analysis_pending. A real email is required for the CRM match. Follow-up tasks use Sheets, not duplicate-prone CRM engagements. This workflow initiates no calls.

**Evidence retained:** exact workflow SHA-256 `783a745497f3374396c6de1d1969948a64f5c0e0ead1f66b7a6c641f00b3fad1`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 08-ai-receptionist-handoff

Connect your Ringee AI receptionist to Slack and HubSpot

**Core outcome:** Route the actual completed inbound Ringee receptionist conversation to a team channel and CRM contact.

**External operations not live-tested:** A genuine inbound receptionist call/event and delayed analysis; HubSpot contact properties, Sheets result upsert and Slack handoff.

**Required setup:** Ringee, Ringee Trigger, HubSpot, Google Sheets, Slack. Native credentials: Ringee API, HubSpot OAuth2, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/08-ai-receptionist-handoff/README.md).

- The receptionist answers inside Ringee and must already be assigned to a number. This workflow coordinates records and notifications; it is not a live phone-transfer operation.
- Use supported returned fields, not an assumed department/urgency schema. Missing email skips CRM; incomplete analysis requires human review. Configure retained handoff destinations. This workflow initiates no outbound call.

**Evidence retained:** exact workflow SHA-256 `61b8821dca5e4ebe95fb87cd902563a53287229c29449fcf344332395906f03d`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 09-ai-appointment-booking

Book appointments through Ringee AI calls and sync the booking log

**Core outcome:** Call eligible prospects with an existing Ringee booking agent, then sync genuine meeting.created events to a booking log.

**External operations not live-tested:** Live Sheets intake/result/booking upserts and Slack posts; The agent's real calendar write and genuine production meeting.created delivery; A new live booking call and asynchronous completion.

**Required setup:** Ringee, Google Sheets, Ringee Trigger, Slack. Native credentials: Ringee API, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/09-ai-appointment-booking/README.md).

- Configure the booking agent and its connected calendar in Ringee. A meeting_booked outcome alone does not prove an external calendar write.
- Sync the actual meetingId/scheduledAt/duration and optional externalEventId from the signed event. Never create a second Calendar event from an outcome or depend on an appointment object absent from the published result serializer.

**Evidence retained:** exact workflow SHA-256 `70c3b264dc2f2235fbb7dc6695fcdc2f90113309a6cd21536daa26e880dca034`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 10-authorized-payment-reminders

Send authorized invoice reminder calls with Ringee AI and Google Sheets

**Core outcome:** Read eligible authorized invoice rows and record the reminder conversation for staff review.

**External operations not live-tested:** Live Sheets invoice reads/result upserts and Slack delivery; Configured reminder agent behavior and a fresh real call.

**Required setup:** Ringee, Google Sheets, Slack. Native credentials: Ringee API, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/10-authorized-payment-reminders/README.md).

- Only authorized, open, undisputed invoices in the documented due window qualify. Paid/disputed/previously attempted records are held.
- The agent must not collect card/bank credentials, passwords or payment tokens. The workflow neither charges a customer nor marks an invoice paid; staff verify payment in the billing system.

**Evidence retained:** exact workflow SHA-256 `78468ab4627cd79bb9b0f81e0a4689d05ea15e1ad15cc757969d91f8ac6baa2a`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 11-controlled-sheet-calling

Turn Google Sheets contacts into controlled Ringee AI call batches

**Core outcome:** Process a small approved Sheets queue serially with persistent call identities and explicit hold reasons.

**External operations not live-tested:** Live Sheets queue/result operations and Slack notification; Fresh real batch calling and asynchronous provider timing.

**Required setup:** Ringee, Google Sheets, Slack. Native credentials: Ringee API, Google Sheets OAuth2, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/11-controlled-sheet-calling/README.md).

- Default one call per run; hard cap five. This is a per-execution count limit, not a global currency budget or cross-execution mutex.
- No public DNC-query or hard spending-budget operation is used. Supply authoritative suppression/permission data and monitor credit; keep stable row IDs and namespace after an ambiguous initiation.

**Evidence retained:** exact workflow SHA-256 `acf51de2284fd8d2863673fc02dec59e470838e4352acd3e144aab763f84fe90`; native Cloud import passed. This does not claim a complete live end-to-end run.

## 12-sales-call-performance-report

Send daily or weekly Ringee sales call reports to Slack

**Core outcome:** Aggregate actual public Ringee call records into a scheduled Slack activity report.

**External operations not live-tested:** The real reporting-period dataset/pagination for this workflow; Slack destination/permissions and scheduled delivery.

**Required setup:** Ringee, Slack. Native credentials: Ringee API, Slack OAuth2. Select the documented resources, columns/properties and event subscriptions in the [guide](../../workflows/commercial/12-sales-call-performance-report/README.md).

- Completed is not proof of an answered or successful sales call. Use answeredAt, recorded duration and canonical outcomes; do not infer revenue, conversion, cost or qualification scores.
- Configure the reporting period, schedule/timezone, Ringee credential and Slack channel. Empty periods still produce a report; local pagination coverage included 205 records. This workflow initiates no calls.

**Evidence retained:** exact workflow SHA-256 `27b26e782f0a135ad9ded31b1640027d1f59cf3e11a6421b9775f6eab27fb9f1`; native Cloud import passed. This does not claim a complete live end-to-end run.

## Shared operating limits

- Calling exports default to callsEnabled=false, one call per execution and a hard cap of five; stable idempotency keys and recipient-local hours remain intact.
- Ringee has no public DNC-query or hard currency-budget operation in these templates. Source permission/suppression checks and workspace credit protections remain customer safeguards.
- Trigger/event dedupe and notification delivery are bounded/best effort. Reconcile the accepted call and stable record before rerunning a failed destination.
- No direct qualification score is invented; genuine meeting events, not inferred outcomes, establish booking-sync data.
- Setup estimates are planning estimates, not measured live onboarding or guaranteed savings.
