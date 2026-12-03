#!/usr/bin/env node
/** Read-only checks of the disposable local website overlay; never probes customer/auth routes. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4313');
const production = process.argv.includes('--production');
if (!['127.0.0.1', 'localhost'].includes(base.hostname)) throw new Error('Use a loopback preview');
const site = 'https://www.ringee.io';
const templateSlug = process.argv.find((arg) => arg.startsWith('--template='))?.slice(11);
const templates = JSON.parse(readFileSync(join(root, 'workflows/catalog.json'))).templates.filter(
	(t) => t.commercial && (!templateSlug || t.commercial.slug === templateSlug),
);
if (!templates.length) throw new Error('No matching template selected');
const seo = JSON.parse(readFileSync(join(root, 'docs/distribution/seo-metadata.json'))).pages;
const sha = (text) => createHash('sha256').update(text).digest('hex');
async function get(path, expected = 200) {
	const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(55000) });
	if (response.status !== expected) throw new Error(path + ': HTTP ' + response.status);
	return response.text();
}
const pages = [];
for (const t of templates) {
	const slug = t.commercial.slug,
		path = '/integrations/n8n/templates/' + slug;
	const html = await get(path);
	const title = seo.find((p) => p.slug === slug).title;
	if (!html.includes('<title>' + title + '</title>')) throw new Error('Wrong title: ' + slug);
	if ((html.match(/<h1(?:\s|>)/g) ?? []).length !== 1 || !html.includes(t.title + '</h1>'))
		throw new Error('Heading: ' + slug);
	if (!html.includes('rel="canonical" href="' + site + path + '"'))
		throw new Error('Canonical: ' + slug);
	const download = '/integrations/n8n/workflows/commercial/' + slug + '.json';
	const bytes = await get(download),
		source = readFileSync(join(root, 'workflows', t.file), 'utf8');
	if (sha(bytes) !== sha(source)) throw new Error('Download hash mismatch: ' + slug);
	if (JSON.parse(bytes).active !== false) throw new Error('Active download: ' + slug);
	if (!html.includes('href="' + download + '"')) throw new Error('Missing download link: ' + slug);
	const diagramPath = '/integrations/n8n/workflows/commercial/' + slug + '.svg';
	const diagram = await get(diagramPath);
	const sourceDiagram = readFileSync(
		join(root, 'workflows', dirname(t.file), 'workflow.svg'),
		'utf8',
	);
	if (sha(diagram) !== sha(sourceDiagram)) throw new Error('Diagram hash mismatch: ' + slug);
	if (!html.includes('data="' + diagramPath + '"') || !html.includes('href="' + diagramPath + '"'))
		throw new Error('Missing workflow diagram: ' + slug);
	for (const [key, value] of Object.entries({
		utm_source: 'n8n',
		utm_medium: 'template',
		utm_campaign: 'ringee_workflows',
		utm_content: slug,
	})) {
		if (!html.includes(key + '=' + value))
			throw new Error('Missing campaign field: ' + slug + ' ' + key);
	}
	const ld = [
		...html.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
	].map((m) => JSON.parse(m[1]));
	const code = ld.find((x) => x['@type'] === 'SoftwareSourceCode');
	if (code?.url !== site + path || code.downloadUrl !== site + download)
		throw new Error('Structured data: ' + slug);
	if (html.includes('>Official n8n listing</')) throw new Error('Premature official link: ' + slug);
	pages.push({
		slug,
		httpStatus: 200,
		uniqueTitle: title,
		canonical: site + path,
		downloadSha256: sha(bytes),
		diagramSha256: sha(diagram),
		structuredData: true,
		accountCampaign: true,
	});
	console.log(slug + ': page, download, canonical, structured data and campaign OK');
}
const index = await get('/integrations/n8n');
const sitemap = await get('/sitemap.xml');
for (const page of pages) {
	if (!index.includes('/integrations/n8n/templates/' + page.slug))
		throw new Error('Index link missing: ' + page.slug);
	if (!sitemap.includes(page.canonical)) throw new Error('Sitemap missing: ' + page.slug);
}
await get('/integrations/n8n/templates/unknown-template', 404);
const report = {
	verifiedOn: '2026-12-03',
	scope: production
		? 'Isolated Next.js production build with unchanged production middleware and fonts. Read-only marketing routes, downloads and diagrams; no authenticated customer journeys.'
		: 'Disposable local Next.js preview. Production auth middleware/fonts unchanged and not exercised.',
	indexStatus: 200,
	sitemapStatus: 200,
	unknownSlugStatus: 404,
	pages,
};
writeFileSync(
	join(root, 'docs/distribution/website/qa-evidence.json'),
	JSON.stringify(report, null, 2) + '\n',
);
console.log(
	'Verified ' +
		pages.length +
		' selected pages and download hashes, collection, sitemap and unknown-slug handling.',
);
