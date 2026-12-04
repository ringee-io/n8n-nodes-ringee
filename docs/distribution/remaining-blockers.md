# Remaining publication actions

Updated **4 December 2026**. All twelve templates have retained local/mock validation and successful inactive Cloud imports. The first is already published on Ringee.io and GitHub main. Eleven more are prepared with template-specific live integration gaps disclosed.

| Channel              | Gate                                               | Next action                                                                                                                                                                                                                   |
| -------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub main          | Publication PR CI and final owner authorization    | Review and merge the collection PR after all required checks pass.                                                                                                                                                            |
| Ringee.io            | Website PR CI and final owner authorization        | Merge the website PR after the GitHub collection; deploy the reviewed revision through the existing ringee-frontend production project. Verify all twelve pages, exact downloads, diagrams, metadata, collection and sitemap. |
| Official n8n library | External catalog rejection under n8n investigation | Leave #24211 unchanged. Hold all official submissions until support resolves the incident and the owner authorizes the next submission.                                                                                       |

n8n support confirmed **0.1.2 is correctly verified/listed**, internally escalated #24211 and said: "There's nothing you need to change for now, and we'll follow up here."

Untested integrations are disclosed in the [risk review](template-risks.md) and customer setup guides. They are not additional development or demonstration-account requirements for preparing this distribution. No additional phone calls, new npm release, HTTP replacement, production API changes or #24211 edits are included.

[Concrete publication request](collection-publication-request.md) · [Tracker](publication-tracker.json) · [Retained QA](qa-report.md)
