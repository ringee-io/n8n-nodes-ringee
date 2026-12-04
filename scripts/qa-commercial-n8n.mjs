// Mock-only QA for a disposable local n8n. Never points Ringee or model credentials at production.
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { randomUUID, createHmac } from 'node:crypto';
const dir = process.env.RINGEE_QA_DIRECTORY ?? join(tmpdir(), 'ringee-n8n-commercial-qa');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if (process.env.RINGEE_QA_DISPOSABLE !== '1')
	throw new Error(
		'Use only a disposable localhost n8n instance. Set RINGEE_QA_DISPOSABLE=1 to run mock-only checks.',
	);
const require = createRequire(dir + '/runtime/package.json');
const runtimeRequire = createRequire(require.resolve('n8n/package.json'));
const { parse } = runtimeRequire('flatted');
const ts = require(root + '/node_modules/typescript');
const code = ts.transpileModule(readFileSync(root + '/tests/helpers/mock-ringee.ts', 'utf8'), {
	compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 },
}).outputText;
const { MockRingee, MOCK_API_KEY, MOCK_AGENT_ID } = await import(
	'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
);
const mock = new MockRingee();
await mock.start();
if (!mock.baseUrl.startsWith('http://127.0.0.1:')) throw new Error('Mock must be loopback');
const url = 'http://127.0.0.1:5692';
const password = readFileSync(dir + '/local-owner-password', 'utf8');
const auth = await fetch(url + '/rest/login', {
	method: 'POST',
	headers: { 'content-type': 'application/json' },
	body: JSON.stringify({ emailOrLdapLoginId: 'template-qa@example.com', password }),
});
if (!auth.ok) throw new Error('Local login failed');
const cookie = auth.headers
	.getSetCookie()
	.map((x) => x.split(';')[0])
	.join('; ');
async function api(method, path, body) {
	const r = await fetch(url + path, {
		method,
		headers: { cookie, ...(body ? { 'content-type': 'application/json' } : {}) },
		body: body ? JSON.stringify(body) : undefined,
	});
	const b = await r.json();
	if (!r.ok)
		throw new Error(method + ' ' + path + ' ' + r.status + ' ' + JSON.stringify(b).slice(0, 700));
	return b.data ?? b;
}
const credential = await api('POST', '/rest/credentials', {
	name: 'Commercial QA / loopback Ringee ' + randomUUID().slice(0, 8),
	type: 'ringeeApi',
	data: { baseUrl: mock.baseUrl, apiKey: MOCK_API_KEY, signingSecret: 'whsec_' + 'b'.repeat(64) },
});
const tested = await api('POST', '/rest/credentials/test', {
	credentials: {
		id: credential.id,
		name: credential.name,
		type: 'ringeeApi',
		data: { baseUrl: mock.baseUrl, apiKey: MOCK_API_KEY },
	},
});
if (tested.status !== 'OK') throw new Error('Credential test failed: ' + JSON.stringify(tested));
console.log('Published Ringee credential test: OK (loopback mock only)');
for (const [methodName, path, currentNodeParameters] of [
	['getAgents', 'agentId', { resource: 'aiAgent', operation: 'startCall' }],
	['getCallerNumbers', 'options.callerNumberId', { resource: 'aiAgent', operation: 'startCall' }],
]) {
	const list = await api('POST', '/rest/dynamic-node-parameters/resource-locator-results', {
		methodName,
		path,
		nodeTypeAndVersion: { name: 'n8n-nodes-ringee.ringee', version: 1 },
		currentNodeParameters,
		credentials: { ringeeApi: { id: credential.id, name: credential.name } },
	});
	if (!list.results?.length) throw new Error('Empty resource dropdown ' + methodName);
	console.log('Native resource selection: ' + methodName + ' OK');
}
const mapper = await api('POST', '/rest/dynamic-node-parameters/resource-mapper-fields', {
	methodName: 'getAgentVariables',
	path: 'variables',
	nodeTypeAndVersion: { name: 'n8n-nodes-ringee.ringee', version: 1 },
	currentNodeParameters: {
		resource: 'aiAgent',
		operation: 'startCall',
		agentId: { __rl: true, value: MOCK_AGENT_ID, mode: 'id' },
	},
	credentials: { ringeeApi: { id: credential.id, name: credential.name } },
});
if (!mapper.fields?.some((field) => field.id === 'first_name'))
	throw new Error('Agent variable mapping failed');
