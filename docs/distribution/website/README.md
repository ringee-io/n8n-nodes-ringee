# Ringee website release overlay

This is an **18-file review overlay** for the existing Ringee Next.js marketing app. It has not been applied to the monorepo or deployed. Source `.ts`/`.tsx` files are stored with a `.txt` suffix here so this integration package's lint/type checks do not treat application code as node runtime code. `manifest.json` maps each artifact to its exact target and SHA-256.

## What changes

- Add twelve substantive, indexable `/integrations/n8n/templates/<slug>` pages using existing layouts, cards, links, metadata and JSON-LD infrastructure.
- Add the commercial collection to `/integrations/n8n` and retain the original starter library.
- Serve twelve real workflow JSON files under `/integrations/n8n/workflows/commercial/`.
- Include the new pages in the existing sitemap and use the site's canonical host.
- Reuse existing `integration_action_clicked` analytics and template-specific account campaign links. No new tracking service or production API change.

All official-library URLs remain null. No page implies that Ringee's own download is an approved n8n listing. Account links lead through the existing marketing registration flow.

## Review and apply after authorization

From the integration repository:

```sh
npm run build:commercial
npm run prepare:commercial:website -- /path/to/ringee
python3 scripts/prepare-commercial-website-patch.py /path/to/ringee
python3 scripts/prepare-commercial-website-patch.py /path/to/ringee --check
git -C /path/to/ringee apply --check /absolute/path/to/n8n-nodes-ringee/docs/distribution/website/ringee-website.patch
```

The Python script only reads the target checkout. It refuses source/artifact drift; it never writes into the monorepo. Review [manifest.json](manifest.json) and [ringee-website.patch](ringee-website.patch). After the owner authorizes the change and filesystem access, apply the reviewed patch in the monorepo, run that checkout's normal frontend checks and obtain deployment authorization. No commit, push or deployment is included in these commands.

```sh
git -C /path/to/ringee apply /absolute/path/to/n8n-nodes-ringee/docs/distribution/website/ringee-website.patch
```

When a public official n8n page exists, set that template's `commercial.officialUrl` in the catalog, regenerate the overlay and verify its link before the next website release. Do not regenerate over newer site work without reviewing the new source hashes and the patch.

## Local preview scope

The overlay was materialized into a disposable copy of the existing frontend with its installed dependencies. A local Next.js preview rendered the appointment page on desktop and a 393 × 852 mobile viewport. The review checked heading hierarchy, readable setup content, download/account CTAs and horizontal layout. Automated HTTP checks cover all twelve pages, downloads, canonicals, the collection and sitemap; see the [QA report](../qa-report.md).

The preview used a **disposable-only public-route middleware and system fonts** to avoid local authentication and remote-font setup. Production middleware, auth, fonts and customer routes are absent from this patch. The copied legacy demo video's large asset was excluded from the disposable preview. Preview browser warnings included existing metadata/hydration diagnostics; this is not a claim of a clean full production build or authenticated journey. Run the normal frontend build in its proper environment before deployment.

The original monorepo remains unchanged by this work. Existing analytics campaign persistence and production conversion joins still need the acceptance described in the [attribution report](../distribution-and-attribution-report.md).
