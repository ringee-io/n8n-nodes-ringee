# Ringee commercial workflow distribution

Release candidate prepared **3 December 2026**. Twelve importable templates are implemented: five P0 and seven P1. Nine adapt existing Ringee templates and three add new use cases. All twelve have been imported into real local n8n and executed with the published Ringee package against a loopback mock. Live connected-service acceptance remains pending.

**These are release candidates. Live connected-service acceptance remains incomplete; no production deployment or official submission has occurred. No real telephone calls were placed.** The existing twelve starter downloads remain a separate public collection. The isolated GitHub candidate excludes unpublished runtime features.

## Review the deliverables

- [All twelve workflows, guides, examples and diagrams](../../workflows/commercial/README.md)
- [Existing template audit and reuse decisions](template-inventory.md)
- [Commercial priority matrix](commercial-priority-matrix.md)
- [Technical compatibility and limitations](technical-compatibility-matrix.md)
- [QA report and reproducible local checks](qa-report.md)
- [Clean export review](export-security-review.json) and [bundle file hashes](bundle-manifest.json)
- [Creator Portal requirements and observed account limits](official-n8n-submission-requirements.md)
- [Submission descriptions](submissions/README.md) and [metadata](submission-metadata.json)
- [Publication tracker](publication-tracker.md) and [machine-readable tracker](publication-tracker.json)
- [SEO metadata](seo-metadata.json)
- [Distribution and attribution](distribution-and-attribution-report.md)
- [Existing-site publication overlay and patch instructions](website/README.md)
- [Remaining blockers and exact next actions](remaining-blockers.md)

## First publication decision

The first candidate is [appointment confirmation](../../workflows/commercial/01-appointment-confirmation/README.md). It has a concrete Calendar outcome, a configurable reminder interval and stable event call keys. Its import file is [workflow.json](../../workflows/commercial/01-appointment-confirmation/workflow.json). The other four P0 templates are ready for connected-account acceptance alongside it; the seven P1 candidates are also implemented.

The observed creator account permits **one pending submission**. Submit appointment confirmation first after acceptance and owner approval. Wait for its review to free the slot before submitting lead qualification, instant inbound leads, missed-call recovery and the AI Agent tool. Preparing the remaining templates does not depend on that review.

`Validated` in this bundle always means the explicitly recorded local/mock scope. It does not mean live third-party acceptance, n8n Cloud execution, official approval or production readiness. Setup times are planning estimates; no timed live onboarding has been claimed.

## Maintaining the bundle

`workflows/catalog.json` is the metadata source. `npm run build:commercial` generates the JSON, guides, submission copy and SVG graphs; `npm run docs:templates` refreshes the main catalog documentation. `npm run prepare:commercial:website -- /path/to/ringee` generates the website overlay without changing that checkout. `npm run build:distribution` refreshes the index, matrices and metadata while preserving an existing publication tracker. Publication and review states must be updated only from evidence, using the distinct statuses in the tracker.

The checkout already contained unrelated source changes, including unpublished qualification features. Those changes are outside this distribution release. The templates target the actual published package, and the website patch contains no backend/API changes. Review and stage a scoped diff when publication is authorized; do not release the entire dirty checkout by accident.
