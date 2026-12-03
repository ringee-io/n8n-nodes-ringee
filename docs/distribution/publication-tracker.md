# Publication tracker

Updated 2026-12-03. Validated = local/mock scope only. All unknown dates, official URLs and conversion measurements are null in the [JSON tracker](publication-tracker.json). Nothing has been externally submitted or published by this work.

| Priority | Template | Implementation | QA | Ringee | GitHub | n8n |
| --- | --- | --- | --- | --- | --- | --- |
| P0 | [Automatically confirm Google Calendar appointments with Ringee AI phone calls](../../workflows/commercial/01-appointment-confirmation/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P0 | [Qualify new leads with Ringee AI voice calls and Google Sheets](../../workflows/commercial/02-lead-qualification/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P0 | [Call new inbound leads instantly with Ringee AI and HubSpot](../../workflows/commercial/03-instant-inbound-leads/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P0 | [Recover missed inbound calls with authorized Ringee AI callbacks](../../workflows/commercial/04-missed-call-recovery/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P0 | [Give your n8n AI Agent an approved Ringee phone call tool](../../workflows/commercial/05-ai-agent-phone-tool/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Automate authorized HubSpot sales follow-up calls with Ringee](../../workflows/commercial/06-crm-sales-follow-up/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Summarize Ringee phone calls and update HubSpot automatically](../../workflows/commercial/07-call-summary-to-crm/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Connect your Ringee AI receptionist to Slack and HubSpot](../../workflows/commercial/08-ai-receptionist-handoff/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Book appointments through Ringee AI calls and sync the booking log](../../workflows/commercial/09-ai-appointment-booking/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Send authorized invoice reminder calls with Ringee AI and Google Sheets](../../workflows/commercial/10-authorized-payment-reminders/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Turn Google Sheets contacts into controlled Ringee AI call batches](../../workflows/commercial/11-controlled-sheet-calling/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |
| P1 | [Send daily or weekly Ringee sales call reports to Slack](../../workflows/commercial/12-sales-call-performance-report/README.md) | Implemented | Validated (local/mock) | Planned | Planned | Planned |

## State transitions

Use the exact statuses recorded in the JSON schema. Implementation and QA are separate from each publication channel. After connected acceptance, use Ready to publish for the web/repository release and Ready to submit for an owner-approved portal candidate. Record Submitted to n8n from a real submission response, Approved from an actual approval and Published in the official library only with a working official page. Keep dates, reviewer requests and URLs independently.

The current account has one pending slot. Next: appointment confirmation; after that slot clears, lead qualification, instant inbound leads, missed-call recovery and the AI Agent tool, then P1. Review [blockers](remaining-blockers.md) and [submission requirements](official-n8n-submission-requirements.md).
