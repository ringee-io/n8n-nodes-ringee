# Lead Qualification release candidate

Prepared 4 December 2026. Candidate **0.2.0-rc.1**; recommended stable version **0.2.0**. This package has not been published. Verified npm/n8n Cloud **0.1.2** remains the public contract.

## Changes from the published package

| Surface                    | Candidate change                                                                                                                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Resource                   | Existing AI Voice Agent; no new resource                                                                                                                                                                                        |
| Create Qualification Agent | POST /api/v1/ai-voice-agents with name, lead_qualification type, a BANT/basic/B2B/real-estate/agency/SaaS/custom template and optional configuration. Creates a draft; does not call anyone.                                    |
| Update Qualification       | PATCH /api/v1/ai-voice-agents/:id/qualification; full configuration replacement. Human confirmation required; hidden from and refused during AI tool execution.                                                                 |
| Get Qualification Results  | GET /api/v1/ai-voice-agents/qualification/results; existing Return All/Limit pagination, agent ID, classification, minimum/maximum score and status filters.                                                                    |
| Agent filter               | Adds lead_qualification to Get Many; existing filter values preserved.                                                                                                                                                          |
| Call result                | Optional qualification object and qualification_configuration_version; existing fields unchanged.                                                                                                                               |
| Trigger                    | Adds lead.qualification.completed, lead.qualification.updated, lead.qualified and lead.disqualified. HMAC/timestamp/replay checks unchanged; signed qualification payloads support data.agentId as well as enriched data.agent. |
| Credentials                | Existing Ringee API key; existing signing secret for triggers. No organization selector or new secret.                                                                                                                          |
| Package                    | No runtime dependencies; n8n node type version remains 1. 27 actions and 13 events in the candidate, compared with 24 and 9 in published 0.1.2.                                                                                 |

## Backend evidence and limits

Ringee GitHub main contains the public controller, `leadQualification` capability, DTO validation, scoring service, tenant-scoped repositories and outbound event specifications. The public controller reuses CustomIntegrationApiKeyGuard; identity comes from the integration key. Configuration validation requires a current organization administrator and rejects personal workspaces. Agent reads/updates load workspace-owned resources. Result listing rechecks membership and limits non-administrators to their own calls; organization filters remain in the repository. A foreign ID is never an authorization claim.

The service persists configuration versions on agents and snapshots on calls. Creation returns a draft; activation and provider setup remain in Ringee. Scoring uses persisted answers; unknown/no-answer results are not fabricated as Cold. Completion and administrator overrides enqueue the four events through the existing signed outbound delivery mechanism and durable deduplication keys. Declaring event names in the node is not evidence that production has delivered them.

New operations do not place calls. Existing Start Call still requires idempotentCalls and a stable key, and retains Ringee’s DNC, credit, concurrency and queue admission. Configured qualification actions may cause later server-side work when an agent runs; review those actions before replacing configuration. No monetary cap is promised by this node.

Production qualification capability, authenticated route reads, organization/admin refusal checks and actual event emission have **not been independently accepted in this audit**. Existing production API requests without credentials return 401. That establishes authentication, not feature readiness. No production write, real call, deployment or event override was performed. AWS infrastructure inspection is outside this audit at the owner’s direction.

No backend source PR is needed for the reviewed routes: the implementation already exists in Ringee main. Whether a production deployment is required remains unconfirmed until authenticated capability checks establish the deployed feature. Do not infer deployment from GitHub main.

## Release gates

1. Keep this PR separate from template/documentation maintenance. Do not merge or publish without owner approval.
2. Confirm production advertises leadQualification and read templates/results with an authorized integration credential. Confirm admin/member/foreign-workspace behavior in dedicated test workspaces using existing nonbillable fixtures; do not initiate real calls.
3. Confirm recorded production or dedicated staging qualification event deliveries for all four events, including signed payload shape and direct/enriched agent references. HMAC mock tests prove node handling, not production emission.
4. Review manual qualification schema/migrations in Ringee and deploy only if needed and separately authorized. Run the node’s complete validation, formatting, scanner and package-install check.
5. With approval, choose the final version 0.2.0, release through GitHub Actions with provenance, scan the published package, and verify n8n’s catalog/Cloud version before advertising these operations.

Neither the twelve commercial templates nor n8n submission #24211 are modified by this candidate.
