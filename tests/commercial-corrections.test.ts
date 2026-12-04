/* eslint-disable @n8n/community-nodes/no-restricted-imports, @n8n/community-nodes/no-restricted-globals, @n8n/community-nodes/no-dangerous-functions -- mock-only regression checks inspect exports and evaluate their embedded pure rules without service requests */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Json = Record<string, unknown>;
type Item = { json: Json };
type Node = { name: string; type: string; parameters: Json };
type Workflow = {
	name: string;
	nodes: Node[];
	connections: Record<string, { main?: Array<Array<{ node: string }>> }>;
};
const root = join(__dirname, '..');
const logic = new Function(
	readFileSync(join(root, 'scripts/commercial/logic.mjs'), 'utf8').replace(/export /g, '') +
		'\nreturn {normalizeRecords,phoneAtDialTime,shapeCallDetail,aggregateCalls};',
)() as {
	normalizeRecords(items: Item[], config: Json, now: unknown, kind: string, event?: Json): Item[];
	phoneAtDialTime(row: Json, config: Json, now: unknown): string;
	shapeCallDetail(call: Json, event: Json, kind: string): Json;
	aggregateCalls(items: Item[], config: Json, now: unknown): Json;
};
const correct = new Function(
	'createHash',
	'normalizeRecords',
	'phoneAtDialTime',
	'shapeCallDetail',
	'aggregateCalls',
	readFileSync(join(root, 'scripts/commercial/corrections.mjs'), 'utf8')
		.replace(/^import .*;$/gm, '')
		.replace(/export /g, '') + '\nreturn correctCommercialWorkflow;',
)(
	createHash,
	logic.normalizeRecords,
	logic.phoneAtDialTime,
	logic.shapeCallDetail,
	logic.aggregateCalls,
) as (workflow: Workflow, kind: string) => Workflow;
const { DateTime } = createRequire(__filename)('luxon') as {
	DateTime: { fromISO(value: string): unknown };
};
const at = (value: string) => DateTime.fromISO(value);
const config: Json = {
	callsEnabled: true,
	clientNamespace: 'example',
	maxCallsPerRun: 1,
	startHour: 0,
	endHour: 24,
	callingDays: '1,2,3,4,5,6,7',
};
const row: Json = {
	recordId: 'lead-1',
	phone: '+14155550123',
	timezone: 'Etc/UTC',
	authorized: true,
	consent: true,
	consentRecordedAt: '2026-12-01T00:00:00Z',
	suppressionChecked: true,
	doNotCall: false,
	attemptCount: 0,
	status: 'ready',
};
const workflow = (slug: string) =>
	JSON.parse(
		readFileSync(join(root, 'workflows/commercial', slug, 'workflow.json'), 'utf8'),
	) as Workflow;
const get = (w: Workflow, name: string) => w.nodes.find((node) => node.name === name)!;
const execute = (w: Workflow, name: string, input: Json, reference: Json = row, state: Json = {}) =>
	new Function('$input', '$', '$getWorkflowStaticData', String(get(w, name).parameters.jsCode))(
		{ first: () => ({ json: input }), all: () => [{ json: input }] },
		() => ({ item: { json: reference } }),
		() => state,
	) as Item[];

