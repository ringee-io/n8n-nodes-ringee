# Publication tracker

Updated **3 December 2026**. The first appointment-confirmation template is publicly available on Ringee.io and GitHub. Its official n8n submission is **pending human review**.

| Channel         | Verified status                                                      | URL                                                                                                                                                                                                                                                                            |
| --------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ringee.io       | Production deployed; page, exact JSON and SVG return HTTP 200        | [Public template](https://www.ringee.io/integrations/n8n/templates/01-appointment-confirmation)                                                                                                                                                                                |
| Ringee download | Matches validated SHA-256; inactive, no credentials or pinned data   | [Workflow JSON](https://www.ringee.io/integrations/n8n/workflows/commercial/01-appointment-confirmation.json)                                                                                                                                                                  |
| GitHub          | PR #9 merged to main after required CI passed                        | [Setup and source](https://github.com/ringee-io/n8n-nodes-ringee/tree/main/workflows/commercial/01-appointment-confirmation) · [Stable JSON](https://raw.githubusercontent.com/ringee-io/n8n-nodes-ringee/main/workflows/commercial/01-appointment-confirmation/workflow.json) |
| Official n8n    | Submission **24211** confirmed; dashboard Pending → **UNDER REVIEW** | [Creator Portal record](https://creators.n8n.io/workflows/24211/edit)                                                                                                                                                                                                          |

Website PR [#188](https://github.com/ringee-io/ringee-app/pull/188) merged after green CI. Production commit: `b746fef5f05dfcc7fc0cc38ee347fe23a232f492`. [Production deployment](https://ringee-frontend-mdnuasgis-publica-2fdcd970.vercel.app). Node publication commit: `69db30fd5506a1e6eef0e9775fbcc242c1bd723d`.

Submitted for human review on **3 December 2026**. The visible portal confirmed “Template submitted” and then displayed UNDER REVIEW in Pending. This is not n8n approval or an official-library publication. Approval date and official publication URL remain null.

The owner accepted documented local/production-read-only evidence and unverified live-operation limits. Calendar intake is a customer setup requirement; optional Calendar colors, Sheets copies and Slack alerts must be configured or removed/reconnected as documented. No additional call, credential connection or npm package version was initiated. The other eleven templates were not modified.

[Machine-readable tracker](publication-tracker.json) · [Publication evidence](publication-evidence.json) · [Accepted scope](appointment-publication-request.md).
