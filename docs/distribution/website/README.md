# First appointment-template website patch

The current manifest and patch prepare **only 01-appointment-confirmation** for the existing Ringee marketing app. Ten files: six frontend source files, the exact JSON, its SVG diagram, and the frontend’s already-locked react-resizable dependency plus the three-line importer lock entry needed for a production build. Other candidate assets may remain in this review bundle; only manifest entries belong to this release patch.

The patch adds the first commercial card to /integrations/n8n, one template route, setup/prerequisites/limits, the actual workflow diagram, working downloads, account attribution, metadata, JSON-LD and sitemap. It preserves the existing starter library. Official-library links remain absent until an official publication URL exists. The public candidate acceptance tracker is linked explicitly.

Preparation used an isolated copy. The owner’s original Ringee checkout is unchanged. No production deployment has occurred. Connected-service acceptance and explicit deployment approval remain required.

## Prepare and review

```sh
node scripts/prepare-commercial-website.mjs /path/to/ringee --template=01-appointment-confirmation
python3 scripts/prepare-commercial-website-patch.py /path/to/ringee
python3 scripts/prepare-commercial-website-patch.py /path/to/ringee --check
```

Use `--eligible-only` with the template argument when preparing an accepted production release. It refuses to change the overlay until the tracker records connected-service acceptance, complete Cloud execution and release eligibility. The current artifact is a review candidate, not a deployment authorization.

The original twelve-page isolated production build passed, together with 95 existing frontend tests, lint and full TypeScript checks. Those completed suites are retained. The current first-template-only build and HTTP integrity checks are recorded in [qa-evidence.json](qa-evidence.json). Production middleware and fonts were retained. Clerk values were used only in subprocess memory from the existing local environment, never copied into this bundle. No authenticated customer journey or conversion count is claimed.

Review [manifest.json](manifest.json) and [ringee-website.patch](ringee-website.patch). Both source and overlay SHA-256 values are verified by the Python helper. After acceptance and explicit deployment approval, apply the exact patch through the site’s existing release process; verify the public page, JSON, diagram, collection and sitemap.
