#!/usr/bin/env node
/** Rebuild catalog-derived review metadata. Existing publication history is never reset. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'docs/distribution');
mkdirSync(out, { recursive: true });
const catalog = JSON.parse(readFileSync(join(root, 'workflows/catalog.json'), 'utf8')).templates;
const templates = catalog.filter((t) => t.commercial);
const starters = catalog.filter((t) => !t.commercial);
const existingTrackerPath = join(out, 'publication-tracker.json');
const recordedTracker = existsSync(existingTrackerPath)
	? JSON.parse(readFileSync(existingTrackerPath, 'utf8'))
	: null;
const allPublished =
	recordedTracker?.templates?.length === 12 &&
	recordedTracker.templates.every(
		(t) =>
			t.ringeeWebsiteStatus === 'Published on Ringee' && t.githubStatus === 'Published on GitHub',
	);
const publicationSummary = allPublished
	? 'All twelve commercial templates are published on Ringee.io and GitHub. Official n8n submissions remain held for the external catalog investigation; #24211 is unchanged.'
	: 'Use the channel-specific publication states in the tracker; do not infer approval from local implementation.';
const sha = (text) => createHash('sha256').update(text).digest('hex');
const write = (file, text) => writeFileSync(join(out, file), text);
const mergeRecorded = (recorded, generated) => {
	if (generated === null && recorded !== undefined) return recorded;
	if (Array.isArray(generated) && Array.isArray(recorded)) {
		if (generated.every((entry) => entry && typeof entry === 'object' && entry.slug))
			return generated.map((entry) =>
				mergeRecorded(
					recorded.find((old) => old.slug === entry.slug),
					entry,
				),
			);
		return generated;
	}
	if (generated && typeof generated === 'object' && !Array.isArray(generated)) {
		if (
			recorded?.portalPreparation?.draftReference === '24211' &&
			recorded.workflowSha256 === generated.workflowSha256
		)
			return recorded;
		const result = { ...(recorded && typeof recorded === 'object' ? recorded : {}) };
		for (const [key, value] of Object.entries(generated))
			result[key] = mergeRecorded(result[key], value);
		if (
			typeof recorded?.workflowSha256 === 'string' &&
			typeof generated.workflowSha256 === 'string' &&
			recorded.workflowSha256 !== generated.workflowSha256
		) {
			const { sourceAcceptanceHistory = [], ...previousSource } = recorded;
			result.sourceAcceptanceHistory = [
				...sourceAcceptanceHistory.filter(
					(entry) => entry.workflowSha256 !== previousSource.workflowSha256,
				),
				previousSource,
			];
			result.readyForLaterSubmission = false;
			result.requiresFreshAcceptance = true;
			result.currentSubmissionState =
				'Changed source; fresh acceptance required. Official n8n submission remains held.';
		}
		return result;
	}
	return generated;
};
const json = (file, data) => {
	const path = join(out, file);
	const recorded = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
	write(file, JSON.stringify(mergeRecorded(recorded, data), null, 2) + '\n');
};
const link = (t) => `[${t.title}](../../workflows/${dirname(t.file)}/README.md)`;
const table = (header, rows) =>
	'| ' +
	header.join(' | ') +
	' |\n| ' +
	header.map(() => '---').join(' | ') +
	' |\n' +
	rows.map((row) => '| ' + row.join(' | ') + ' |').join('\n') +
	'\n';

const audit = {
	'00-quick-start-first-ai-call':
		'Keep as the short activation path; it does not replace a commercial business workflow.',
	'01-ai-appointment-reminder':
		'Adapted into commercial 01: explicit permission/timezone gates, configurable window, serial cap and actual Calendar result.',
	'02-automatic-lead-qualification':
		'Adapted into commercial 02: supported outcomes and honest analysis readiness, with no unpublished qualification-score dependency.',
	'03-missed-meeting-follow-up':
		'Reused as a booking/follow-up pattern for commercial 09; genuine meeting event synchronization replaces inferred appointment objects.',
	'04-facebook-lead-ads-ai-call':
		'Adapted into commercial 03: authenticated generic intake and documented native-form/CRM mapping examples.',
	'05-hubspot-lead-calling':
		'Adapted into commercial 06: due activities, stage gate, supported HubSpot fields and stable follow-up task queue.',
	'06-automated-missed-call-callback':
		'Adapted into commercial 04: direction lookup, separate permission evidence and caller/day key prevent callback loops.',
	'07-ai-receptionist':
		'Adapted into commercial 08: receptionist remains inside Ringee; signed events, actual analysis and CRM/Slack handoff.',
	'08-gohighlevel-lead-automation':
		'Retained as a service-specific starter. No extra commercial clone; supported generic authenticated intake serves the wider use case.',
	'09-call-transcripts-to-slack':
		'Adapted into commercial 07: read the full detail, distinguish transcript/analysis readiness and avoid sharing full transcripts by default.',
	'10-ai-agent-that-makes-phone-calls':
		'Adapted into commercial 05: actual native Ringee AI tool, fixed authorized billable parameters and deterministic result reconciliation.',
	'alt-01-ai-appointment-reminder-http-request':
		'Retained as a fallback reference. The commercial collection uses the verified Ringee node wherever supported.',
};
write(
	'template-inventory.md',
	`# Template inventory and reuse audit\n\nAudited 2–3 December 2026. The existing catalog contains **${starters.length} starter entries**, including one HTTP fallback. Their JSON, node configuration, idempotency, sticky notes and documentation were inspected before creating the new collection. All existing paths are preserved.\n\nThe existing starter downloads on the Ringee integration page were fetched and parsed, and the public GitHub catalog was inspected. They remain separate from the twelve new commercial candidates. Existing catalog flags describe an older local QA state and do not prove that a public file matches the current dirty checkout. No existing file is called production-ready merely because its download works.\n\n## Existing collection\n\n${table(
		['Existing template', 'Decision and gap addressed'],
		starters.map((t) => [
			`[${t.id}](../../workflows/${t.file})`,
			audit[t.id] ?? 'Retained and reviewed; see the catalog for its original scope.',
		]),
	)}\n## Commercial collection\n\n${table(
		['Priority', 'Candidate', 'Reuse', 'Artifacts'],
		templates.map((t) => [
			t.commercial.priority,
			link(t),
			t.commercial.reusedFrom ?? 'New use case',
			`[JSON](../../workflows/${t.file}) · [Example](../../workflows/${dirname(t.file)}/example-input.json) · [Graph](../../workflows/${dirname(t.file)}/workflow.svg)`,
		]),
	)}\nNine adaptations reuse the existing business patterns and supported node operations. Invoice reminders, controlled sheet calling and reporting are three new use cases. The old Facebook and GoHighLevel variants remain available; the commercial collection avoids another near-identical integration clone.\n\nThe major gaps were source permission/timezone validation, bounded work, delayed analysis, duplicate events, callback recursion, safe AI tool authorization and clear commercial setup. The new graphs share tested lifecycle logic but have different triggers, destinations and business outcomes. No production API was modified.\n`,
);

const intents = {
	appointment:
		'Reduce appointment follow-up work and make attendance responses visible on the existing event.',
	qualification: 'Give a sales owner supported booking/callback outcomes from opted-in leads.',
	speed: 'Respond to eligible inbound requests and hand human follow-up to sales.',
	callback: 'Recover eligible missed inquiries without an uncontrolled callback loop.',
	agent: 'Sell a repeatable agent capability with explicit call authorization.',
	followup: 'Turn due CRM activities into recorded conversations and follow-up work.',
	summary: 'Replace manual CRM call-note entry with actual available analysis.',
	receptionist: 'Connect an already configured receptionist to a team handoff.',
	booking: 'Call prospects with a real booking agent and reconcile actual meetings.',
	invoice:
		'Offer permitted customer reminders with staff review and no payment credential collection.',
	sheet: 'Move a small approved queue through controlled calls and real row updates.',
	report: 'Give managers a consistent view of available call activity and outcomes.',
};
write(
	'commercial-priority-matrix.md',
	`# Commercial priority matrix\n\nPriorities are qualitative judgments based on a specific repeatable business task and observed n8n library topics. No keyword volume, conversion rate, savings or revenue claim has been invented. Appointment confirmation remains the first submission candidate.\n\n${table(
		['Order', 'Template and audience', 'Search intent', 'Commercial outcome'],
		templates.map((t, i) => [
			`${i + 1} · ${t.commercial.priority}`,
			`${link(t)}<br>${t.audience}`,
			t.commercial.keywords.join('; '),
			intents[t.commercial.kind],
		]),
	)}\n## Positioning decisions\n\nThe five P0 templates address appointment attendance, lead response and a native AI Agent call tool. P1 extends the same activation path into CRM operations, inbound handoff, booking, permitted reminders, controlled queues and reporting. Agencies can reuse the setup per client with separate credentials, a stable client namespace, approved destinations and the client's own permission process. The template does not grant legal permission or guarantee a financial result.\n\nQualification deliberately routes actual supported outcomes rather than promising a numerical qualification score. Booking uses a configured Ringee calendar and real meeting events. CRM tasks are stable Google Sheets task queues; the templates do not promise native HubSpot task creation. These choices reduce duplicate writes and avoid unavailable functionality. See [compatibility](technical-compatibility-matrix.md) and [research/attribution](distribution-and-attribution-report.md).\n`,
);

write(
	'technical-compatibility-matrix.md',
	`# Technical compatibility matrix\n\nValidated locally on **n8n 2.49.7**, Node.js **24.21.0**, with the actual published **n8n-nodes-ringee 0.1.2**. This is a tested baseline, not a claim about every n8n version or the current Cloud runtime. Ringee is verified and installable on Cloud. Historical Cloud imports and read/result-mapping acceptance are tied to their recorded source hashes; changed exports need fresh acceptance.\n\nPublished package evidence: [npm](https://www.npmjs.com/package/n8n-nodes-ringee), [registry tarball](https://registry.npmjs.org/n8n-nodes-ringee/-/n8n-nodes-ringee-0.1.2.tgz), gitHead \`8df3f2e61c917d528ea5f17019574d34f00101da\`. Registry integrity: \`sha512-asQMWfvEXpU98HidngbG4uXX6CjlG6hFRmaBZnVjP4PPevFOVWuUx65dm3HGNFXmbCX2WDv7K+sPx90TJ8H+0A==\`. No new package release is required.\n\n## Per-template integration coverage\n\n${table(
		['Candidate', 'Native services', 'Ringee operations/events', 'Actual service acceptance'],
		templates.map((t) => [
			link(t),
			t.requiredIntegrations.join(', '),
			t.ringeeFeatures.join('; '),
			'Pending; service nodes replaced by fixtures in local execution',
		]),
	)}\n## Supported output and important limits\n\n| Area | Implementation / limit |\n| --- | --- |\n| Public contract | Operations in [API capability matrix](../api-capability-matrix.md). No Ringee source imports or private endpoints in exported workflows. |\n| Production verification | Unauthenticated current capabilities read returned 401. Historical native production credential/capabilities, resource selectors and seven read operations passed in Cloud on 3 December; see live-acceptance.json. Fresh authenticated checks for these candidates remain pending. |\n| Package versus local source | Qualification management is isolated in a separate release candidate. These templates use only published 0.1.2 operations and events. |\n| Call result | status, outcome, summary, sentiment and extracted_data; call detail also exposes available transcription/recording and timestamps. Analysis can lag completion. |\n| Qualification | Canonical booking outcomes route to sales_ready, callback outcomes to follow_up; unknown or missing analysis requires review. No invented score or unsupported agent-management operation. |\n| Scheduling | Select and configure the booking agent and calendar inside Ringee. The inspected result serializer does not emit the appointment object mentioned in a type declaration. Use real meeting.created fields and optional externalEventId. Never create a second calendar event from an outcome. |\n| Missed calls | call.missed does not guarantee direction in the event. Call Get proves inbound direction before authorization. Only recent human missed calls can pass. |\n| AI Agent tool | Native AI Agent, native OpenAI model node and generated RingeeTool. Fixed approved target/agent/key; model cannot choose billable parameters. Self-hosted community AI tools must be enabled. Live model/provider acceptance is pending; local model fixture proved tool wiring. |\n| Idempotency | Stable client/source call key plus Ringee server idempotency. No automatic retry after an ambiguous Start Call failure. Do not change source IDs to force a retry. |\n| Queues | Revised calling candidates require idempotentCalls=true and queuedCalls=false from the read-only HTTPS capabilities request before paid work. Queue-capable/unknown APIs are held until a public dispatch deadline is available. Unexpected queued acceptance still enters bounded cancellation/status reconciliation. The unchanged #24211 export retains its original behavior. |\n| Calling hours | Recipient IANA timezone; explicit days and same-day hours checked at intake and immediately before the billable tool. Cancellation cannot guarantee a queued dispatch deadline. Calling candidates therefore refuse a queue-capable API; the held #24211 source is unchanged. |\n| Concurrency and spend | Serial within one execution, default one / hard cap five calls and pacing. Concurrent executions rely on Ringee financial, concurrency and provider-CPS gates. No workflow-global mutex or hard currency budget API is claimed. |\n| Suppression | Source must explicitly attest consent, authorization and a current authoritative suppression check. Ringee also enforces its DNC protections. No public DNC query operation is available. |\n| Delivery | Ringee Trigger verifies raw-body HMAC and freshness. Trigger cache and delivery history are bounded; Slack is marked only after a successful post and remains best effort. Stable contact, result and task upserts reduce repeated writes. |\n| Phone normalization | International + or 00 input only; normalized E.164 length/shape. Local numbers are held rather than guessed. Valid formatting does not prove ownership, reachability or permission. |\n| CRM | Follow-up updates the original HubSpot contact ID; other contact upserts use validated email. Last-call snapshots still need an authoritative serialized/conditional writer across concurrent executions. Sheets task inserts use RAW values and preserve staff-owned fields but lack atomic uniqueness; no native CRM task creation is claimed. |\n| Data | Fictional examples, inactive exports, no credential refs or pinned data. Actual conversations can contain personal data; choose private destinations and appropriate access/retention. |\n| Other nodes | Built-in n8n integrations plus verified Ringee only. No extra community-node dependency. |\n\n## Native node versions in the exports\n\n${table(
		['Node type', 'typeVersion'],
		[
			...new Map(
				templates.flatMap((t) =>
					JSON.parse(readFileSync(join(root, 'workflows', t.file), 'utf8')).nodes.map((n) => [
						n.type + ':' + n.typeVersion,
						n,
					]),
				),
			).values(),
		]
			.map((n) => [n.type, n.typeVersion])
			.sort((a, b) => a[0].localeCompare(b[0])),
	)}\nActual n8n 2.49.7 node definitions and the published Ringee 0.1.2 descriptions validated the exports. Its downloaded native-node catalog is retained only in disposable QA storage; proprietary node definitions are not copied into this public repository. See [QA](qa-report.md) for exact test scope and reproduction.\n`,
);

const metadata = templates.map((t) => ({
	slug: t.commercial.slug,
	priority: t.commercial.priority,
	title: t.title,
	shortDescription: t.description,
	categories: t.commercial.categories,
	keywords: t.commercial.keywords,
	requiredServices: t.requiredIntegrations,
	credentials: t.credentials,
	prerequisites: t.prerequisites,
	estimatedSetup: t.commercial.estimatedSetup,
	estimateBasis: t.commercial.estimateBasis,
	workflow: 'workflows/' + t.file,
	description: 'docs/distribution/submissions/' + t.commercial.slug + '.md',
	image: 'workflows/' + dirname(t.file) + '/workflow.svg',
	imageStatus:
		'Local SVG graph. Inspect portal formats; capture final imported canvas if required.',
	promotionStatus:
		'Review links and generated description under current portal guidelines before submission.',
	workflowSha256: sha(readFileSync(join(root, 'workflows', t.file))),
	officialUrl: t.commercial.officialUrl,
}));
json('submission-metadata.json', {
	preparedOn: '2026-12-04',
	submissionAuthorized: false,
	templates: metadata,
});
write(
	'submissions/README.md',
	`# Submission descriptions\n\nOriginal review copy for all twelve candidates. The observed portal generates title/description from uploaded JSON; use these documents to review and correct that metadata through any supported visible fields. Submission #24211 remains unchanged and held by the external catalog issue; remaining descriptions are preparation material, not official approval. Descriptions include installation, prerequisites, configuration, fictional input, output, limitations, troubleshooting and a restrained setup CTA.\n\n${table(
		['Priority', 'Description', 'Importable export'],
		templates.map((t) => [
			t.commercial.priority,
			`[${t.title}](${t.commercial.slug}.md)`,
			`[workflow.json](../../../workflows/${t.file})`,
		]),
	)}\n[Machine-readable titles, categories, keywords, credentials and source hashes](../submission-metadata.json). Setup estimates are planning estimates for existing credentials, not measured live setup. See [current submission requirements](../official-n8n-submission-requirements.md).\n`,
);

const websiteData = readFileSync(
	join(out, 'website/apps/frontend/src/features/marketing/content/n8n-commercial.ts.txt'),
	'utf8',
);
const seoPairs = [...websiteData.matchAll(/seoTitle:\s*'([^']+)',\s*description:\s*'([^']+)'/g)];
const seoTitles = seoPairs.map((m) => m[1]);
const seoDescriptions = seoPairs.map((m) => m[2]);
if (seoTitles.length !== 12 || seoDescriptions.length !== 12)
	throw new Error('Website SEO parsing mismatch');
json('seo-metadata.json', {
	preparedOn: '2026-12-04',
	publicationStatus: allPublished
		? 'Published on Ringee.io and GitHub; official n8n submissions held'
		: 'Planned',
	pages: templates.map((t, i) => ({
		slug: t.commercial.slug,
		title: seoTitles[i],
		description: seoDescriptions[i],
		canonicalPath: '/integrations/n8n/templates/' + t.commercial.slug,
		canonicalHost: 'https://www.ringee.io',
		canonicalUrl: 'https://www.ringee.io/integrations/n8n/templates/' + t.commercial.slug,
		plannedUrl: t.commercial.websiteUrl,
		indexable: true,
		sitemapPrepared: true,
		keywords: t.commercial.keywords,
		structuredData: 'SoftwareSourceCode',
		officialUrl: null,
		utm: {
			utm_source: 'n8n',
			utm_medium: 'template',
			utm_campaign: 'ringee_workflows',
			utm_content: t.commercial.slug,
		},
	})),
});

const trackerPath = join(out, 'publication-tracker.json');
if (!existsSync(trackerPath))
	json('publication-tracker.json', {
		updatedOn: '2026-12-03',
		allowedStatuses: [
			'Planned',
			'Implemented',
			'Validated',
			'Ready to publish',
			'Published on Ringee',
			'Published on GitHub',
			'Ready to submit',
			'Submitted to n8n',
			'Changes requested',
			'Approved',
			'Published in the official library',
		],
		definitions: {
			Validated: 'Only the explicitly stated QA scope; live acceptance is tracked separately.',
			unknownMetrics: 'null means unmeasured, not zero.',
			publication: 'Only change a publication field after verifying the real destination.',
		},
		creatorAccount: {
			observedOn: '2026-12-02',
			verifiedCreator: false,
			pendingSubmissionLimit: 1,
			profileComplete: null,
		},
		templates: templates.map((t) => ({
			slug: t.commercial.slug,
			name: t.title,
			commercialPriority: t.commercial.priority,
			implementationStatus: 'Implemented',
			qaStatus: 'Validated',
			qaScope: t.commercial.qaScope,
			liveServiceAcceptance: false,
			cloudExecutionValidated: false,
			ringeeWebsiteStatus: 'Planned',
			githubStatus: 'Planned',
			n8nSubmissionStatus: 'Planned',
			submissionDate: null,
			submissionReference: null,
			reviewStatus: null,
			requestedChanges: [],
			approvalDate: null,
			officialPublicationUrl: null,
			ringeePublishedUrl: null,
			githubPublishedUrl: null,
			plannedRingeeUrl: t.commercial.websiteUrl,
			plannedGithubPath: 'workflows/' + t.file,
			metrics: {
				downloads: null,
				attributedRegistrations: null,
				credentialConnections: null,
				firstSuccessfulCalls: null,
				payingCustomers: null,
			},
			nextAction:
				t.commercial.priority === 'P0'
					? 'Connect demo services and complete live acceptance; review publication candidate.'
					: 'Complete demo acceptance while P0 distribution proceeds.',
		})),
	});
const tracker = JSON.parse(readFileSync(trackerPath, 'utf8'));
// The maintained tracker includes publication URLs and incident history, not just catalog data.
// Keep it intact; only bootstrap a summary when no maintained document exists.
if (!existsSync(join(out, 'publication-tracker.md')))
	write(
		'publication-tracker.md',
		`# Publication tracker\n\nUpdated ${tracker.updatedOn}. Validated = local/mock scope only. All unknown dates, official URLs and conversion measurements are null in the [JSON tracker](publication-tracker.json). ${publicationSummary}\n\n${table(
			['Priority', 'Template', 'Implementation', 'QA', 'Ringee', 'GitHub', 'n8n'],
			tracker.templates.map((t) => [
				t.commercialPriority,
				`[${t.name}](../../workflows/commercial/${t.slug}/README.md)`,
				t.implementationStatus,
				t.qaStatus + ' (local/mock)',
				t.ringeeWebsiteStatus,
				t.githubStatus,
				t.n8nSubmissionStatus,
			]),
		)}\n## State transitions\n\nUse the exact statuses recorded in the JSON schema. Implementation and QA are separate from each publication channel. After connected acceptance, use Ready to publish for the web/repository release and Ready to submit for an owner-approved portal candidate. Record Submitted to n8n from a real submission response, Approved from an actual approval and Published in the official library only with a working official page. Keep dates, reviewer requests and URLs independently.\n\nDo not modify or resubmit #24211 while n8n investigates its external catalog issue. Review [blockers](remaining-blockers.md) and [submission requirements](official-n8n-submission-requirements.md).\n`,
	);

writeFileSync(
	join(root, 'workflows/commercial/README.md'),
	`# Ringee commercial n8n workflows\n\nTwelve business workflows using the verified Ringee community node and native n8n services. Each directory contains an inactive importable JSON, a complete guide, fictional example data and an exact SVG node graph. Calls are disabled by default.\n\n${publicationSummary} Historical native/mock/Cloud evidence remains tied to its recorded hashes. Unmerged safety corrections need fresh acceptance and do not replace production publication history. No real calls were placed by this generation step.\n\n${table(
		['Priority', 'Workflow', 'Download'],
		templates.map((t) => [
			t.commercial.priority,
			`[${t.title}](${t.commercial.slug}/README.md)`,
			`[JSON](${t.commercial.slug}/workflow.json)`,
		]),
	)}\nStart with appointment confirmation or read the [distribution bundle](../../docs/distribution/README.md), [QA report](../../docs/distribution/qa-report.md) and [compatibility matrix](../../docs/distribution/technical-compatibility-matrix.md). Install Ringee from the verified Cloud editor integration, or Settings → Community nodes on self-hosted n8n. Keep client credentials isolated and configure every resource before activation.\n\nDo not enable a billable workflow until the destination, permission evidence, calling hours and controlled test have been approved. A template is not a guarantee of legal compliance. Use official-library links only when actual approval and publication are recorded.\n`,
);
console.log('Built distribution metadata, index, matrices and preserved publication tracker.');
