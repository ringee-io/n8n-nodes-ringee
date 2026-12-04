# Commercial collection website patch

Prepared **4 December 2026** against production main `b746fef5f05dfcc7fc0cc38ee347fe23a232f492`. [Website PR #189](https://github.com/ringee-io/ringee-app/pull/189) adds the remaining eleven commercial templates to the existing Ringee marketing app. The [GitHub collection PR #8](https://github.com/ringee-io/n8n-nodes-ringee/pull/8) must merge first so guide and review links resolve on main. Final merge/deployment authorization is pending.

The overlay has **31 manifest entries**, reusing six existing frontend files, the first exact JSON/SVG, the existing template route, account-link behavior, collection and sitemap. Its patch changes **25 website files**: eleven new JSON/SVG pairs, collection data, the shared page's setup/review links and disclosures, and exact-path formatting exclusions. It introduces no package dependency, production API, authentication or middleware change.

Each page provides a download CTA, Ringee signup CTA with template attribution, prerequisites, setup instructions, synthetic examples, exact graph, FAQ, integration limits and GitHub guide link. Existing metadata/canonical, SoftwareSourceCode JSON-LD and sitemap mapping apply to all twelve. Official n8n links remain absent until real official URLs exist.

## Reproduce the reviewed overlay

Use a clean checkout of the recorded website base, before applying the patch:

```sh
node scripts/prepare-commercial-website.mjs /path/to/ringee --eligible-only
python3 scripts/prepare-commercial-website-patch.py /path/to/ringee
python3 scripts/prepare-commercial-website-patch.py /path/to/ringee --check
```

`--eligible-only` accepts recorded evidence sufficient for publication preparation and disclosed untested integrations. It does not mark live acceptance complete or grant merge/deployment permission. The manifest records preparation eligibility separately from final authorization.

## Validation and rollout

Retain the previous all-twelve production build/95 frontend tests and first-template HTTP evidence in [qa-evidence.json](qa-evidence.json) and the [QA report](../qa-report.md). The new [collection integrity evidence](../collection-integrity-evidence.json) verifies all twelve workflow hashes against retained runtime and Cloud records, identical website download/diagram bytes, unchanged first-template files and community-node runtime, SEO content, inherited routes and account attribution. Focused source formatting passed. Local lint could not start in the reused dependency tree because of an existing ESLint/AJV incompatibility; clean PR CI validates the release revision.

Required website CI, CodeQL and Vercel preview checks must pass on head `968f552ea4b088380e0f4bb42bdca8b2199bae1d`. No completed runtime scenario or Cloud import is repeated. Production HTTP verification for the eleven new pages follows final authorization and deployment through the existing **ringee-frontend** project in **publica-2fdcd970**; preserve www.ringee.io and ringee.io. Record real publication dates and deployment evidence only after observing success.

The current support incident affects official n8n submissions only. Leave #24211 unchanged; no resubmission, new npm version or phone call is part of this release.
