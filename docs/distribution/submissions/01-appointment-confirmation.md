# Automatically confirm Google Calendar appointments with Ringee AI phone calls

Confirm upcoming appointments with an AI phone conversation, save the actual call outcome and show your team which appointments need attention.

For clinics, consultants, real estate teams and agencies that already have permission to contact their appointment guests.

![Appointment confirmation workflow](https://raw.githubusercontent.com/ringee-io/n8n-nodes-ringee/91bf5c0018f64c6cfed7cdc5ffcf9e67d9c5bd31/workflows/commercial/01-appointment-confirmation/workflow.svg)

## How it works

Every 15 minutes, Google Calendar reads timed appointments in the configured reminder window. The workflow checks phone, permission evidence, suppression state, previous attempts and recipient-local calling hours. Eligible records are processed serially, with one call per run by default.

Ringee starts an authorized reminder call with a stable event-based idempotency key. A queued call is withdrawn before it drifts outside the allowed window. Two bounded result reads preserve delayed or missing analysis as a manual-review state. There is no automatic redial.

The actual confirmed outcome colors the existing event green. cannot_attend colors it red; unresolved outcomes use yellow. The workflow records the result in Google Sheets and sends the responsible Slack team a reference for follow-up. It does not delete or reschedule the appointment.

## Requirements

- n8n **2.49.7** and verified **n8n-nodes-ringee 0.1.2**. Install Ringee through the Cloud editor or Community nodes on supported self-hosted instances. [Installation and setup](https://ringee.io/integrations/n8n).
- A Ringee account with a workspace Custom Integration, credits, an eligible caller number and a configured reminder voice agent. Store its key only in a native Ringee API credential.
- Google Calendar OAuth2, Google Sheets OAuth2 and Slack OAuth2 credentials, plus a dedicated calendar, results sheet and team channel.
- Documented recipient permission, a current authoritative suppression check, explicit do-not-call state and an IANA recipient timezone.

## Setup

1. Import the clean JSON as a new inactive workflow. Keep **callsEnabled=false** during setup and select every credential and blank destination.
2. In Configuration, set a unique stable clientNamespace, reminderMinutes, permitted calling days/hours and maxCallsPerRun. The default is one; the hard limit is five per execution. Choose the same Calendar for reads and color updates.
3. Select a Ringee reminder agent in Start authorized call. Refresh its variable mapper and map its actual first_name and notification fields. Configure the voice agent in Ringee to confirm attendance and return supported confirmed/cannot_attend outcomes.
4. Add the documented event description labels: Phone, Name, Email, Timezone, Consent, ConsentRecordedAt, Authorized, SuppressionChecked, DoNotCall and AttemptCount. Use actual evidence; missing or false eligibility is held. All-day and cancelled events are held. [Synthetic example and complete guide](https://github.com/ringee-io/n8n-nodes-ringee/tree/release/commercial-workflows-20261203/workflows/commercial/01-appointment-confirmation).
5. Create results columns recordId, callKey, call_id, status, outcome, summary, sentiment, route and attemptCount. Select the results tab and private Slack channel.
6. Check a dedicated demonstration appointment and the actual destination records before enabling calls. Use an expressly authorized number you control for any new telephone test.

## Limits and troubleshooting

A successful import or accepted call is not a completed appointment confirmation. If analysis or a destination write is missing, reconcile the existing call ID; do not initiate a replacement call. A changed event ID creates a new call identity, so keep source IDs and the client namespace stable across retries.

The call count cap is per execution, not a global monetary budget. The public integration has no hard spending-budget or DNC-query operation. Use your authoritative suppression source, Ringee’s server protections, an appropriate credit balance and usage monitoring. Source authorization does not establish legal compliance.

Inspect Held for manual review for missing permission, invalid numbers/timezones, calling hours or a previous attempt. If a dropdown is empty, test the credential and refresh the selected resource. Missing analysis stays visible after the bounded waits. A destination failure requires reconciliation; notifications can repeat after a crash.

## Recorded validation

The exact export passed local executions using published Ringee 0.1.2 with service fixtures and imported into fresh n8n Cloud 2.49.7. Native production reads and the original result-mapping nodes passed against genuine historical confirmed/cannot_attend calls. **Calendar, Sheets and Slack destination acceptance is still pending; this is not yet a complete live end-to-end acceptance.** [Acceptance tracker](https://github.com/ringee-io/n8n-nodes-ringee/blob/release/commercial-workflows-20261203/docs/distribution/publication-tracker.md).

[Ringee setup and account registration](https://ringee.io/integrations/n8n) · [Public API](https://docs.ringee.io/api/overview)
