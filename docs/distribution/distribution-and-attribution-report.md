# Distribution and attribution report

Prepared 3 December 2026. All twelve new templates remain local release candidates. Adoption and conversion measurements are **unknown**, represented by `null` in the tracker. Unknown metrics must not be reported as zero or as customer results.

## Acquisition path

The proposed path is discovery in an official n8n listing or Ringee search result → useful template page → JSON download → Ringee registration → credential connection → first answered call with a supported outcome → funded customer workspace. Each guide explains a specific business outcome and leads naturally to account setup.

The existing integration page receives a commercial collection above the preserved starter library. Twelve dedicated pages include distinct use cases, configuration, examples, prerequisites, real limitations and FAQs. They use the existing marketing components, canonical metadata, structured data and sitemap. JSON downloads are static, same-site files. These changes are prepared as an overlay; they have not been deployed.

The published public GitHub path is `workflows/commercial/<slug>/workflow.json` with a sibling guide, example and graph. Stable raw downloads should use `https://raw.githubusercontent.com/ringee-io/n8n-nodes-ringee/main/workflows/commercial/<slug>/workflow.json`. All twelve paths are published. Their production JSON downloads and public GitHub main were compared byte for byte on 2026-12-04; see [current audit evidence](../release-audit-2026-12-04.md).

## Existing analytics reused

| Funnel stage             | Existing evidence / implementation                                                                                                                                 | Measurement limit                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discovery and page visit | Existing site analytics and indexable marketing routes.                                                                                                            | Official-library impressions/downloads depend on n8n's available creator statistics. No counts retrieved.                                                 |
| Download or setup click  | `N8nLink` already captures `integration_action_clicked` with `integration`, `action`, `placement` and optional `template_id`. New cards and pages supply the slug. | A click is not a completed import or credential connection. Browser blocking may reduce observed events.                                                  |
| Registration             | Existing allowlisted campaign/referral handling and server event `signup_completed`. Template account CTAs add the campaign below.                                 | Validate persistence from the exact landing URL through auth in a demo journey before building a conversion dashboard.                                    |
| Demo request             | Existing `integration_access_request_submitted` and the site's demo request flow.                                                                                  | A demo request is not a registration or a call.                                                                                                           |
| Credential connected     | No dedicated, template-attributed durable event was verified in the inspected event contract.                                                                      | Leave unknown. A successful native credential test in local QA is not a customer funnel event.                                                            |
| First successful call    | Ringee has call records and onboarding first-call state.                                                                                                           | No complete template-to-call attribution join was verified. Define success from answeredAt and relevant actual outcomes; completed alone is insufficient. |
| Paying customer          | Existing `credit_topup_confirmed` derived from real ledger data.                                                                                                   | Confirm the product's paying-customer definition and campaign join; a top-up event is not automatically a unique converted account.                       |

The website overlay reuses `N8nLink` and existing analytics; it adds no tracking service, pixel, personal data collection or production analytics migration. Runtime workflow call keys contain source identities for idempotency; they are not analytics identifiers to send to public marketing events.

## Campaign format

```
utm_source=n8n
utm_medium=template
utm_campaign=ringee_workflows
utm_content=<template-slug>
```

The template slug is a public constant, never a phone number, email, call transcript, account ID or token. The existing account links also retain `ref=n8n&integration=n8n` and copy only allowlisted campaign fields from the current URL. Existing incoming campaign values take precedence when already supplied. Official descriptions must follow n8n's actual promotion/link policies and reviewer requests.

## Reporting after publication

Maintain one row per slug, with the actual publication date and official URL. Report page discovery, download clicks and registrations separately. Join allowed first-touch campaign data to the existing signup event only through established analytics infrastructure. Add credential-connection and first-call metrics only after confirming a real supported event or an approved reporting join; no new event is implemented here.

Use the existing aggregate analytics workspace to compare P0 templates, service setup abandonment and successful activation. Review actual questions and setup failures before expanding content. Do not invent search volumes, conversion rates, revenue lift or customer examples. Commercial prioritization in this bundle is qualitative, based on a clear business task and observed workflow-library topics.

## Research informing the positioning

These official listings demonstrate the presence of the topics in n8n's library; they do not establish search volume or Ringee performance. They were used to understand setup expectations and differentiation, with original Ringee code and copy:

- [Voice appointment booking with Calendar](https://n8n.io/workflows/8972-automated-voice-appointment-booking-with-vapi-ai-and-google-calendar/)
- [Voice qualification of Facebook leads](https://n8n.io/workflows/17898-qualify-facebook-leads-with-elevenlabs-voice-calls-supabase-and-slack/)
- [B2B lead qualification](https://n8n.io/workflows/5404-b2b-lead-qualification/)
- [Missed callers and lead creation](https://n8n.io/workflows/22811-text-back-missed-callers-and-create-leads-with-the-engine-and-slack/)
- [Missed-call and SMS triage](https://n8n.io/workflows/22804-reply-to-missed-calls-and-triage-sms-responses-with-twilio-openai-and-sheets/)
- [Calendar booking with voice agents](https://n8n.io/workflows/20820-check-and-book-google-calendar-appointments-with-vapi-voice-agents/)
- [Call analysis and CRM updates](https://n8n.io/workflows/10913-analyze-call-recordings-with-openai-and-update-zoho-crm-leads-automatically/)
