# Ringee commercial workflow distribution

Release candidate prepared **3 December 2026**. Twelve importable templates are implemented: five P0 and seven P1. Nine adapt existing Ringee templates and three add new use cases. All twelve have been imported into real local n8n and executed with the published Ringee package against a loopback mock. All twelve also imported successfully into n8n Cloud 2.49.7. The owner has limited further live acceptance to the first appointment-confirmation template.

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

The first candidate is [appointment confirmation](../../workflows/commercial/01-appointment-confirmation/README.md). It has a concrete Calendar outcome, a configurable reminder interval and stable event call keys. Its import file is [workflow.json](../../workflows/commercial/01-appointment-confirmation/workflow.json). Native production reads and original result mapping passed against genuine historical confirmed/cannot_attend calls. Calendar/Sheets/Slack destination acceptance is pending. The other eleven retain their completed local QA and Cloud imports; additional end-to-end testing is deferred. See the [concrete publication request](appointment-publication-request.md) and [sanitized live evidence](live-acceptance.json).

The observed creator account permits **one pending submission**. Submit appointment confirmation first after acceptance and owner approval. Wait for its review to free the slot before submitting lead qualification, instant inbound leads, missed-call recovery and the AI Agent tool. Preparing the remaining templates does not depend on that review.

`Validated` means only the explicitly recorded scope. The tracker separates mocked validation, production API reads, Cloud imports/executions, connected services and actual telephone calls. It does not imply official approval or complete production acceptance. Setup times are planning estimates; no timed live onboarding has been claimed.

## Maintaining the bundle

`workflows/catalog.json` is the metadata source. `npm run build:commercial` generates the JSON, guides, submission copy and SVG graphs; `npm run docs:templates` refreshes the main catalog documentation. `npm run prepare:commercial:website -- /path/to/ringee` generates the website overlay without changing that checkout. Base generators do not replace live acceptance evidence. Review their output before regenerating over the curated first-template submission description and current publication state. Publication and review states must be updated only from evidence, using the distinct statuses in the tracker.

The checkout already contained unrelated source changes, including unpublished qualification features. Those changes are outside this distribution release. The templates target the actual published package, and the website patch contains no backend/API changes. Review and stage a scoped diff when publication is authorized; do not release the entire dirty checkout by accident.
