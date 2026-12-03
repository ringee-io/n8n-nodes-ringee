# Automatically confirm Google Calendar appointments with Ringee AI phone calls

Confirm eligible Calendar appointments with a Ringee AI phone conversation and read the actual outcome in Ringee. Optional outputs color the event, copy results to Sheets and notify Slack.

For clinics, consultants, real estate teams and agencies that already have permission to contact their appointment guests.

![Appointment confirmation workflow](https://raw.githubusercontent.com/ringee-io/n8n-nodes-ringee/91bf5c0018f64c6cfed7cdc5ffcf9e67d9c5bd31/workflows/commercial/01-appointment-confirmation/workflow.svg)

## How it works

Every 15 minutes, Google Calendar reads timed appointments in the configured reminder window. The workflow checks phone, permission evidence, suppression state, previous attempts and recipient-local calling hours. Eligible records are processed serially, with one call per run by default.

Ringee starts an authorized reminder call with a stable event-based idempotency key. A queued call is withdrawn before it drifts outside the allowed window. Two bounded result reads preserve delayed or missing analysis as a manual-review state. There is no automatic redial.

The actual confirmed/cannot_attend outcome is retained in Ringee. Optional outputs color the existing event green/red/yellow, log a result in Google Sheets and post a Slack reference. The export chains these outputs after Business result; configure the ones you retain or remove them using the setup below. It never deletes or reschedules the appointment.

## Requirements

- n8n **2.49.7** and verified **n8n-nodes-ringee 0.1.2**. Install Ringee through the Cloud editor or Community nodes on supported self-hosted instances. [Installation and setup](https://ringee.io/integrations/n8n).
- A Ringee account with a workspace Custom Integration, credits, an eligible caller number and a configured reminder voice agent. Store its key only in a native Ringee API credential.
- Core: Google Calendar OAuth2 and the selected source calendar. Optional outputs: Calendar edit permission, Google Sheets OAuth2 plus a results tab, and Slack OAuth2 plus a selected team channel, only for outputs you retain.
- Documented recipient permission, a current authoritative suppression check, explicit do-not-call state and an IANA recipient timezone.

## Setup

1. Import the clean JSON as a new inactive workflow. Keep **callsEnabled=false** during setup. Select Ringee and the source Calendar, then configure or remove optional outputs.
2. In Configuration, set a unique stable clientNamespace, reminderMinutes, permitted calling days/hours and maxCallsPerRun. The default is one; the hard limit is five per execution. Choose the same Calendar for reads and color updates.
3. Select a Ringee reminder agent in Start authorized call. Refresh its variable mapper and map its actual first_name and notification fields. Configure the voice agent in Ringee to confirm attendance and return supported confirmed/cannot_attend outcomes.
4. Add the documented event description labels: Phone, Name, Email, Timezone, Consent, ConsentRecordedAt, Authorized, SuppressionChecked, DoNotCall and AttemptCount. Use actual evidence; missing or false eligibility is held. All-day and cancelled events are held. [Synthetic example and complete guide](https://github.com/ringee-io/n8n-nodes-ringee/tree/release/commercial-workflows-20261203/workflows/commercial/01-appointment-confirmation).
5. To omit optional outputs, remove Save actual call result, Color the existing appointment and Notify the responsible team; connect Business result directly to Pace the next record. Keep the source Calendar read. If retaining selected outputs, reconnect them in the original order and keep their error branches. For Sheets, create recordId, callKey, call_id, status, outcome, summary, sentiment, route and attemptCount columns and match recordId. For Calendar colors, select the same editable source calendar. For Slack, select an authorized channel. An unconfigured connected output can stop the run.
6. Check a dedicated demonstration appointment and the actual destination records before enabling calls. Use an expressly authorized number you control for any new telephone test.

## Limits and troubleshooting

A successful import or accepted call is not a completed appointment confirmation. If analysis or a destination write is missing, reconcile the existing call ID; do not initiate a replacement call. A changed event ID creates a new call identity, so keep source IDs and the client namespace stable across retries.

The call count cap is per execution, not a global monetary budget. The public integration has no hard spending-budget or DNC-query operation. Use your authoritative suppression source, Ringee’s server protections, an appropriate credit balance and usage monitoring. Source authorization does not establish legal compliance.

Inspect Held for manual review for missing permission, invalid numbers/timezones, calling hours or a previous attempt. If a dropdown is empty, test the credential and refresh the selected resource. Missing analysis stays visible after the bounded waits. A destination failure requires reconciliation; notifications can repeat after a crash.

## Recorded validation

The exact export passed local executions using published Ringee 0.1.2 with service fixtures and imported into fresh n8n Cloud 2.49.7. Native production reads and the original result-mapping nodes passed against genuine historical confirmed/cannot_attend calls. **No live Calendar read/write, Sheets upsert or Slack notification was performed.** The source Calendar read, Ringee contact write/new call initiation and elapsed waits were validated locally with fixtures/mocks; new initiation was not exercised in production. The owner accepted this disclosed evidence scope for publication. Calendar colors, Sheets and Slack are optional and need no additional demonstration connections. This is not a complete live end-to-end test claim. [Acceptance tracker](https://github.com/ringee-io/n8n-nodes-ringee/blob/release/commercial-workflows-20261203/docs/distribution/publication-tracker.md).

[Ringee setup and account registration](https://ringee.io/integrations/n8n) · [Public API](https://docs.ringee.io/api/overview)
