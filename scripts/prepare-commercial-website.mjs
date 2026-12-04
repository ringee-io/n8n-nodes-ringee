#!/usr/bin/env node
/** Prepare an overlay for the existing Ringee marketing app. Never deploys or edits its checkout. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { format } from 'prettier';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(process.argv[2] ?? join(root, '..', 'ringee'));
const output = join(root, 'docs/distribution/website');
let entries = JSON.parse(readFileSync(join(root, 'workflows/catalog.json'))).templates.filter(
	(t) => t.commercial,
);
const templateSlug = process.argv.find((arg) => arg.startsWith('--template='))?.slice(11);
if (templateSlug) {
	entries = entries.filter((t) => t.commercial.slug === templateSlug);
	if (!entries.length) throw new Error('Unknown commercial template: ' + templateSlug);
}
const eligibleOnly = process.argv.includes('--eligible-only');
if (eligibleOnly) {
	const tracker = JSON.parse(
		readFileSync(join(root, 'docs/distribution/publication-tracker.json')),
	);
	const eligible = new Set(
		tracker.templates
			.filter(
				(t) =>
					t.releaseEligible === true &&
					((t.liveServiceAcceptance === true && t.cloudExecutionValidated === true) ||
						(t.slug === '01-appointment-confirmation' &&
							t.publicationAcceptance?.acceptedByOwner === true &&
							t.publicationAcceptance?.unverifiedOperationsDisclosed === true) ||
						(t.cloudImportValidated === true &&
							t.publicationReadiness?.reviewed === true &&
							t.publicationReadiness?.evidenceAcceptedForPreparation === true &&
							t.publicationReadiness?.unverifiedOperationsDisclosed === true)),
			)
			.map((t) => t.slug),
	);
	entries = entries.filter((t) => eligible.has(t.commercial.slug));
	if (!entries.length)
		throw new Error(
			'No templates satisfy the recorded publication acceptance. No publication overlay was changed.',
		);
}
const sha = (text) => createHash('sha256').update(text).digest('hex');
const manifest = [];
const put = (path, text) => {
	const artifactPath = /\.tsx?$/.test(path) ? path + '.txt' : path;
	mkdirSync(dirname(join(output, artifactPath)), { recursive: true });
	writeFileSync(join(output, artifactPath), text);
	const original = existsSync(join(source, path)) ? readFileSync(join(source, path), 'utf8') : null;
	manifest.push({
		path,
		artifactPath,
		originalSha256: original === null ? null : sha(original),
		sha256: sha(text),
	});
};
const titles = [
	'n8n AI appointment confirmation with Calendar | Ringee',
	'n8n AI lead qualification calls | Ringee',
	'n8n speed-to-lead calls with HubSpot | Ringee',
	'n8n missed call recovery with AI callbacks | Ringee',
	'n8n AI Agent phone call tool | Ringee',
	'n8n HubSpot sales follow-up calls | Ringee',
	'n8n call summaries and outcomes to HubSpot | Ringee',
	'n8n AI receptionist handoffs to Slack and HubSpot | Ringee',
	'n8n AI appointment booking and call outcomes | Ringee',
	'n8n authorized invoice reminder phone calls | Ringee',
	'n8n Google Sheets AI call batches | Ringee',
	'n8n daily and weekly sales call reports | Ringee',
];
const descriptions = [
	'Confirm eligible Calendar appointments with Ringee AI phone calls and read real outcomes. Optional Calendar colors, Sheets logging and Slack alerts.',
	'Call opted-in leads from Google Sheets with Ringee AI. Save actual conversation outcomes and route sales-ready leads to Slack.',
	'Respond to inbound form or CRM leads with authorized AI calls during local hours, then update HubSpot and notify sales.',
	'Turn signed Ringee missed-call events into authorized AI callbacks, with caller deduplication, local calling hours and a final outcome log.',
	'Attach a native Ringee tool to an n8n AI Agent for one pre-approved phone call. Keep billable targets outside model control.',
	'Start authorized AI follow-up calls from due HubSpot activities. Save actual outcomes and create deduplicated follow-up tasks.',
	'Send Ringee call summaries and outcomes to HubSpot. Keep available transcripts in Ringee and queue follow-ups in Google Sheets.',
	'Route Ringee AI receptionist conversations to Slack and HubSpot. The receptionist handles the call; n8n coordinates the handoff.',
	'Use a configured Ringee booking agent to call eligible prospects, then sync genuine meeting events into Google Sheets.',
	'Send authorized invoice reminder calls from Google Sheets with Ringee AI. Route outcomes to staff without collecting payment details.',
	'Run small AI call batches from Google Sheets with Ringee. Check local hours and consent, then save the actual call results.',
	'Aggregate Ringee call records into daily or weekly Slack reports, with real answer timestamps, duration and canonical outcome counts.',
];
const faqs = {
	appointment: [
		[
			'How do I choose when reminders run?',
			'Set the reminder interval in the Configuration node. A 15-minute poll reads timed events in that window. Only events with the documented permission and phone fields can start a call.',
		],
		[
			'Does a cancellation delete the appointment?',
			'No. Ringee retains the actual cannot_attend result. If you configure the optional Calendar write, it changes the existing event color. The workflow never deletes or reschedules the event.',
		],
		[
			'Can this call a guest twice?',
			'Repeated processing uses the same calendar-event call key. Keep the client namespace and event ID stable. A new event ID represents a new call intention.',
		],
	],
	qualification: [
		[
			'Does the workflow assign a qualification score?',
			'The published integration routes supported booking and callback outcomes. It does not invent a score or treat an unanswered call as a disqualified lead. Review the actual summary and extracted data.',
		],
		[
			'Where do I set the qualifying questions?',
			'Configure the voice agent in Ringee, then select it in n8n. Ask about the lead’s need, timeframe and next step. The template does not create or manage agents through an unpublished operation.',
		],
		[
			'What happens to a lead without consent?',
			'The workflow holds the row with a reason. It does not make a call or ask the language model to infer permission.',
		],
	],
	speed: [
		[
			'Which forms and CRMs can send leads?',
			'A trusted server-side form handler or CRM automation can send the documented JSON to the authenticated webhook. Native Typeform, Tally and Facebook Lead Ads triggers can replace intake after you map their fields.',
		],
		[
			'Does instant mean calls run outside business hours?',
			'No. The recipient’s IANA timezone and permitted calling window take priority. After-hours leads are held for manual scheduling.',
		],
		[
			'Is an email address required to call?',
			'An eligible phone number and permission evidence are required. A real email is needed only for HubSpot matching; without one, the call result still goes to the results sheet and sales team.',
		],
	],
	callback: [
		[
			'Is a missed call enough permission for an automated callback?',
			'The workflow requires a separate, current permission row for the caller. A missed-call event alone does not satisfy its authorization gate.',
		],
		[
			'How are callback loops prevented?',
			'Only a recent human inbound missed call can pass. The workflow rejects AI-origin calls and callback-generated references, and uses one caller-and-day call key.',
		],
		[
			'What if several missed calls arrive from one caller?',
			'Within the same local day and client namespace they resolve to the same intended callback. The template does not automatically redial an unanswered callback.',
		],
	],
	agent: [
		[
			'Can the AI choose a different person to call?',
			'The billable tool’s target, voice agent and idempotency key are configured outside model control. The model can request the approved tool but cannot replace those parameters.',
		],
		[
			'How is approval represented?',
			'A trusted internal system sends an approved request with a persistent authorization ID and recipient permission evidence. A customer message or model response cannot grant that approval.',
		],
		[
			'When is the conversation result available?',
			'Telephone calls complete asynchronously. The workflow reconciles the accepted call by its exact external key, handles queued work and uses bounded result reads. Pending analysis remains visible.',
		],
	],
	followup: [
		[
			'What makes a CRM follow-up eligible?',
			'The source activity must be due, in the configured pipeline stage, authorized and within the recipient’s calling hours. Its activity ID remains stable across retries.',
		],
		[
			'Does the template create a task in HubSpot?',
			'It updates HubSpot contact properties and upserts a task in a dedicated Tasks sheet. This avoids duplicate CRM engagement creation during repeated event delivery.',
		],
		[
			'Can I schedule another follow-up later?',
			'A separate, deliberately approved activity needs its own stable activity ID and fresh eligibility evidence. The template does not automatically retry the prior call.',
		],
	],
	summary: [
		[
			'Does every completed call have a transcript?',
			'No. Completion, recording, transcription and AI analysis can become available at different times. The workflow marks missing data and stops after bounded waits.',
		],
		[
			'Are full transcripts posted to Slack?',
			'No. Slack receives the call reference and supported outcome. Available transcript text stays in the conversation record unless you deliberately configure a destination for it.',
		],
		[
			'How are follow-up tasks deduplicated?',
			'The Tasks sheet uses the call ID as an upsert key. CRM contact properties also use stable updates. Team notifications remain best effort and may repeat after a crash.',
		],
	],
	receptionist: [
		[
			'Does n8n answer the incoming call?',
			'The AI receptionist runs inside Ringee and is already assigned to a Ringee number. n8n processes its supported completion event and hands the result to your team.',
		],
		[
			'Can I route by department or urgency?',
			'Use only fields your configured receptionist actually returns. This template does not assume a department or urgency schema; unresolved inquiries go to human review.',
		],
		[
			'What happens if the caller has no email?',
			'The CRM email match is skipped. The supported call outcome still reaches the private team channel and results log.',
		],
	],
	booking: [
		[
			'Where does the booking agent find available times?',
			'Configure the voice agent’s real scheduling calendar in Ringee. The n8n node starts the call and consumes its supported results; it does not administer the agent’s calendar.',
		],
		[
			'Does this create another Google Calendar event?',
			'No. The workflow synchronizes the existing meeting ID and scheduled time from meeting.created into a Bookings sheet. It avoids making a second booking from a call outcome.',
		],
		[
			'Does a meeting_booked outcome prove calendar synchronization?',
			'A call outcome is not proof of an external calendar write. Use the genuine meeting event and inspect externalEventId when present.',
		],
	],
	invoice: [
		[
			'Which invoices can enter the calling path?',
			'Only authorized, open and undisputed invoices due within three days or overdue by at most thirty days. Paid, disputed, previously attempted and ineligible records are held.',
		],
		[
			'Does the agent take payment details?',
			'No. The reminder offers an appropriate staff follow-up. It must never request card details, bank credentials, passwords or payment tokens.',
		],
		[
			'Does the workflow mark an invoice paid?',
			'No. Staff verify payment in the billing system. A conversation outcome does not prove payment and does not change the invoice balance.',
		],
	],
	sheet: [
		[
			'How large is a batch?',
			'The default is one call per execution, with a hard maximum of five eligible records. Calls proceed serially within that execution and use stable row identities.',
		],
		[
			'Is this an unrestricted bulk dialer?',
			'No. Every record needs permission, a current suppression check, a valid international phone number and a recipient timezone. Attempted and after-hours records are held.',
		],
		[
			'Is the call cap a currency budget?',
			'No. It limits call count. Ringee enforces its credit and capacity protections; you must choose an appropriate workspace balance and monitor actual usage.',
		],
	],
	report: [
		[
			'Which metrics are included?',
			'Total calls, records with answeredAt, recorded duration in seconds and counts of actual canonical outcomes. Records are grouped by their creation time.',
		],
		[
			'Does completed mean a successful sales conversation?',
			'No. The report keeps completion, answering and outcome counts distinct. It does not infer qualification, revenue or conversions from a completed status.',
		],
		[
			'Can I run a weekly report?',
			'Set the reporting period to seven days and change the native schedule. Pagination reads the complete selected period; an empty period still produces a report.',
		],
	],
};
const data = entries.map((t) => {
	const i = Number(t.commercial.slug.slice(0, 2)) - 1;
	const readme = readFileSync(join(root, 'workflows', dirname(t.file), 'README.md'), 'utf8');
	const setup =
		t.commercial.setupDetail ?? readme.split('## Install and configure\n\n')[1]?.split('\n\n')[1];
	if (!setup) throw new Error('Missing setup instructions: ' + t.commercial.slug);
	const columns = [...readme.matchAll(/- \*\*([^*]+)\*\*: ([^\n]+)/g)].map((m) => ({
		node: m[1],
		fields: m[2].replaceAll('`', ''),
	}));
	const description = descriptions[i];
	return {
		slug: t.commercial.slug,
		title: t.title,
		seoTitle: titles[i],
		description,
		problem: t.businessUseCase,
		audience: t.audience,
		services: t.commercial.coreIntegrations ?? t.requiredIntegrations,
		optionalWrites: t.commercial.optionalWrites ?? [],
		validationNotes: t.commercial.publicationReview?.validationNotes ?? [],
		howItWorks: t.commercial.howItWorks,
		outcome: t.expectedResults,
		prerequisites: t.prerequisites,
		setupDetail: setup,
		columns,
		example: JSON.parse(
			readFileSync(join(root, 'workflows', dirname(t.file), 'example-input.json')),
		),
		calling: !['summary', 'receptionist', 'report'].includes(t.commercial.kind),
		priority: t.commercial.priority,
		estimatedSetup: t.commercial.estimatedSetup,
		estimateBasis: t.commercial.estimateBasis,
		download: '/integrations/n8n/workflows/commercial/' + t.commercial.slug + '.json',
		diagram: '/integrations/n8n/workflows/commercial/' + t.commercial.slug + '.svg',
		faqs: faqs[t.commercial.kind],
		officialUrl: t.commercial.officialUrl,
	};
});
put(
	'apps/frontend/src/features/marketing/content/n8n-commercial.ts',
	`// Generated from the n8n integration catalog. No private identifiers or credentials.\nexport const COMMERCIAL_N8N_TEMPLATES = ${JSON.stringify(data, null, 2)};\nexport type CommercialN8nTemplate = (typeof COMMERCIAL_N8N_TEMPLATES)[number];\n`,
);
for (const t of entries) {
	put(
		'apps/frontend/public/integrations/n8n/workflows/commercial/' + t.commercial.slug + '.json',
		readFileSync(join(root, 'workflows', t.file), 'utf8'),
	);
	put(
		'apps/frontend/public/integrations/n8n/workflows/commercial/' + t.commercial.slug + '.svg',
		readFileSync(join(root, 'workflows', dirname(t.file), 'workflow.svg'), 'utf8'),
	);
}
// Preserve the exact validated download bytes; do not reformat exported workflow JSON.
const ignorePath = '.prettierignore';
let ignore = readFileSync(join(source, ignorePath), 'utf8');
for (const t of entries) {
	const path =
		'apps/frontend/public/integrations/n8n/workflows/commercial/' + t.commercial.slug + '.json';
	if (!ignore.split('\n').includes(path))
		ignore += '\n# Exact validated n8n workflow export; preserve its source hash.\n' + path + '\n';
}
put(ignorePath, ignore);
const components = readFileSync(
	join(root, 'scripts/commercial/website-components.tsx.txt'),
	'utf8',
);
put('apps/frontend/src/features/marketing/components/n8n-commercial.tsx', components);
put(
	'apps/frontend/src/app/(marketing)/integrations/n8n/templates/[slug]/page.tsx',
	`import { notFound } from 'next/navigation';
import { COMMERCIAL_N8N_TEMPLATES } from '@/features/marketing/content/n8n-commercial';
import { CommercialN8nTemplatePage } from '@/features/marketing/components/n8n-commercial';
import { buildMetadata } from '@/features/marketing/seo';

export const dynamicParams = false;
export function generateStaticParams() {
  return COMMERCIAL_N8N_TEMPLATES.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const template = COMMERCIAL_N8N_TEMPLATES.find(item => item.slug === slug);
  if (!template) return {};
  return buildMetadata({ title: template.seoTitle, description: template.description, path: '/integrations/n8n/templates/' + template.slug });
}
export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const template = COMMERCIAL_N8N_TEMPLATES.find(item => item.slug === slug);
  if (!template) notFound();
  return <CommercialN8nTemplatePage template={template} />;
}
`,
);
const pagePath = 'apps/frontend/src/features/marketing/components/n8n-page.tsx';
let page = readFileSync(join(source, pagePath), 'utf8');
if (!page.includes("from './n8n-commercial'"))
	page = page.replace(
		"import styles from './n8n-page.module.css';",
		"import styles from './n8n-page.module.css';\nimport { CommercialN8nTemplateCollection } from './n8n-commercial';",
	);
page = page.replace("<Section id='templates'", "<Section id='starter-templates'");
if (!page.includes('<CommercialN8nTemplateCollection'))
	page = page.replace(
		'      <Templates />',
		'      <CommercialN8nTemplateCollection />\n      <Templates />',
	);
put(pagePath, page);
const linkPath = 'apps/frontend/src/features/marketing/components/n8n-link.tsx';
let link = readFileSync(join(source, linkPath), 'utf8');
if (!link.includes('const templateCampaign')) {
	link = link.replace(
		'  const initialHref = isAccount',
		`  const templateCampaign = templateId ? '&utm_source=n8n&utm_medium=template&utm_campaign=ringee_workflows&utm_content=' + encodeURIComponent(templateId) : '';
  const initialHref = isAccount`,
	);
	link = link.replace(
		"${action === 'agency_inquiry' ? '&interest=agency' : ''}`",
		"${action === 'agency_inquiry' ? '&interest=agency' : ''}${templateCampaign}`",
	);
}
put(linkPath, link);
const sitemapPath = 'apps/frontend/src/app/sitemap.ts';
let sitemap = readFileSync(join(source, sitemapPath), 'utf8');
if (!sitemap.includes('import { COMMERCIAL_N8N_TEMPLATES }'))
	sitemap =
		"import { COMMERCIAL_N8N_TEMPLATES } from '@/features/marketing/content/n8n-commercial';\n" +
		sitemap;
if (!sitemap.includes('COMMERCIAL_N8N_TEMPLATES.map'))
	sitemap = sitemap.replace(
		'    ...staticPaths,',
		"    ...staticPaths,\n    ...COMMERCIAL_N8N_TEMPLATES.map(template => ({ path: '/integrations/n8n/templates/' + template.slug, priority: 0.8 })),",
	);
put(sitemapPath, sitemap);
// Match the existing frontend's formatter without adding application imports to this package.
const frontendRequire = createRequire(join(source, 'apps/frontend/package.json'));
const frontendFormat = JSON.parse(readFileSync(join(source, 'apps/frontend/.prettierrc'), 'utf8'));
frontendFormat.plugins = (frontendFormat.plugins ?? []).map((plugin) =>
	frontendRequire.resolve(plugin),
);
for (const entry of manifest.filter((file) => /\.tsx?$/.test(file.path))) {
	const file = join(output, entry.artifactPath);
	const formatted = await format(readFileSync(file, 'utf8'), {
		...frontendFormat,
		filepath: join(source, entry.path),
	});
	writeFileSync(file, formatted);
	entry.sha256 = sha(formatted);
}
// The existing frontend imports this stylesheet directly. Reuse its locked version.
const frontendPackagePath = 'apps/frontend/package.json';
const frontendPackage = readFileSync(join(source, frontendPackagePath), 'utf8');
if (!JSON.parse(frontendPackage).dependencies['react-resizable']) {
	const updatedPackage = frontendPackage.replace(
		'    "react-resizable-panels":',
		'    "react-resizable": "3.1.3",\n    "react-resizable-panels":',
	);
	const lock = readFileSync(join(source, 'pnpm-lock.yaml'), 'utf8');
	if (updatedPackage === frontendPackage || !lock.includes('  react-resizable@3.1.3:'))
		throw new Error('Review the frontend dependency baseline before preparing publication.');
	put(frontendPackagePath, updatedPackage);
	put(
		'pnpm-lock.yaml',
		lock.replace(
			'      react-resizable-panels:',
			'      react-resizable:\n        specifier: 3.1.3\n        version: 3.1.3(react-dom@19.0.3(react@19.0.3))(react@19.0.3)\n      react-resizable-panels:',
		),
	);
}
writeFileSync(
	join(output, 'manifest.json'),
	JSON.stringify(
		{
			templateSlugs: entries.map((t) => t.commercial.slug),
			publicationPreparationEligible: eligibleOnly,
			mergeDeployAuthorized: false,
			scope: eligibleOnly
				? 'Reviewed publication preparation overlay with live limits disclosed. Merge and deployment require final owner authorization.'
				: 'All-candidate review overlay. Check acceptance eligibility before production deployment.',
			files: manifest,
		},
		null,
		2,
	) + '\n',
);
console.log('Prepared existing-site overlay: ' + manifest.length + ' files.');