console.log('Native agent variable mapping: OK');
let scenario = { kind: 'appointment', mode: 'success', readCount: 0 };
mock.onRequest = (request) => {
	const isCallRead =
		request.method === 'GET' &&
		(/^\/api\/v1\/calls(?:\/|$)/.test(request.path) ||
			/^\/api\/v1\/ai-voice-agents\/calls\/[^/]+$/.test(request.path));
	if (scenario.mode === 'read-error' && isCallRead) {
		scenario.readCount++;
		mock.failNext.push({
			method: 'GET',
			pathStartsWith: request.path,
			status: 503,
			body: { error: { code: 'TEMPORARY_UNAVAILABLE', message: 'Synthetic local read failure' } },
		});
		return;
	}
	if (
		request.method === 'GET' &&
		/^\/api\/v1\/calls\/[^/]+$/.test(request.path) &&
		['summary', 'receptionist'].includes(scenario.kind)
	) {
		scenario.readCount++;
		const ready =
			scenario.mode !== 'missing-analysis' &&
			(scenario.mode !== 'delayed-analysis' || scenario.readCount > 1);
		const detail = structuredClone(mock.callDetail);
		if (!ready) {
			detail.voiceAgentCall.outcome = null;
			detail.voiceAgentCall.summary = null;
		}
		mock.failNext.push({ method: 'GET', pathStartsWith: request.path, status: 200, body: detail });
		return;
	}
	if (
		request.method === 'GET' &&
		request.path === '/api/v1/calls' &&
		['empty-report', 'pagination'].includes(scenario.mode)
	) {
		const all =
			scenario.mode === 'empty-report'
				? []
				: Array.from({ length: 205 }, (_, i) => ({
						id: 'call-' + i,
						status: 'completed',
						outcome: i % 2 ? 'meeting_booked' : null,
						answeredAt: i % 2 ? '2026-12-01T15:00:00Z' : null,
						durationSeconds: 60,
						createdAt: '2026-12-01T15:00:00Z',
					}));
		const page = Number(request.query.page || 1),
			limit = Number(request.query.limit || 100);
		mock.failNext.push({
			method: 'GET',
			pathStartsWith: request.path,
			status: 200,
			body: {
				data: all.slice((page - 1) * limit, page * limit),
				total: all.length,
				page,
				limit,
				totalPages: Math.max(1, Math.ceil(all.length / limit)),
			},
		});
	}

	if (request.method === 'GET' && /^\/api\/v1\/ai-voice-agents\/calls\/[^/]+$/.test(request.path)) {
		const id = request.path.split('/').pop();
		const existing = mock.agentCalls.get(id);
		if (!existing) return;
		scenario.readCount++;
		const terminal = ['cancelled', 'expired'].includes(existing.status)
			? existing.status
			: 'completed';
		const ready =
			scenario.mode !== 'missing-analysis' &&
			(scenario.mode !== 'delayed-analysis' || scenario.readCount > 1);
		const outcome =
			terminal !== 'completed' || !ready
				? null
				: scenario.kind === 'appointment'
					? 'confirmed'
					: ['qualification', 'booking'].includes(scenario.kind)
						? 'meeting_booked'
						: 'callback_requested';
		mock.failNext.push({
			method: 'GET',
			pathStartsWith: request.path,
			status: 200,
			body: {
				call_id: id,
				status: terminal,
				outcome,
				summary:
					ready && terminal === 'completed'
						? 'The demonstration customer requested the documented next step.'
						: null,
				sentiment: null,
				extracted_data: {},
				metadata: existing.metadata ?? {},
			},
		});
	}
};

