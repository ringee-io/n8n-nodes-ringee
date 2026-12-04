> **Completed 4 December 2026:** the owner merged PR #8 and PR #189. The existing production deployment is Ready on https://www.ringee.io, and all twelve public pages/downloads passed final verification. See the [tracker](publication-tracker.md) and [production evidence](collection-publication-evidence.json). The original request below is retained as release history; no authorization remains pending for these completed actions. Official n8n submissions stay held.

# Commercial collection publication request

Prepared **4 December 2026**. Scope: publish the remaining **eleven** commercial templates on Ringee.io and GitHub main, bringing the public collection to twelve. The first appointment template remains unchanged.

## Reviewable changes

- **GitHub:** continue [PR #8](https://github.com/ringee-io/n8n-nodes-ringee/pull/8), synchronized with the published first template and catalog incident. Add the remaining exact workflow exports, per-template setup guides, fictional examples, diagrams, catalog entries, submission copy, and risk/evidence records.
- **Website:** [PR #189](https://github.com/ringee-io/ringee-app/pull/189) extends the existing /integrations/n8n collection and dynamic template route with the remaining eleven entries and exact downloads/diagrams. Reuse metadata, canonical URLs, SoftwareSourceCode JSON-LD, sitemap inclusion, account CTAs and template-level acquisition attribution. Link each setup guide and integration review on GitHub.
- **Official library:** all twelve submission packages remain prepared. #24211 is blocked by an external catalog issue internally escalated by n8n; no edit, resubmission or new official submission is authorized.

## Validation and limits

Reuse the 556-test workspace baseline (542 in the isolated publication candidate), 102 runtime scenarios, nine extra safety checks, twelve successful Cloud imports, and existing website build/QA. CI must pass for the exact publication PR revisions. Verify package/runtime identity and all twelve export hashes. Do not repeat runtime scenarios, Cloud imports or initiate a phone call.

The [risk review](template-risks.md) lists every template's untested external operations. Live Google, HubSpot, Slack, intake/event delivery, AI-model behavior, fresh calling and elapsed asynchronous transitions have not been demonstrated end to end where stated. Publication with those disclosures does not change any live-test flag. Setup estimates are planning estimates; acquisition metrics remain unmeasured until observed.

## Authorized rollout after final approval

1. Confirm both PR heads and every required check are green; ensure no community-node runtime, npm version or API changes are in either diff.
2. Merge the GitHub collection PR. Verify main exposes all twelve guides, JSON files, diagrams and risk records with the retained hashes.
3. Merge the website PR and deploy that merged revision using the existing **ringee-frontend** project in **publica-2fdcd970**, preserving www.ringee.io and ringee.io.
4. Check all twelve template URLs, JSON and SVG downloads, unique SEO metadata/canonical links, JSON-LD, collection, sitemap and account CTAs. Verify unknown slugs return 404. Record the deployed commit and evidence in the tracker only after observing success.
5. Keep n8n submissions on hold and #24211 unchanged. After n8n resolves the catalog incident, review its response and current creator slot, then request submission authorization separately.

**Final authorization pending:** merge the two reviewed collection PRs after passing CI and deploy the website revision. No official n8n submission, npm release, production API change, account message or phone call is included.

Website review head: `968f552ea4b088380e0f4bb42bdca8b2199bae1d`. The corresponding GitHub collection head and CI status are recorded in the PR checks.
