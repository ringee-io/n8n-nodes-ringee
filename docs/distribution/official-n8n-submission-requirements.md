# Official n8n submission requirements

**Current instruction — 4 December 2026:** n8n support confirmed verified Ringee 0.1.2 is correctly listed and internally escalated the rejection of #24211. Support said: "There's nothing you need to change for now, and we'll follow up here." Leave #24211 unchanged and hold every official submission. The observations below are historical; they do not authorize portal actions. Ringee.io/GitHub publication continues independently.

Research and authenticated Chrome form observations: **2–3 December 2026**. The current guideline page was read in full on 3 December. The dashboard was rechecked on **3 December** and still showed no shared templates and three remaining to creator verification. Recheck account-specific limits and the final form when submitting. No hidden submission API was used.

## Primary sources

- [n8n Creator Hub](https://n8n.notion.site/n8n-Creator-hub-7bd2cbe0fce0449198ecb23ff4a2f76f)
- [Template submission guidelines](https://n8n.notion.site/Template-submission-guidelines-9959894476734da3b402c90b124b1f77)
- [Sticky-note guide](https://n8n.notion.site/Add-sticky-notes-to-templates-2aa5b6e0c94f8058b0aefddd02655887)
- [Authenticated Creator Portal](https://creators.n8n.io/)
- [Official workflow library](https://n8n.io/workflows/)

## Observed account and form

| Item                 | Evidence and consequence                                                                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account              | Authenticated creator `edisonjpp`; no shared templates shown on its dashboard.                                                                                                                            |
| Node verification    | Ringee package **0.1.2** shown LIVE on Nodes. This does not make the creator verified.                                                                                                                    |
| Creator status       | Dashboard said to publish three more templates to become verified. Treat this as a new creator account.                                                                                                   |
| Current limit        | One pending submission at a time. Do not bypass the queue or create another account.                                                                                                                      |
| Verified tier        | Portal explained verification after three approved templates, batches of up to four and paid-template access. This account has not reached that tier.                                                     |
| Submission format    | “Share new template” accepts a workflow JSON upload. The portal explains that it generates the title and description from the JSON. No public n8n workflow URL was required in the observed initial step. |
| Pricing              | Free selected in the observed form. These files are free workflow exports. Calling and model services have their own usage costs.                                                                         |
| Confirmation         | Form includes agreement to Terms and acknowledgment of the submission guidelines. It was left unchecked.                                                                                                  |
| Final action         | “Submit for AI review” was disabled before upload/agreement. It was never clicked. The exact first-template JSON was uploaded on 3 December; Terms remained unchecked and submission stayed disabled.     |
| Profile requirements | Profile completeness and any later onboarding requirements have not been fully verified. Inspect them before submission; do not assume node verification satisfies them.                                  |

Current exception observed on 3 December: existing draft **24211** is at Finalize submission after automated review. This agent did not trigger that transition and has not clicked Submit for human review. No human-review date, approval date or official library URL is claimed.

## Quality requirements applied

The guidelines call for an original, useful workflow with enough context to set it up. They discourage default chatbot/API demonstrations, near-identical batches and unreviewed AI-generated output. Each candidate here solves a distinct operational problem and documents its actual dependencies and limits. Research informed the use cases; no other creator's workflow or description was copied.

Use the exact clean export in a fresh workflow. Verify every resource choice, expression, relevant branch, destination record and repeated delivery. The local/mock report is useful evidence but does not replace connected-service acceptance. Complete the live acceptance section of the QA report before claiming the workflow has been tested end to end.

Exports must omit credentials, private identifiers, private webhook URLs, pinned customer data and private execution history. Install the verified community package on the target environment. Provide its package name/version and installation instructions in the description. Built-in nodes and the verified Ringee package are the only node dependencies in this collection.

For community nodes, prepare a workflow image if the public preview cannot render the package. Each directory includes a generated SVG of the actual graph for review. At submission time inspect the portal's accepted image formats; provide a supported image of the final imported canvas when required. Do not invent an image-upload field or public image URL.

## Sticky notes and branding

Every export has a yellow overview at the upper left, between 100 and 300 words, with **How it works**, **Setup** and **Customization** headings. White section notes explain groups of nodes in fewer than 50 words. Notes identify service setup, billing gates, delayed results and the human review path. Node names explain business actions. The guides and images use Ringee branding without implying that an unpublished template is an official n8n listing.

The pages inspected did not establish a blanket permission for promotional copy or every UTM link. Keep a useful, restrained setup CTA. Inspect the portal-generated description, links and any review feedback before publication. Preserve attribution only where allowed; remove campaign parameters from the official description if requested. The Ringee website can retain its own transparent campaign links.

## Submission sequence after the catalog issue is resolved

1. Review the n8n support resolution and current creator-account slot. Leave #24211 unchanged unless the owner explicitly authorizes a specific response to new guidance.
2. Keep the remaining eleven exact JSON exports, descriptions, categories, keywords, prerequisites and diagrams ready. Existing local QA and Cloud imports are retained; do not claim complete live connected-service validation.
3. Obtain separate owner authorization for an official submission. Review generated metadata and any required terms through supported visible portal controls at that time.
4. Record actual submission/reference, review requests, approval and official publication URL only from observed evidence. Resume the prepared P0-first order as account limits permit.

No official-library links appear on Ringee pages before those URLs exist. No review timing or publication date is promised. Final authorization for the present release covers only GitHub/Ringee.io merge and deployment; official submissions remain pending.
