/* eslint-disable @n8n/community-nodes/no-restricted-imports, @n8n/community-nodes/no-restricted-globals, @n8n/community-nodes/no-dangerous-functions -- tests inspect public exports and evaluate their pure rules; they perform no real service requests or calls */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Json = Record<string, unknown>;
type Item = { json: Json };
type Node = {
	name: string;
	id: string;
	type: string;
	typeVersion: number;
	parameters: Json;
	credentials?: unknown;
	retryOnFail?: boolean;
	onError?: string;
};
type Entry = {
	id: string;
	file: string;
	commercial?: { kind: string; priority: string; slug: string };
};
type Workflow = {
	active: boolean;
	nodes: Node[];
	connections: Record<
		string,
		Record<string, Array<Array<{ node: string; type: string; index: number }>>>
	>;
	pinData: Json;
};
interface Logic {
	normalizeRecords(
		items: Item[],
		config: Json,
		now: unknown,
		kind: string,
		event?: Json | null,
	): Item[];
	classifyResult(result: Json, context: Json, kind: string): Json;
	aggregateCalls(items: Item[], config: Json, now: unknown): Json;
	phoneAtDialTime(row: Json, config: Json, now: unknown): string;
}
const root = join(__dirname, '..');
const entries = (
	JSON.parse(readFileSync(join(root, 'workflows/catalog.json'), 'utf8')) as { templates: Entry[] }
).templates.filter((t) => t.commercial);
const logic = new Function(
	readFileSync(join(root, 'scripts/commercial/logic.mjs'), 'utf8').replace(/export /g, '') +
		'\nreturn {normalizeRecords,classifyResult,aggregateCalls,phoneAtDialTime};',
)() as Logic;
const { DateTime } = createRequire(__filename)('luxon') as {
	DateTime: { fromISO: (iso: string) => unknown };
};
const now = DateTime.fromISO('2026-12-02T15:00:00Z');
const config: Json = {
	callsEnabled: true,
	clientNamespace: 'agency-client',
	maxCallsPerRun: 1,
	startHour: 9,
	endHour: 17,
	callingDays: '1,2,3,4,5',
	reminderMinutes: 60,
	eligibleStage: 'follow_up',
};
const customer = (overrides: Json = {}): Json => ({
	recordId: 'request-1',
	phone: '+1 (415) 555-0123',
	name: 'Alex Example',
	timezone: 'America/New_York',
	consent: true,
	authorized: true,
	consentRecordedAt: '2026-12-02T14:00:00Z',
	suppressionChecked: true,
	doNotCall: false,
	attemptCount: 0,
	status: 'ready',
	...overrides,
});
const normalize = (
	row = customer(),
	kind = 'sheet',
	settings = config,
	at = now,
	event: Json | null = null,
) => logic.normalizeRecords([{ json: row }], settings, at, kind, event)[0].json;

