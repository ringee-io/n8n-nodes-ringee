# Remaining blockers

Updated 3 December 2026. Scope is the first appointment-confirmation template only. Completed local QA and Cloud imports are retained; the other eleven do not need more end-to-end testing now.

| Remaining item              | Required action                                                                                                                                                               | Status                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Calendar, Sheets and Slack  | Identify Google account and Slack workspace/channel; authorize each native OAuth consent. Select dedicated demo calendar/events, results tab and private team channel.        | Only Ringee is connected in Cloud; account/resource question pending.                                                        |
| Actual business destination | Reuse the existing genuine reminder results to observe the real Calendar colors, Sheet upsert and Slack notification. Keep calls disabled and every workflow inactive.        | Genuine result mapping passed; zero external writes so far.                                                                  |
| New telephone initiation    | Only if needed after destination acceptance, approve one controlled call with exact destination, purpose, duration and price.                                                 | No new call required for current read/destination checks; no billable call authorized. In-flight lifecycle remains untested. |
| Ringee.io deployment        | Review the first-template-only 10-file patch and build evidence, then authorize deployment of the exact accepted revision. Verify public page, JSON and SVG after deployment. | Prepared in isolated website checkout; not deployed.                                                                         |
| Official n8n submission     | Finish destination acceptance and inspect final generated metadata/profile. Approve external submission and Terms acceptance.                                                 | Exact clean JSON loaded in visible Creator Portal; Terms unchecked, not submitted. One pending slot observed.                |

GitHub commit/push authorization is already given. All twelve candidate JSON downloads are public on the scoped release branch with verified immutable links. No npm release, new API endpoint, credential rotation, additional account or submission-limit workaround is needed.

[Publication request](appointment-publication-request.md) · [Tracker](publication-tracker.json) · [QA evidence](live-acceptance.json)
