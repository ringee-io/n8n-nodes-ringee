# Remaining blockers and exact next actions

Status: 3 December 2026. Local implementation and mock validation are complete. Publication, live acceptance and official review are separate unfinished stages.

| Blocker | Exact next action | Dependency |
| --- | --- | --- |
| Authorized demonstration organization | Select its Ringee credential inside n8n or identify its existing secure credential location. The earlier request for a demo credential location has not been answered. Never paste a key into public files or chat output. | Current production capability and resource checks. |
| Production API freshness | With that credential, read capabilities, agents, caller resources, demo contact and existing demo call/result through the published node. Compare against the compatibility matrix. The unauthenticated capabilities endpoint returned 401; no fresh authenticated production verification is claimed. | A supported existing credential; read-only operations only. |
| Real external services | Connect dedicated demo Google Calendar/Sheets, Slack and HubSpot resources. Import the exact export and run the acceptance checklist in the QA report, starting with P0. | Authorized service credentials and test destinations. |
| Real telephone acceptance | Obtain explicit authorization identifying the controlled demonstration destination, caller, agent and a bounded number of calls. No paid calls are currently authorized. Existing demo call records can validate read paths without placing a call. | Owner authorization, demo workspace credits and real eligibility evidence. |
| Website checkout write/deploy | Review the 18-file overlay and patch. Applying it to the separate monorepo requires filesystem approval; deploying production requires explicit owner authorization. Run its standard frontend checks and confirm production URLs after deployment. | [Website instructions](website/README.md); no API changes required. |
| GitHub release | Review the scoped integration diff, then explicitly authorize commit and push to the existing public repository. Confirm each new raw JSON URL afterwards. No npm release is necessary for these templates. | Owner authorization; avoid unrelated unpublished runtime changes. |
| Creator profile and final form | Inspect profile completeness and the current account limit. Prepare a supported image of the final canvas if the community-node preview requires it. | Authenticated Chrome session; preserve the user's other tabs. |
| First n8n submission | Review appointment-confirmation JSON and copy, complete live acceptance, then obtain explicit final approval and Terms confirmation. Submit only through the visible portal and record the actual result. | Owner approval; one pending slot observed. |
| Remaining submissions | Submit the next candidate when a slot becomes available. Record review feedback, approval and publication independently. | n8n review state; do not create additional accounts. |
| Conversion measurement | Verify an actual demo registration journey and existing campaign persistence. Confirm a supported credential/first-call attribution source before reporting that funnel stage. | Approved analytics access and actual publication. |

Prepare and review P1 while P0 is awaiting these steps. Nothing requires modifying Ringee's production API or publishing a new community-node version. Do not substitute mocked results for live acceptance, and do not label a template published merely because its local page renders.