// A local OpenAI-compatible fixture exercises the native model/tool wiring without using a paid model.
const modelServer = createServer(async (req, res) => {
	const chunks = [];
	for await (const chunk of req) chunks.push(chunk);
	let body = {};
	try {
		body = JSON.parse(Buffer.concat(chunks).toString());
	} catch {}
	const messages = body.messages ?? [];
	const used = messages.some((m) => m.role === 'tool');
	const tool = body.tools?.find((t) => /Approved.*phone.*call.*tool/i.test(t.function?.name ?? ''));
	const message =
		!used && tool
			? {
					role: 'assistant',
					content: null,
					tool_calls: [
						{
							id: 'qa-call',
							type: 'function',
							function: { name: tool.function.name, arguments: '{}' },
						},
					],
				}
			: {
					role: 'assistant',
					content:
						'The approved call tool returned a call reference. The workflow will reconcile it and wait for the result.',
				};
	res.writeHead(200, { 'content-type': 'application/json' });
	res.end(
		JSON.stringify({
			id: 'qa-completion',
			object: 'chat.completion',
			created: Math.floor(Date.now() / 1000),
			model: 'qa-local-model',
			choices: [{ index: 0, message, finish_reason: message.tool_calls ? 'tool_calls' : 'stop' }],
			usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
		}),
	);
});
await new Promise((resolve) => modelServer.listen(0, '127.0.0.1', resolve));
const modelCredential = await api('POST', '/rest/credentials', {
	name: 'Commercial QA / local model ' + randomUUID().slice(0, 8),
	type: 'openAiApi',
	data: {
		apiKey: 'qa-local-placeholder',
		url: `http://127.0.0.1:${modelServer.address().port}/v1`,
	},
});

const catalog = JSON.parse(readFileSync(root + '/workflows/catalog.json')).templates.filter(
	(t) => t.commercial,
);
const results = [];
const assignment = (name, value) => ({
	id: randomUUID(),
	name,
	value,
	type: typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'string',
});
const setNode = (node, values) => {
	node.type = 'n8n-nodes-base.set';
	node.typeVersion = 3.5;
	node.parameters = {
		assignments: { assignments: Object.entries(values).map(([k, v]) => assignment(k, v)) },
		options: {},
	};
	delete node.credentials;
};
const codeNode = (node, rows) => {
	node.type = 'n8n-nodes-base.code';
	node.typeVersion = 2;
	node.parameters = {
		mode: 'runOnceForAllItems',
		jsCode: 'return ' + JSON.stringify(rows.map((json) => ({ json }))) + ';',
	};
	delete node.credentials;
};
const sourceReadFixture = (node, rows) => {
	codeNode(node, rows);
	node.parameters.jsCode =
		'const rows=' +
		JSON.stringify(rows) +
		"; const id=$('Process one record').item.json.recordId; return rows.filter(row=>String(row.recordId)===String(id)).map(json=>({json}));";
};
function fixture(t, mode = 'success') {
	const now = new Date();
	const base = {
		recordId: 'qa-' + t.commercial.kind,
		name: 'Alex Example',
		phone: mode === 'dnc' ? '+14155550199' : '+14155550123',
		email: 'alex@example.com',
		timezone: 'Etc/UTC',
		consent: mode !== 'no-consent',
		consentRecordedAt: new Date(now.getTime() - 60000).toISOString(),
		authorized: true,
		suppressionChecked: true,
		doNotCall: false,
		attemptCount: 0,
		status: 'ready',
		authorizationId: 'qa-approved-call',
		approved: true,
		hubspotContactId: '123',
		followUpAt: new Date(now.getTime() - 60000).toISOString(),
		stage: 'follow_up',
		invoiceStatus: 'open',
		amountDue: 100,
		dueAt: now.toISOString(),
		disputed: false,
	};
	const kind = t.commercial.kind;
	if (kind === 'appointment')
		return {
			id: 'qa-appointment',
			summary: 'Demonstration consultation',
			start: { dateTime: new Date(now.getTime() + 65 * 60000).toISOString() },
			description: Object.entries({
				Phone: base.phone,
				Name: base.name,
				Email: base.email,
				Timezone: base.timezone,
				Consent: base.consent,
				ConsentRecordedAt: base.consentRecordedAt,
				Authorized: true,
				SuppressionChecked: true,
				DoNotCall: false,
				AttemptCount: 0,
			})
				.map(([k, v]) => k + ': ' + v)
				.join('\n'),
		};
	if (['callback', 'summary', 'receptionist'].includes(kind))
		return {
			event: kind === 'callback' ? 'call.missed' : 'call.completed',
			eventId: 'qa-' + kind,
			occurredAt: now.toISOString(),
			data: {
				callId: '55555555-5555-4555-8555-555555555555',
				fromNumber: base.phone,
				toNumber: '+14155550100',
				...(kind === 'receptionist' ? { agent: { id: MOCK_AGENT_ID } } : {}),
			},
		};
	return base;
}