describe('commercial review regressions', () => {
	it.each([null, false, true, '', ' ', [], {}, undefined])(
		'rejects an unestablished attempt count: %j',
		(attemptCount) => {
			const [item] = logic.normalizeRecords(
				[{ json: { ...row, attemptCount } }],
				config,
				at('2026-12-02T12:00:00Z'),
				'sheet',
			);
			expect(item.json.eligible).toBe(false);
		},
	);
	it('retains a callback key across midnight and rejects a stale callback at the paid step', () => {
		const event = {
			event: 'call.missed',
			eventId: 'miss-1',
			occurredAt: '2026-12-02T23:58:00Z',
			data: { callId: 'missed-1', fromNumber: row.phone, direction: 'inbound' },
		};
		const before = logic.normalizeRecords(
			[{ json: row }],
			config,
			at('2026-12-02T23:59:00Z'),
			'callback',
			event,
		)[0].json;
		const after = logic.normalizeRecords(
			[{ json: row }],
			config,
			at('2026-12-03T00:01:00Z'),
			'callback',
			event,
		)[0].json;
		expect(before.eligible).toBe(true);
		expect(after.eligible).toBe(true);
		expect(before.callKey).toBe(after.callKey);
		expect(() => logic.phoneAtDialTime(before, config, at('2026-12-03T00:29:00Z'))).toThrow(
			'no longer recent',
		);
	});
	it('refuses ambiguous namespaces without replacing existing valid call keys', () => {
		const [valid] = logic.normalizeRecords(
			[{ json: row }],
			config,
			at('2026-12-02T12:00:00Z'),
			'sheet',
		);
		expect(valid.json.callKey).toBe('ringee-sheet:example:lead-1');
		const [invalid] = logic.normalizeRecords(
			[{ json: row }],
			{ ...config, clientNamespace: 'example:west' },
			at('2026-12-02T12:00:00Z'),
			'sheet',
		);
		expect(invalid.json.eligible).toBe(false);
	});
	it('fails before call submission if the server queues or its policy is unknown', () => {
		const w = workflow('02-lead-qualification');
		for (const capabilities of [
			{ idempotentCalls: true, queuedCalls: true },
			{ idempotentCalls: true },
			{},
		])
			expect(() =>
				execute(w, 'Require immediate dispatch support', { apiVersion: 1, capabilities }),
			).toThrow('No call was submitted');
		expect(
			execute(w, 'Require immediate dispatch support', {
				apiVersion: 1,
				capabilities: { idempotentCalls: true, queuedCalls: false },
			})[0].json,
		).toEqual(row);
		const options = get(w, 'Read Ringee queue policy').parameters.options as Json;
		expect(options.redirect).toEqual({ redirect: { followRedirects: false } });
		expect(get(w, 'Read Ringee queue policy').parameters.url).toBe(
			'https://api.ringee.io/api/v1/capabilities',
		);
	});
	it('never treats queued or unknown status after failed withdrawal as resolved', () => {
		const w = workflow('03-instant-inbound-leads');
		for (const status of ['queued', ''])
			expect(() => execute(w, 'Require resolved withdrawal', { status })).toThrow('still dispatch');
		expect(execute(w, 'Require resolved withdrawal', { status: 'initiating' })).toHaveLength(1);
		expect(w.connections['Withdraw queued call'].main?.[1][0].node).toBe(
			'Reconcile failed withdrawal',
		);
	});
	it('reconciles model failures by the approved key and keeps result IDs outside model control', () => {
		const w = workflow('05-ai-agent-phone-tool');
		expect(w.nodes.some((node) => node.name === 'Read a known call result')).toBe(false);
		expect(w.connections['Approved internal phone assistant'].main?.[1][0].node).toBe(
			'Find calls for the approved voice agent',
		);
		expect(get(w, 'Return accepted call reference').parameters.responseBody).toContain('call_id');
		for (const node of w.nodes.filter((n) => n.type.endsWith('Tool')))
			expect(JSON.stringify(node.parameters)).not.toContain('$fromAI');
	});
	it('keeps failed Slack posts retryable and saves suppression only after acceptance', () => {
		const w = workflow('07-call-summary-to-crm');
		const state: Json = {};
		const reference = { call_id: 'call-1', ready: true };
		expect(execute(w, 'Notify each conversation state once', {}, reference, state)).toHaveLength(1);
		expect(state).toEqual({}); // A rejected post never reaches the acceptance node.
		execute(w, 'Remember accepted Slack notification', {}, reference, state);
		expect(execute(w, 'Notify each conversation state once', {}, reference, state)).toHaveLength(0);
		expect(w.connections['Notify the receiving team'].main?.[0][0].node).toBe(
			'Remember accepted Slack notification',
		);
	});
	it('preserves staff-owned task status and due dates on result refresh', () => {
		const w = workflow('07-call-summary-to-crm');
		const update = (get(w, 'Upsert follow-up task').parameters.columns as Json).value as Json;
		const create = (get(w, 'Create new follow-up task').parameters.columns as Json).value as Json;
		expect(update).not.toHaveProperty('status');
		expect(update).not.toHaveProperty('dueAt');
		expect(create.status).toBe('open');
		expect(create.dueAt).toBeDefined();
	});
	it('does not promote partial analysis or conflate transport answers with voicemail', () => {
		expect(
			logic.shapeCallDetail({ voiceAgentCall: { outcome: 'interested' } }, {}, 'summary').ready,
		).toBe(false);
		expect(
			logic.shapeCallDetail(
				{ voiceAgentCall: { outcome: 'interested', summary: 'Asked for a demo' } },
				{},
				'summary',
			).ready,
		).toBe(true);
		const result = logic.aggregateCalls(
			[
				{ json: { id: 'vm', answeredAt: '2026-12-02T12:00:00Z', outcome: 'voicemail' } },
				{ json: { id: 'yes', answeredAt: '2026-12-02T12:00:00Z', outcome: 'meeting_booked' } },
			],
			{ reportDays: 1 },
			at('2026-12-03T09:00:00Z'),
		);
		expect(result.answeredCalls).toBe(1);
	});
	it.each([
		['02-lead-qualification', 'qualification'],
		['05-ai-agent-phone-tool', 'agent'],
		['06-crm-sales-follow-up', 'followup'],
		['07-call-summary-to-crm', 'summary'],
		['12-sales-call-performance-report', 'report'],
	])(
		'applies the %s corrections repeatedly without duplicating nodes or changing keys',
		(slug, kind) => {
			const original = workflow(slug);
			const once = correct(structuredClone(original), kind);
			expect(correct(structuredClone(once), kind)).toEqual(once);
		},
	);
	it('leaves the export held by n8n submission #24211 byte-for-byte intact', () => {
		const raw = readFileSync(
			join(root, 'workflows/commercial/01-appointment-confirmation/workflow.json'),
		);
		expect(createHash('sha256').update(raw).digest('hex')).toBe(
			'32e6e09d3eddd1ddfb3d43b8f742473e4f182f8d760a366680bf4b6f385827f8',
		);
	});
});
