# Ringee commercial n8n workflows

Twelve business workflows using the verified Ringee community node and native n8n services. Each directory contains an inactive importable JSON, a complete guide, fictional example data and an exact SVG node graph. Calls are disabled by default.

All twelve templates are published on [Ringee.io](https://www.ringee.io/integrations/n8n#templates) and GitHub main. Public pages, exact JSON/SVG downloads, metadata, links and signup CTAs passed final publication verification. All twelve passed local/mock runtime checks and inactive n8n Cloud imports using published Ringee 0.1.2. Untested live service operations are disclosed in each setup guide and the [risk review](../../docs/distribution/template-risks.md). Official n8n submissions are held for the external catalog investigation of #24211. No new calls were placed.

| Priority | Workflow | Download |
| --- | --- | --- |
| P0 | [Automatically confirm Google Calendar appointments with Ringee AI phone calls](01-appointment-confirmation/README.md) | [JSON](01-appointment-confirmation/workflow.json) |
| P0 | [Qualify new leads with Ringee AI voice calls and Google Sheets](02-lead-qualification/README.md) | [JSON](02-lead-qualification/workflow.json) |
| P0 | [Call new inbound leads instantly with Ringee AI and HubSpot](03-instant-inbound-leads/README.md) | [JSON](03-instant-inbound-leads/workflow.json) |
| P0 | [Recover missed inbound calls with authorized Ringee AI callbacks](04-missed-call-recovery/README.md) | [JSON](04-missed-call-recovery/workflow.json) |
| P0 | [Give your n8n AI Agent an approved Ringee phone call tool](05-ai-agent-phone-tool/README.md) | [JSON](05-ai-agent-phone-tool/workflow.json) |
| P1 | [Automate authorized HubSpot sales follow-up calls with Ringee](06-crm-sales-follow-up/README.md) | [JSON](06-crm-sales-follow-up/workflow.json) |
| P1 | [Summarize Ringee phone calls and update HubSpot automatically](07-call-summary-to-crm/README.md) | [JSON](07-call-summary-to-crm/workflow.json) |
| P1 | [Connect your Ringee AI receptionist to Slack and HubSpot](08-ai-receptionist-handoff/README.md) | [JSON](08-ai-receptionist-handoff/workflow.json) |
| P1 | [Book appointments through Ringee AI calls and sync the booking log](09-ai-appointment-booking/README.md) | [JSON](09-ai-appointment-booking/workflow.json) |
| P1 | [Send authorized invoice reminder calls with Ringee AI and Google Sheets](10-authorized-payment-reminders/README.md) | [JSON](10-authorized-payment-reminders/workflow.json) |
| P1 | [Turn Google Sheets contacts into controlled Ringee AI call batches](11-controlled-sheet-calling/README.md) | [JSON](11-controlled-sheet-calling/workflow.json) |
| P1 | [Send daily or weekly Ringee sales call reports to Slack](12-sales-call-performance-report/README.md) | [JSON](12-sales-call-performance-report/workflow.json) |

Start with appointment confirmation or read the [distribution bundle](../../docs/distribution/README.md), [QA report](../../docs/distribution/qa-report.md) and [compatibility matrix](../../docs/distribution/technical-compatibility-matrix.md). Install Ringee from the verified Cloud editor integration, or Settings → Community nodes on self-hosted n8n. Keep client credentials isolated and configure every resource before activation.

Do not enable a billable workflow until the destination, permission evidence, calling hours and controlled test have been approved. A template is not a guarantee of legal compliance. No official-library link exists yet.