function executionCopy(t, original, mode) {
	const w = structuredClone(original),
		kind = t.commercial.kind;
	const main = w.nodes.find(
		(n) => n.position[0] === 0 && n.position[1] === 300 && /Trigger$|\.webhook$/.test(n.type),
	);
	if (!main) throw new Error('No trigger ' + kind);
	const input = fixture(t, mode);
	const base = fixture({ ...t, commercial: { ...t.commercial, kind: 'sheet' } }, mode);
	for (const n of w.nodes) {
		if (n.name === main.name)
			codeNode(n, [['speed', 'agent', 'followup'].includes(kind) ? { body: input } : input]);
		else if (n.name === 'Read Ringee queue policy')
			codeNode(n, [{ apiVersion: 1, capabilities: { idempotentCalls: true, queuedCalls: false } }]);
		else if (n.type === 'n8n-nodes-base.httpRequest') setNode(n, { fixtureOnly: true });
		else if (n.type === 'n8n-nodes-base.respondToWebhook') {
			// The real response node passes the accepted call reference through unchanged.
			n.type = 'n8n-nodes-base.noOp';
			n.typeVersion = 1;
			n.parameters = {};
		} else if (n.name === 'Find upcoming appointments') codeNode(n, [input]);
		else if (n.name === 'Refresh approved source row') sourceReadFixture(n, [input]);
		else if (n.type === 'n8n-nodes-base.googleSheets' && n.parameters.operation === 'read')
			codeNode(n, [['qualification', 'booking', 'invoice', 'sheet'].includes(kind) ? input : base]);
		else if (n.name === 'Retrieve HubSpot contact')
			codeNode(n, [
				{
					properties: {
						phone: { value: base.phone },
						email: { value: base.email },
						firstname: { value: 'Alex' },
						lastname: { value: 'Example' },
					},
				},
			]);
		else if (n.type === 'n8n-nodes-base.googleSheets') setNode(n, n.parameters.columns.value);
		else if (n.type === 'n8n-nodes-base.slack') setNode(n, { message: n.parameters.text });
		else if (n.type === 'n8n-nodes-base.googleCalendar')
			setNode(n, { eventId: n.parameters.eventId, color: n.parameters.updateFields.color });
		else if (n.type === 'n8n-nodes-base.hubspot')
			setNode(n, {
				email: n.parameters.email,
				...Object.fromEntries(
					n.parameters.additionalFields.customPropertiesUi.customPropertiesValues.map((v) => [
						v.property,
						v.value,
					]),
				),
			});
		else if (n.type === 'n8n-nodes-base.wait') {
			n.parameters.amount = 0.02;
			n.parameters.unit = 'seconds';
		}
		if (n.name === 'Configuration')
			for (const f of n.parameters.assignments.assignments) {
				if (f.name === 'callsEnabled') f.value = true;
				if (f.name === 'clientNamespace') f.value = 'qa-commercial';
				if (f.name === 'startHour')
					f.value = mode === 'after-hours' ? new Date().getUTCHours() + 1 : 0;
				if (f.name === 'endHour') f.value = 24;
				if (f.name === 'callingDays') f.value = '1,2,3,4,5,6,7';
			}
		if (n.type.startsWith('n8n-nodes-ringee.')) {
			n.credentials = { ringeeApi: { id: credential.id, name: credential.name } };
			if (n.parameters.agentId)
				n.parameters.agentId = { __rl: true, value: MOCK_AGENT_ID, mode: 'id' };
		}
		if (n.type === '@n8n/n8n-nodes-langchain.lmChatOpenAi') {
			n.credentials = { openAiApi: { id: modelCredential.id, name: modelCredential.name } };
			n.parameters.model = { __rl: true, value: 'qa-local-model', mode: 'id' };
		}
	}
	w.nodes.push({
		id: randomUUID(),
		name: 'QA Manual',
		type: 'n8n-nodes-base.manualTrigger',
		typeVersion: 1,
		position: [-200, 300],
		parameters: {},
	});
	w.connections['QA Manual'] = { main: [[{ node: main.name, type: 'main', index: 0 }]] };
	w.name = 'QA fixture / ' + t.commercial.slug + ' / ' + mode;
	return w;
}

