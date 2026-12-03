# Appointment confirmation: acceptance and publication request

Updated 3 December 2026. Candidate: **Automatically confirm Google Calendar appointments with Ringee AI phone calls**.

## Accepted evidence

- Existing local QA and all twelve inactive Cloud imports are complete; no full-suite rerun is required for unchanged exports.
- Published Ringee 0.1.2 on n8n Cloud 2.49.7 passed native production credential/resource checks and seven read-only operations.
- The actual reminder agent exposes first_name, last_name, notification, appointment_date, appointment_time and additional_context. The template’s first_name/notification mapping matches supported fields.
- Two genuine historical reminder calls passed through the original result-read, final-status and business-result nodes: confirmed → green 10; cannot_attend → red 11. Zero new calls and zero destination writes.
- The export is inactive, callsEnabled=false, has no credentials/pins/private resource identifiers, and matches SHA-256 `32e6e09d3eddd1ddfb3d43b8f742473e4f182f8d760a366680bf4b6f385827f8`.

## Three channels

**GitHub:** the owner already authorized commits and pushes. [Immutable public JSON](https://raw.githubusercontent.com/ringee-io/n8n-nodes-ringee/91bf5c0018f64c6cfed7cdc5ffcf9e67d9c5bd31/workflows/commercial/01-appointment-confirmation/workflow.json), verified HTTP 200/hash match. [Setup and graph](https://github.com/ringee-io/n8n-nodes-ringee/tree/release/commercial-workflows-20261203/workflows/commercial/01-appointment-confirmation). Candidate branch publication does not imply complete acceptance or official n8n approval.

**Ringee.io:** first-template-only 10-file website patch prepared. Target after authorized deployment: https://www.ringee.io/integrations/n8n/templates/01-appointment-confirmation. Expected JSON: /integrations/n8n/workflows/commercial/01-appointment-confirmation.json. These URLs are planned, not claimed live. Review [patch](website/ringee-website.patch), [manifest](website/manifest.json) and [HTTP evidence](website/qa-evidence.json).

**n8n:** exact clean JSON loaded in the existing authenticated Creator Portal, Free selected. Terms remain unchecked; Submit for AI review was not clicked. [Prepared title/description](submissions/01-appointment-confirmation.md) and actual SVG diagram are available. The portal generates metadata after submission; inspect it through supported visible controls. Submission is not approval. Respect one pending slot.

## Remaining acceptance and authorization

Google Calendar, Google Sheets and Slack are not connected. Identify the owner’s Google account and Slack workspace/channel, authorize native OAuth and select dedicated demo resources. Reuse genuine call results to check the actual event color, result upsert and notification with calls disabled. Do not label this a complete end-to-end acceptance until those destinations are verified.

No additional billable call is requested for the current checks. Historical calls verify the supported terminal results; they do not verify new initiation or in-flight asynchronous timing. If that becomes necessary, request approval for **one** specific controlled call with destination, purpose, expected duration and current estimated cost before dialing.

After the destination check passes, request explicit approval for (1) deploying the exact website revision and (2) submitting the first template in the Creator Portal, including Terms acceptance. Commit/push permission is already recorded and must not be requested again.
