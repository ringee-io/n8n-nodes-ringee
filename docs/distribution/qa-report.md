# Appointment confirmation: accepted QA scope

Updated 3 December 2026. Scope is only 01-appointment-confirmation. Workflow JSON SHA-256: 32e6e09d3eddd1ddfb3d43b8f742473e4f182f8d760a366680bf4b6f385827f8. The unchanged export remains inactive, calls disabled, without credentials or pinned data.

- Existing local validation used actual n8n 2.49.7 and published Ringee 0.1.2 with loopback Ringee mocks and service fixtures. Success, permission/hour holds, delayed/missing results, queued cancellation, provider/DNC failures and lost/read-error handling were covered in the prior recorded suite. No second paid initiation is scheduled after an ambiguous result.
- The exact export imported into a fresh n8n Cloud 2.49.7 workflow. Native Ringee credentials, selectors and variable mapper reached the authorized production organization.
- Seven native read-only operations completed successfully. Original template result-read, final-status and business-result nodes processed genuine historical confirmed/cannot_attend reminder records with the correct routes and intended Calendar colors.
- Zero new phone calls and zero external writes occurred in acceptance. Actual Calendar intake, Ringee contact upsert/new initiation and elapsed waits retain local/fixture coverage, not fresh live coverage. Calendar color update, Sheets upsert and Slack post were not live-tested.
- The owner accepted these disclosed limits for publication. Optional writes require no new demonstration connections. Customer setup must configure the Calendar source and every output retained, or remove/reconnect optional outputs as described in the guide. This is not a full live end-to-end test claim.

See [sanitized production evidence](live-acceptance.json), [setup and optional outputs](../../workflows/commercial/01-appointment-confirmation/README.md) and [remaining actions](remaining-blockers.md). No extra tests or phone calls for the other eleven commercial candidates were run for this release.
