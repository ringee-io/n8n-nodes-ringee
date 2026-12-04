# Automatically confirm Google Calendar appointments with Ringee AI phone calls

Call eligible appointment guests with a configured Ringee reminder agent and read their actual confirmation, cannot-attend or unresolved outcome in Ringee. Calendar event colors, Sheets logging and Slack notifications are optional outputs.

[Download workflow JSON](workflow.json) · [Synthetic event example](example-input.json) · [Exact workflow diagram](workflow.svg) · [Publication acceptance](../../../docs/distribution/appointment-publication-request.md)

## Core setup

Use **n8n 2.49.7** and published **n8n-nodes-ringee 0.1.2**, verified and installable from the n8n Cloud editor. On supported self-hosted installations, use Settings → Community nodes. No new npm release or extra community package is required.

1. Import the exact JSON into a new inactive workflow. Keep callsEnabled=false during setup. The export has no credentials, private resource IDs or pinned data.
2. Create a Ringee workspace Custom Integration and select its API key through a native Ringee API credential. Prepare workspace credits, an eligible caller number and a reminders_notifications agent in Ringee. Refresh the native agent mapper; the sample maps first_name and notification. The observed reminder schema also supports last_name, appointment_date, appointment_time and additional_context.
3. Connect Google Calendar OAuth to **Find upcoming appointments** and select the source calendar. This source read is required for this Calendar-based template. Every 15 minutes it reads all pages of timed events in the configured reminder window. All-day and cancelled events are held.
4. Set a unique stable clientNamespace, reminderMinutes (default 60), permitted recipient-local days/hours and maxCallsPerRun (default one; hard cap five per execution). Overflow is held for review. Never change event IDs or the namespace just to force a retry.
5. Put these exact labels in the event description: Phone, Name, Email, Timezone, Consent, ConsentRecordedAt, Authorized, SuppressionChecked, DoNotCall and AttemptCount. The event ID is the persistent source identity. The example uses fictional +14155550123 and false permission fields; it is not authorization to call. Use genuine permission and suppression evidence, a valid international number and the recipient’s IANA timezone.
6. Choose which optional outputs to retain using the instructions below. Configure each retained node before activating your own copy. Any new telephone run requires your expressly authorized recipient and spending permission.

## Optional outputs: configure or remove

The unchanged export contains this sequence: **Business result → Save actual call result → Color the existing appointment → Notify the responsible team → Pace the next record**. These writes enrich the core Ringee conversation result. They are not prerequisites for publishing or using that core result.

To omit all optional writes, remove **Save actual call result**, **Color the existing appointment** and **Notify the responsible team** from your imported copy. Connect **Business result** directly to **Pace the next record**. Keep **Find upcoming appointments** and the existing error/reconciliation nodes. To retain only selected outputs, connect the retained nodes in the same order between Business result and Pace the next record. Keep their existing error outputs. An unconfigured node left on the execution path can stop processing; its business purpose being optional does not make the connected node skip automatically.

| Optional node | Configuration if retained | Recorded validation |
| --- | --- | --- |
| Color the existing appointment | Calendar OAuth with edit access to the same calendar used for intake; existing eventId. The mapped outcome chooses green 10 for confirmed, red 11 for cannot_attend and yellow 5 for review. It never deletes or reschedules the event. | Local fixture and color-expression checks passed. **No live Calendar update performed.** |
| Save actual call result | Sheets OAuth, spreadsheet and tab; columns recordId, callKey, call_id, status, outcome, summary, sentiment, route, attemptCount. Upsert match is recordId. Use a private results tab with unique source IDs. | Local fixture and mapping checks passed. **No live Sheets write performed.** |
| Notify the responsible team | Slack OAuth with permission to post to the selected channel; choose channelId and invite the integration where required. The message contains a reference, not a full transcript. | Local fixture and mapping checks passed. **No live Slack notification posted.** |

No additional demonstration-account connections are required for this publication. Configure and verify only the destinations you retain when setting up your own workflow.

## What happens after calling

Eligibility is checked at intake and immediately before dialing. Every call uses a stable source-event idempotency key. The workflow does not automatically redial. Queued work is withdrawn and reconciled; two bounded result reads distinguish a terminal outcome from delayed or missing analysis. A failure is reconciled using the original call ID, never a replacement call.

Business result includes recordId, call_id, status, outcome, summary, sentiment, extracted_data, analysisReady, route and needsAttention. Actual confirmed/cannot_attend values determine the confirmation route. Unknown, missing or unresolved analysis is held for review. A completed status alone does not prove confirmation.

Ringee enforces its DNC, financial and capacity protections. The public integration has **no DNC-query operation and no hard monetary-budget operation**. The one-to-five call cap applies per execution, not globally or in currency. Use authoritative permission/suppression data, an appropriate credit balance and usage monitoring. A serial loop does not prevent concurrent executions; server idempotency and stable identities remain required. Notification delivery may repeat after a crash. A failed destination does not undo a previously accepted call.

## Validation and remaining evidence limits

The owner accepted the existing local validation and production read-only evidence as sufficient for publication on **3 December 2026**. The exact JSON imported into fresh n8n Cloud 2.49.7. Published Ringee 0.1.2 passed native credentials, resource selectors and production reads. Original result-read, final-status and business-result nodes processed two genuine historical reminders: confirmed and cannot_attend. **Zero new calls and zero external writes** were made in acceptance.

Essential live evidence gaps remain disclosed: the source Calendar read was checked with native definitions and local fixtures, not a live Google OAuth account; Ringee contact upsert and new call initiation were validated locally with mocks; a fresh call’s elapsed asynchronous waits were not observed. The practical setup dependencies are a customer-selected source Calendar, valid Ringee calling configuration and recipient permission. These do not block distribution under the owner’s accepted evidence scope. This is not a claim of complete live end-to-end testing.

If a resource selector is empty, test its matching credential and refresh the list. Inspect Held for manual review for missing evidence, calling hours or prior attempts. For missing analysis or a destination failure, inspect the existing call and reconcile its record before rerunning. Do not clear keys or change source IDs to bypass a refusal.

[Ringee setup and registration](https://ringee.io/integrations/n8n) · [Public API](https://docs.ringee.io/api/overview) · [Idempotency](https://github.com/ringee-io/n8n-nodes-ringee/blob/main/docs/idempotency.md)