describe('commercial calling eligibility', () => {
	it('requires explicit enablement and a persistent client namespace', () => {
		expect(normalize().eligible).toBe(true);
		expect(normalize(customer(), 'sheet', { ...config, callsEnabled: false }).eligible).toBe(false);
		expect(
			normalize(customer(), 'sheet', { ...config, clientNamespace: 'CHANGE_ME_CLIENT_NAMESPACE' })
				.eligible,
		).toBe(false);
	});
	it.each([
		'phone',
		'recordId',
		'timezone',
		'consent',
		'authorized',
		'consentRecordedAt',
		'suppressionChecked',
		'doNotCall',
		'attemptCount',
	])('fails closed without %s', (field) => {
		const row = customer();
		delete row[field];
		expect(normalize(row).eligible, field).toBe(false);
	});
	it.each(['4155550123', '+1415abc5550123', '+14155550123 ext 5', '+01234567890', '+1; fetch()'])(
		'rejects ambiguous or invalid phone %s',
		(phone) => {
			expect(normalize(customer({ phone })).eligible).toBe(false);
		},
	);
	it('normalizes international formatting without guessing a country code', () => {
		expect(normalize().phone).toBe('+14155550123');
		expect(normalize(customer({ phone: '001 415 555 0123' })).phone).toBe('+14155550123');
	});
	it('uses recipient local hours, rejects weekends, invalid zones, future consent and previous attempts', () => {
		expect(normalize(customer({ timezone: 'America/Los_Angeles' })).eligible).toBe(false);
		expect(normalize(customer({ timezone: 'Mars/Unknown' })).eligible).toBe(false);
		expect(
			normalize(customer(), 'sheet', config, DateTime.fromISO('2026-12-05T15:00:00Z')).eligible,
		).toBe(false);
		expect(normalize(customer({ consentRecordedAt: '2027-01-01T00:00:00Z' })).eligible).toBe(false);
		expect(normalize(customer({ attemptCount: 1 })).eligible).toBe(false);
		expect(normalize(customer({ doNotCall: true })).eligible).toBe(false);
	});
	it('honors daylight saving in the recipient zone', () => {
		expect(
			normalize(
				customer({ consentRecordedAt: '2026-01-01T00:00:00Z' }),
				'sheet',
				config,
				DateTime.fromISO('2026-07-01T13:30:00Z'),
			).eligible,
		).toBe(true);
		expect(
			normalize(
				customer({ consentRecordedAt: '2026-01-01T00:00:00Z' }),
				'sheet',
				config,
				DateTime.fromISO('2026-12-02T13:30:00Z'),
			).eligible,
		).toBe(false);
	});
	it('deduplicates normalized phones and applies a hard five-call cap', () => {
		const rows = Array.from({ length: 8 }, (_, i) => ({
			json: customer({
				recordId: 'lead-' + i,
				phone: '+141555501' + String(20 + i).padStart(2, '0'),
			}),
		}));
		const out = logic.normalizeRecords(
			[...rows, rows[0]],
			{ ...config, maxCallsPerRun: 100 },
			now,
			'sheet',
		);
		expect(out.filter((i) => i.json.eligible)).toHaveLength(5);
		expect(out[8].json.holdReasons).toContain('duplicate_phone_in_input');
		expect(normalize().callKey).toBe(normalize().callKey);
	});
	it('requires an approved, persistent AI-tool authorization', () => {
		expect(normalize(customer(), 'agent').eligible).toBe(false);
		expect(
			normalize(customer({ approved: true, authorizationId: 'approval-1' }), 'agent').eligible,
		).toBe(true);
	});
	it('admits only due CRM activities in the configured stage and eligible invoices', () => {
		expect(
			normalize(customer({ followUpAt: '2026-12-02T14:00:00Z', stage: 'follow_up' }), 'followup')
				.eligible,
		).toBe(true);
		expect(
			normalize(customer({ followUpAt: '2026-12-03T14:00:00Z', stage: 'follow_up' }), 'followup')
				.eligible,
		).toBe(false);
		const invoice = customer({
			invoiceStatus: 'open',
			amountDue: 100,
			dueAt: '2026-12-04T15:00:00Z',
			disputed: false,
		});
		expect(normalize(invoice, 'invoice').eligible).toBe(true);
		expect(normalize({ ...invoice, disputed: true }, 'invoice').eligible).toBe(false);
		expect(normalize({ ...invoice, invoiceStatus: 'paid' }, 'invoice').eligible).toBe(false);
	});
});

describe('appointments and callback identity', () => {
	it('admits timed appointments in the anchored window and rechecks a normalized record', () => {
		const description =
			'Phone: +14155550123\nName: Alex Example\nTimezone: America/New_York\nConsent: true\nConsentRecordedAt: 2026-12-02T14:00:00Z\nAuthorized: true\nSuppressionChecked: true\nDoNotCall: false\nAttemptCount: 0';
		const event = { id: 'calendar-1', start: { dateTime: '2026-12-02T16:05:00Z' }, description };
		const first = normalize(event, 'appointment');
		expect(first.eligible).toBe(true);
		expect(normalize(first, 'appointment').eligible).toBe(true);
		expect(normalize({ ...event, start: { date: '2026-12-02' } }, 'appointment').eligible).toBe(
			false,
		);
		expect(
			normalize({ ...event, start: { dateTime: '2026-12-02T16:15:00Z' } }, 'appointment').eligible,
		).toBe(false);
	});
	it('deduplicates repeated human inbound misses by caller and local day, rejects AI loops and stale events', () => {
		const event = {
			event: 'call.missed',
			eventId: 'event-1',
			occurredAt: '2026-12-02T14:59:00Z',
			data: { callId: 'miss-1', fromNumber: '+14155550123', call: { direction: 'inbound' } },
		};
		const first = normalize(customer(), 'callback', config, now, event);
		expect(first.eligible).toBe(true);
		const repeat = { ...event, eventId: 'event-2', data: { ...event.data, callId: 'miss-2' } };
		expect(normalize(customer(), 'callback', config, now, repeat).callKey).toBe(first.callKey);
		expect(
			normalize(customer(), 'callback', config, now, {
				...event,
				occurredAt: '2026-12-01T15:00:00Z',
			}).eligible,
		).toBe(false);
		expect(
			normalize(customer(), 'callback', config, now, {
				...event,
				data: { ...event.data, agent: { id: 'ai' } },
			}).eligible,
		).toBe(false);
		expect(
			normalize(customer(), 'callback', config, now, {
				...event,
				data: { ...event.data, externalId: 'ringee-callback:previous' },
			}).eligible,
		).toBe(false);
	});
});