async function run(w, existingId) {
	const created = existingId
		? await api('GET', '/rest/workflows/' + existingId)
		: await api('POST', '/rest/workflows', { ...w, active: false });
	const response = await api('POST', `/rest/workflows/${created.id}/run`, {
		triggerToStartFrom: { name: 'QA Manual' },
	});
	let execution;
	for (let i = 0; i < 250; i++) {
		await new Promise((r) => setTimeout(r, 200));
		execution = await api('GET', '/rest/executions/' + response.executionId);
		if (['success', 'error', 'crashed', 'canceled'].includes(execution.status)) break;
	}
	const data = typeof execution.data === 'string' ? parse(execution.data) : execution.data;
	return { id: response.executionId, status: execution.status, data, workflowId: created.id };
}
try {
	for (const t of catalog) {
		if (process.argv.includes('--edges')) continue;
		if (
			(process.argv.includes('--remaining') || process.argv.includes('--p1')) &&
			t.commercial.priority === 'P0'
		)
			continue;
		if (
			process.argv.includes('--p0') &&
			!(process.argv.includes('--remaining') || process.argv.includes('--p1')) &&
			t.commercial.priority !== 'P0'
		)
			continue;
		if (process.argv.includes('--only-agent') && t.commercial.kind !== 'agent') continue;
		if (
			process.argv.includes('--readers') &&
			!['summary', 'receptionist', 'report'].includes(t.commercial.kind)
		)
			continue;
		const original = JSON.parse(readFileSync(root + '/workflows/' + t.file));
		const imported = await api('POST', '/rest/workflows', {
			...original,
			name: 'Import check / ' + t.commercial.slug,
		});
		const exported = await api('GET', '/rest/workflows/' + imported.id);
		if (exported.nodes.length !== original.nodes.length || exported.active !== false)
			throw new Error('Import mismatch ' + t.id);
		const modes = process.argv.includes('--read-errors')
			? ['read-error']
			: t.commercial.kind === 'report'
				? ['success', 'empty-report', 'pagination']
				: process.argv.includes('--extended') &&
					  !['summary', 'receptionist', 'report'].includes(t.commercial.kind)
					? [
							'success',
							'no-consent',
							'after-hours',
							'delayed-analysis',
							'missing-analysis',
							'queued',
							'dnc',
							'queue-full',
							'lost-response',
						]
					: process.argv.includes('--extended') &&
						  ['summary', 'receptionist'].includes(t.commercial.kind)
						? ['success', 'delayed-analysis', 'missing-analysis']
						: ['success'];
		for (const mode of modes) {
			mock.reset();
			scenario = { kind: t.commercial.kind, mode, readCount: 0 };
			mock.callDetail.direction = ['callback', 'receptionist'].includes(scenario.kind)
				? 'inbound'
				: 'outbound';
			mock.callDetail.contact.email = 'alex@example.com';
			if (scenario.kind === 'callback') delete mock.callDetail.voiceAgentCall;
			if (mode === 'queued') mock.queueNext = 1;
			if (mode === 'queue-full') mock.queueFull = true;
			if (mode === 'lost-response') mock.dropNextStartResponse = true;
			const w = executionCopy(t, original, mode);
			const execution = await run(w);
			const rd = execution.data?.resultData?.runData ?? {};
			const business = rd['Business result']?.at(-1)?.data?.main?.[0]?.[0]?.json;
			const errors = Object.entries(rd)
				.filter(([, r]) => r.some((x) => x.error))
				.map(([name, r]) => ({ node: name, message: r.find((x) => x.error).error.message }));
			const final = rd['Send sales activity report']?.[0]?.data?.main?.[0]?.[0]?.json ?? business;
			const result = {
				template: t.commercial.slug,
				mode,
				imported: true,
				executionId: execution.id,
				executionStatus: execution.status,
				mockPlacedCalls: mock.placedCalls,
				startRequests: mock.requests.filter((r) => r.method === 'POST' && r.path.endsWith('/calls'))
					.length,
				resultReads: scenario.readCount,
				route: business?.route,
				errors,
				finalFields: final ? Object.keys(final) : [],
				runNodes: Object.keys(rd),
			};
			results.push(result);
			console.log(
				JSON.stringify({
					template: result.template,
					mode,
					status: result.executionStatus,
					mockCalls: result.mockPlacedCalls,
					route: result.route,
					errors,
				}),
			);
			if (execution.status === 'running') throw new Error('Execution timed out');
			const calling = !['summary', 'receptionist', 'report'].includes(t.commercial.kind);
			const expectedFailure =
				['dnc', 'queue-full', 'read-error'].includes(mode) ||
				(mode === 'lost-response' && t.commercial.kind !== 'agent');
			if (execution.status !== (expectedFailure ? 'error' : 'success'))
				throw new Error('Unexpected execution status ' + t.id + ' ' + mode);
			if (
				calling &&
				['success', 'delayed-analysis', 'missing-analysis', 'lost-response'].includes(mode) &&
				mock.placedCalls !== 1
			)
				throw new Error('Expected exactly one mock call ' + t.id);
			if (
				calling &&
				['no-consent', 'after-hours', 'queued', 'dnc', 'queue-full'].includes(mode) &&
				mock.placedCalls !== 0
			)
				throw new Error('Expected no mock calls ' + t.id);
			if (mode === 'missing-analysis' && business?.route !== 'analysis_pending')
				throw new Error('Missing analysis was not labeled');
			if (
				mode === 'pagination' &&
				rd['Aggregate recorded call metrics']?.[0]?.data?.main?.[0]?.[0]?.json?.totalCalls !== 205
			)
				throw new Error('Pagination did not aggregate 205 calls');
			writeFileSync(dir + '/execution-results.json', JSON.stringify(results, null, 2) + '\n');
			writeFileSync(dir + '/last-execution.json', JSON.stringify(execution.data, null, 2) + '\n');
			writeFileSync(
				dir + '/' + t.commercial.slug + '-' + mode + '-execution.json',
				JSON.stringify(execution.data, null, 2) + '\n',
			);
		}
	}
	if (process.argv.includes('--edges')) {
		const edgeResults = process.argv.includes('--after-batches')
			? JSON.parse(readFileSync(dir + '/edge-results.json'))
			: [];
		const record = (name, details) => {
			edgeResults.push({ name, ...details });
			writeFileSync(dir + '/edge-results.json', JSON.stringify(edgeResults, null, 2) + '\n');
			console.log(JSON.stringify(edgeResults.at(-1)));
		};
		if (!process.argv.includes('--webhook-only')) {
			for (const kind of process.argv.includes('--after-batches')
				? []
				: ['appointment', 'qualification', 'booking', 'invoice', 'sheet']) {
				mock.reset();
				scenario = { kind, mode: 'success', readCount: 0 };
				const t = catalog.find((t) => t.commercial.kind === kind),
					original = JSON.parse(readFileSync(root + '/workflows/' + t.file));
				const w = executionCopy(t, original, 'success');
				for (const field of w.nodes.find((n) => n.name === 'Configuration').parameters.assignments
					.assignments)
					if (field.name === 'maxCallsPerRun') field.value = 999;
				const seed = [
					'Find upcoming appointments',
					'Read approved source rows',
					'New approved sheet row',
				]
					.map((name) => w.nodes.find((n) => n.name === name))
					.find(Boolean);
				const first = fixture(t);
				const rows = Array.from({ length: 7 }, (_, i) =>
					kind === 'appointment'
						? {
								...first,
								id: 'qa-appointment-' + i,
								description: first.description.replace('+14155550123', '+141555501' + (20 + i)),
							}
						: { ...first, recordId: 'qa-row-' + i, phone: '+141555501' + (20 + i) },
				);
				codeNode(seed, rows);
				const refresh = w.nodes.find((n) => n.name === 'Refresh approved source row');
				if (refresh) sourceReadFixture(refresh, rows);
				const execution = await run(w);
				if (execution.status !== 'success' || mock.placedCalls !== 5)
					throw new Error(
						'Batch cap or loop failed ' + kind + ' ' + execution.status + ' ' + mock.placedCalls,
					);
				record('serial hard cap / ' + kind, {
					status: 'pass',
					executionId: execution.id,
					mockPlacedCalls: mock.placedCalls,
					inputRows: 7,
				});
			}
			{
				mock.reset();
				scenario = { kind: 'speed', mode: 'success', readCount: 0 };
				const t = catalog.find((t) => t.commercial.kind === 'speed'),
					original = JSON.parse(readFileSync(root + '/workflows/' + t.file));
				const w = executionCopy(t, original, 'success');
				const first = await run(w),
					second = await run(w, first.workflowId);
				if (first.status !== 'success' || second.status !== 'success' || mock.placedCalls !== 1)
					throw new Error('Repeated source caused another call');
				record('repeated intake uses original paid-call key', {
					status: 'pass',
					executionIds: [first.id, second.id],
					mockPlacedCalls: mock.placedCalls,
				});
			}
			{
				mock.reset();
				scenario = { kind: 'speed', mode: 'success', readCount: 0 };
				const t = catalog.find((t) => t.commercial.kind === 'speed'),
					original = JSON.parse(readFileSync(root + '/workflows/' + t.file));
				const w = executionCopy(t, original, 'success');
				const writer = w.nodes.find((n) => n.name === 'Save actual call result');
				writer.type = 'n8n-nodes-base.code';
				writer.typeVersion = 2;
				writer.parameters = {
					mode: 'runOnceForAllItems',
					jsCode: 'throw new Error("Synthetic destination failure");',
				};
				const execution = await run(w);
				if (execution.status !== 'error' || mock.placedCalls !== 1) {
					writeFileSync(dir + '/failed-destination.json', JSON.stringify(execution.data, null, 2));
					throw new Error(
						'Destination failure handling failed ' + execution.status + ' ' + mock.placedCalls,
					);
				}
				record('destination failure retains one accepted call', {
					status: 'pass',
					executionId: execution.id,
					mockPlacedCalls: 1,
				});
			}
			{
				const t = catalog.find((t) => t.commercial.kind === 'booking'),
					original = JSON.parse(readFileSync(root + '/workflows/' + t.file));
				const w = executionCopy(t, original, 'success');
				const branch = w.nodes.find((n) => n.name === 'A genuine meeting was created');
				codeNode(branch, [
					{
						event: 'meeting.created',
						eventId: 'qa-meeting',
						data: {
							meetingId: 'qa-booking-1',
							scheduledAt: '2026-12-04T15:00:00Z',
							duration: 30,
							status: 'scheduled',
							externalEventId: 'qa-external-event',
						},
					},
				]);
				w.connections['QA Manual'].main[0][0].node = branch.name;
				const execution = await run(w);
				const row =
					execution.data?.resultData?.runData?.['Sync existing booking to sheet']?.[0]?.data
						?.main?.[0]?.[0]?.json;
				if (
					execution.status !== 'success' ||
					row?.meetingId !== 'qa-booking-1' ||
					row?.externalEventId !== 'qa-external-event'
				)
					throw new Error('Genuine booking synchronization failed');
				record('genuine booking event synchronizes existing meeting', {
					status: 'pass',
					executionId: execution.id,
				});
			}
		}
		// Activate only a localhost read-only fixture. No production integration or webhook URL is changed.
		const hookId = randomUUID();
		const trigger = {
			id: randomUUID(),
			name: 'Signed event',
			type: 'n8n-nodes-ringee.ringeeTrigger',
			typeVersion: 1,
			position: [0, 0],
			webhookId: hookId,
			parameters: { events: ['call.completed'], options: {} },
			credentials: { ringeeApi: { id: credential.id, name: credential.name } },
		};
		const reader = {
			id: randomUUID(),
			name: 'Read signed call',
			type: 'n8n-nodes-ringee.ringee',
			typeVersion: 1,
			position: [250, 0],
			parameters: {
				resource: 'call',
				operation: 'get',
				callId: '={{ $json.data.callId }}',
				simplify: false,
			},
			credentials: { ringeeApi: { id: credential.id, name: credential.name } },
		};
		const wf = await api('POST', '/rest/workflows', {
			name: 'QA / signed event reception',
			nodes: [trigger, reader],
			connections: { 'Signed event': { main: [[{ node: reader.name, type: 'main', index: 0 }]] } },
			settings: { executionOrder: 'v1' },
			active: false,
		});
		await api('POST', `/rest/workflows/${wf.id}/activate`, {
			versionId: wf.versionId,
			name: 'Local signature fixture',
			description: 'Read-only loopback QA',
		});
		try {
			const body = JSON.stringify({
				event: 'call.completed',
				eventId: 'qa-signed-' + randomUUID(),
				occurredAt: new Date().toISOString(),
				data: { callId: '55555555-5555-4555-8555-555555555555' },
			});
			const timestamp = Math.floor(Date.now() / 1000);
			const signature = (time) =>
				't=' +
				time +
				',v1=' +
				createHmac('sha256', 'whsec_' + 'b'.repeat(64))
					.update(time + '.' + body)
					.digest('hex');
			const send = (sig) =>
				fetch(url + '/webhook/' + hookId + '/webhook', {
					method: 'POST',
					headers: { 'content-type': 'application/json', 'Ringee-Signature': sig },
					body,
				});
			const before = mock.requests.filter(
				(r) => r.path === '/api/v1/calls/55555555-5555-4555-8555-555555555555',
			).length;
			let good;
			for (let attempt = 0; attempt < 20; attempt++) {
				good = await send(signature(timestamp));
				if (good.status !== 404) break;
				await new Promise((r) => setTimeout(r, 200));
			}
			await new Promise((r) => setTimeout(r, 600));
			const bad = await send('t=' + timestamp + ',v1=' + '0'.repeat(64));
			const stale = await send(signature(timestamp - 3600));
			const duplicate = await send(signature(timestamp));
			await new Promise((r) => setTimeout(r, 600));
			const after = mock.requests.filter(
				(r) => r.path === '/api/v1/calls/55555555-5555-4555-8555-555555555555',
			).length;
			if (
				bad.status !== 401 ||
				stale.status !== 401 ||
				good.status !== 200 ||
				duplicate.status !== 200 ||
				after - before !== 1
			)
				throw new Error(
					'Native webhook signature/dedup check failed ' +
						JSON.stringify({
							bad: bad.status,
							stale: stale.status,
							good: good.status,
							duplicate: duplicate.status,
							reads: after - before,
						}),
				);
			record('native raw-body HMAC, timestamp and duplicate event handling', {
				status: 'pass',
				badSignature: 401,
				staleSignature: 401,
				validEvent: 200,
				duplicateEvent: 200,
				downstreamReads: 1,
			});
		} finally {
			await api('POST', `/rest/workflows/${wf.id}/deactivate`, {});
		}
	}
} finally {
	await mock.stop();
	await new Promise((r) => modelServer.close(r));
}
console.log(
	'Finished ' +
		results.length +
		' local n8n executions. Ringee transport mocked; external service outputs replaced by fixtures; waits accelerated; no real calls.',
);
