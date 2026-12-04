# Ringee commercial workflow distribution

Updated **4 December 2026**. **All twelve commercial templates are live on https://www.ringee.io and public GitHub main.** Both publication PRs were merged by the owner; the existing production deployment is Ready. Anonymous production page/download checks, exact JSON hashes, metadata, links and signup CTAs passed. See the [completed publication tracker](publication-tracker.md) and [production evidence](collection-publication-evidence.json).

n8n support confirmed that **v0.1.2 is correctly listed as verified** and internally escalated the catalog rejection of **#24211**. Support said: "There's nothing you need to change for now, and we'll follow up here." That submission stays unchanged. All official n8n submissions remain held; Ringee.io and GitHub distribution proceed independently.

## Review the collection

- [Twelve workflows, setup guides, examples and diagrams](../../workflows/commercial/README.md)
- [Publication tracker](publication-tracker.md) and [machine-readable state](publication-tracker.json)
- [Final publication request and rollout](collection-publication-request.md)
- [Template-specific risks and untested external integrations](template-risks.md)
- [Retained QA report](qa-report.md), [102 runtime scenarios](qa-evidence.json), [Cloud imports](cloud-import-evidence.json) and [read-only production acceptance](live-acceptance.json)
- [Clean export review](export-security-review.json), [bundle hashes](bundle-manifest.json), [compatibility](technical-compatibility-matrix.md) and [priority matrix](commercial-priority-matrix.md)
- [SEO metadata](seo-metadata.json), [acquisition and attribution](distribution-and-attribution-report.md) and [existing-site overlay](website/README.md)
- [Prepared official submission copy](submissions/README.md), [metadata and hashes](submission-metadata.json), and [recorded portal requirements](official-n8n-submission-requirements.md)

## Evidence and publication scope

Reuse the completed **556-test workspace baseline**, **102 local runtime scenarios**, **nine additional safety checks**, **twelve successful n8n Cloud imports**, and the existing website implementation. The isolated candidate previously passed 542 tests; it excludes unrelated unpublished node work included in the 556-test workspace. CI on the publication PRs checks the actual release revisions. No completed runtime scenarios, Cloud imports or live integrations are rerun for distribution.

Local mocked services and inactive imports do not prove complete live connected-service behavior. The review records the actual gaps for Google Calendar/Sheets, HubSpot, Slack, authenticated intake, event delivery, model tools and fresh calling lifecycles per template. Shared read-only Ringee production checks and genuine historical reminder outcomes remain separate evidence. Zero new calls are authorized or needed.

## Release boundaries

The release contains marketing pages, exact JSON downloads, diagrams, guides, catalog metadata and publication records. It uses native Ringee nodes from published **0.1.2**. It changes no community-node runtime, npm version, production API or #24211 submission. All exports remain inactive, credential-free and unchanged from their validated hashes. Merge the GitHub collection before deploying the website so its guide and review links resolve on main.

`workflows/catalog.json` remains the metadata source. `npm run docs:templates` updates catalog documentation. Website preparation uses `node scripts/prepare-commercial-website.mjs /path/to/ringee --eligible-only` and the overlay hash/patch helper. Do not regenerate workflow JSON or overwrite publication history to perform this release. The owner completed both merges and production is verified; official n8n submissions remain held.