describe('real output semantics', () => {
	it('rechecks local hours when the paid node or AI tool actually evaluates the phone', () => {
		const row = normalize();
		expect(logic.phoneAtDialTime(row, config, now)).toBe('+14155550123');
		expect(() =>
			logic.phoneAtDialTime(row, config, DateTime.fromISO('2026-12-02T22:00:00Z')),
		).toThrow(/window/);
		expect(() => logic.phoneAtDialTime(row, { ...config, callsEnabled: false }, now)).toThrow(
			/window/,
		);
	});
	it('never treats missing analysis, no answer or a queued call as a qualified lead', () => {
		expect(logic.classifyResult({ status: 'completed' }, {}, 'qualification').route).toBe(
			'analysis_pending',
		);
		expect(logic.classifyResult({ status: 'no_answer' }, {}, 'qualification').route).toBe(
			'unreached',
		);
		expect(logic.classifyResult({ status: 'queued' }, {}, 'qualification').route).toBe(
			'pending_manual_review',
		);
		expect(
			logic.classifyResult({ status: 'completed', outcome: 'meeting_booked' }, {}, 'qualification')
				.route,
		).toBe('sales_ready');
		expect(
			logic.classifyResult({ status: 'completed', outcome: 'cannot_attend' }, {}, 'appointment')
				.route,
		).toBe('cancelled_by_customer');
		expect(logic.classifyResult({ status: 'cancelled' }, {}, 'invoice').route).toBe('never_dialed');
	});
	it('reports actual answer timestamps and canonical outcomes without inventing money or success', () => {
		const call = {
			id: 'call-1',
			status: 'completed',
			durationSeconds: 60,
			outcome: 'meeting_booked',
		};
		const result = logic.aggregateCalls(
			[
				{ json: call },
				{ json: call },
				{ json: { id: 'call-2', status: 'failed', answeredAt: null, outcome: null } },
			],
			{ reportDays: 1 },
			now,
		);
		expect(result.totalCalls).toBe(2);
		expect(result.answeredCalls).toBe(0);
		expect(result.recordedDurationSeconds).toBe(60);
		expect(result.outcomes).toEqual({ meeting_booked: 1, not_recorded: 1 });
		expect(logic.aggregateCalls([{ json: {} }], { reportDays: 1 }, now).totalCalls).toBe(0);
	});
});

describe.each(entries)('commercial export $id', (entry) => {
	const raw = readFileSync(join(root, 'workflows', entry.file), 'utf8');
	const w = JSON.parse(raw) as Workflow;
	it('is inactive, credential-free, unpinned, connected, and documents real setup', () => {
		expect(w.active).toBe(false);
		expect(w.pinData).toEqual({});
		const names = w.nodes.map((n) => n.name);
		expect(new Set(names).size).toBe(names.length);
		for (const n of w.nodes) expect(n.credentials).toBeUndefined();
		for (const groups of Object.values(w.connections))
			for (const lists of Object.values(groups))
				for (const outputs of lists) for (const edge of outputs) expect(names).toContain(edge.node);
		for (const match of raw.matchAll(/\$\('([^']+)'\)/g)) expect(names).toContain(match[1]);
		const overview = w.nodes.find((n) => n.name === 'Overview')!;
		const content = String(overview.parameters.content);
		expect(overview.parameters.color).toBe(1);
		expect(content).toContain('### How it works');
		expect(content).toContain('### Setup');
		expect(content.split(/\s+/).length).toBeGreaterThanOrEqual(100);
		expect(content.split(/\s+/).length).toBeLessThanOrEqual(300);
		for (const n of w.nodes.filter(
			(n) => n.type === 'n8n-nodes-base.stickyNote' && n.name !== 'Overview',
		))
			expect(String(n.parameters.content).split(/\s+/).length).toBeLessThan(50);
		expect(raw).not.toMatch(
			/cik_live_[0-9a-f]{20}|whsec_[0-9a-f]{20}|xox[bp]-|process\.env|require\(['"](?:fs|node:fs)/,
		);
	});
	it('locks down every billable path and gives errors an explicit destination', () => {
		for (const n of w.nodes.filter((n) => n.onError === 'continueErrorOutput'))
			expect(w.connections[n.name]?.main?.[1]?.length, n.name).toBeGreaterThan(0);
		for (const n of w.nodes.filter((n) => n.parameters.operation === 'startCall')) {
			expect(n.retryOnFail).not.toBe(true);
			const options = n.parameters.options as Json;
			expect(options.idempotencyKey).toBeTruthy();
			expect(options.externalId).toBe(options.idempotencyKey);
			expect(JSON.stringify(options)).not.toMatch(/\$execution|Date\.now|random/);
			if (n.type.endsWith('Tool')) expect(JSON.stringify(n.parameters)).not.toContain('$fromAI');
			const config = w.nodes.find((x) => x.name === 'Configuration')!.parameters.assignments as {
				assignments: Array<{ name: string; value: unknown }>;
			};
			expect(config.assignments.find((x) => x.name === 'callsEnabled')?.value).toBe(false);
			expect(w.nodes.find((x) => x.name === 'Process one record')?.parameters.batchSize).toBe(1);
			expect(w.nodes.find((x) => x.name === 'Withdraw queued call')?.type).toBe(
				'n8n-nodes-ringee.ringee',
			);
		}
		for (const n of w.nodes.filter((n) => n.type.endsWith('Tool')))
			expect(n.parameters.operation).not.toMatch(
				/delete|cancel|createQualification|updateQualification/,
			);
		for (const n of w.nodes.filter((n) => n.type === 'n8n-nodes-base.webhook'))
			expect(n.parameters.authentication).toBe('headerAuth');
	});
});
