/* eslint-disable @n8n/community-nodes/no-restricted-imports, @n8n/community-nodes/no-restricted-globals, @n8n/community-nodes/no-dangerous-functions -- tests read the repository files and run its own generator script; tests are never published */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type { INodeParameters, INodeProperties, INodeTypeDescription } from 'n8n-workflow';
import { Ringee } from '../nodes/Ringee/Ringee.node';
import { RingeeTrigger } from '../nodes/RingeeTrigger/RingeeTrigger.node';
import { RINGEE_EVENTS } from '../lib/types';

const root = join(__dirname, '..');
const workflowDir = join(root, 'workflows');

interface WNode {
	id: string;
	name: string;
	type: string;
	typeVersion: number;
	position: [number, number];
	parameters: Record<string, unknown>;
	credentials?: unknown;
	webhookId?: string;
	onError?: string;
}
interface Workflow {
	name: string;
	nodes: WNode[];
	connections: Record<
		string,
		Record<string, Array<Array<{ node: string; type: string; index: number }>>>
	>;
	pinData?: Record<string, unknown[]>;
	active?: boolean;
}
interface CatalogEntry {
	id: string;
	file: string;
	title: string;
	description: string;
	businessUseCase: string;
	audience: string;
	requiredIntegrations: string[];
	ringeeFeatures: string[];
	credentials: string[];
	prerequisites: string[];
	configuration: string[];
	sampleData: string;
	errorHandling: string;
	expectedResults: string;
	status: Record<string, boolean>;
	publicationStatus: string;
	ringeeLink: string;
}

const catalog = (
	JSON.parse(readFileSync(join(workflowDir, 'catalog.json'), 'utf8')) as {
		templates: CatalogEntry[];
	}
).templates;
// Commercial exports have dedicated business-rule and graph coverage in commercial-workflows.test.ts.
const workflows = catalog
	.filter((entry) => !entry.file.startsWith('commercial/'))
	.map((entry) => ({
		entry,
		workflow: JSON.parse(readFileSync(join(workflowDir, entry.file), 'utf8')) as Workflow,
		raw: readFileSync(join(workflowDir, entry.file), 'utf8'),
	}));

/** The n8n nodes the templates use, with the versions they were checked against (n8n 2.x). */
const KNOWN: Record<string, number[]> = {
	'n8n-nodes-ringee.ringee': [1],
	'n8n-nodes-ringee.ringeeTrigger': [1],
	'n8n-nodes-ringee.ringeeTool': [1],
	'n8n-nodes-base.stickyNote': [1],
	'n8n-nodes-base.noOp': [1],
	'n8n-nodes-base.manualTrigger': [1],
	'n8n-nodes-base.scheduleTrigger': [1.3],
	'n8n-nodes-base.webhook': [2.2],
	'n8n-nodes-base.respondToWebhook': [1.5],
	'n8n-nodes-base.wait': [1, 1.1],
	'n8n-nodes-base.set': [3.5],
	'n8n-nodes-base.if': [2.3],
	'n8n-nodes-base.switch': [3.5],
	'n8n-nodes-base.httpRequest': [4.5],
	'n8n-nodes-base.googleCalendar': [1.3],
	'n8n-nodes-base.googleSheets': [4.7],
	'n8n-nodes-base.googleSheetsTrigger': [1],
	'n8n-nodes-base.hubspot': [2.3],
	'n8n-nodes-base.hubspotTrigger': [1],
	'n8n-nodes-base.facebookLeadAdsTrigger': [1],
	'n8n-nodes-base.highLevel': [2],
	'n8n-nodes-base.slack': [2.7],
	'@n8n/n8n-nodes-langchain.chatTrigger': [1.5],
	'@n8n/n8n-nodes-langchain.agent': [3.1],
	'@n8n/n8n-nodes-langchain.lmChatOpenAi': [1.3],
	'@n8n/n8n-nodes-langchain.memoryBufferWindow': [1.4],
};

const ringee = new Ringee().description;
const ringeeDescriptions: Record<string, INodeTypeDescription> = {
	'n8n-nodes-ringee.ringee': ringee,
	'n8n-nodes-ringee.ringeeTrigger': new RingeeTrigger().description,
	// n8n derives the tool variant from the action node; its name ends in "Tool".
	'n8n-nodes-ringee.ringeeTool': { ...ringee, name: 'ringeeTool' },
};

/** Empty selections are the user's to make; fill them to check what appears after one. */
function fill(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(fill);
	if (value && typeof value === 'object') {
		const object = value as Record<string, unknown>;
		if (object.__rl && object.value === '') return { ...object, value: 'PLACEHOLDER' };
		return Object.fromEntries(Object.entries(object).map(([k, v]) => [k, fill(v)]));
	}
	return value;
}

/** Keys the node was given that its description does not show for those options. */
function unseenParameters(
	given: Record<string, unknown>,
	kept: Record<string, unknown>,
	properties: INodeProperties[],
	trail = '',
): string[] {
	const problems: string[] = [];
	for (const key of Object.keys(given)) {
		if (!(key in kept)) {
			problems.push(`${trail}${key}`);
			continue;
		}
		const property = properties.find((p) => p.name === key);
		const value = given[key];
		if (
			property?.type === 'collection' &&
			Array.isArray(property.options) &&
			value &&
			typeof value === 'object'
		) {
			problems.push(
				...unseenParameters(
					value as Record<string, unknown>,
					(kept[key] ?? {}) as Record<string, unknown>,
					property.options as INodeProperties[],
					`${trail}${key}.`,
				),
			);
		}
	}
	return problems;
}

const reachable = (
	workflow: Workflow,
	from: string,
	stopAt: (node: WNode) => boolean,
): Set<string> => {
	const byName = new Map(workflow.nodes.map((n) => [n.name, n]));
	const seen = new Set<string>();
	const queue = [from];
	while (queue.length) {
		const name = queue.shift()!;
		for (const group of Object.values(workflow.connections[name] ?? {})) {
			for (const list of group) {
				for (const connection of list ?? []) {
					if (seen.has(connection.node)) continue;
					seen.add(connection.node);
					const node = byName.get(connection.node);
					if (node && !stopAt(node)) queue.push(connection.node);
				}
			}
		}
	}
	return seen;
};

/**
 * The order n8n 2.x runs nodes in with `executionOrder: v1`, supposing every node
 * returns items on every output (the worst case for what can run before what).
 * It is depth-first, and the nodes a node leads to (from all its outputs, the
 * error output included) go topmost first, then leftmost: the sort in
 * `WorkflowExecute.processRunExecutionData` (n8n-core 2.49), which then puts them
 * at the front of the stack. So a branch finishes, Waits included, before the
 * branch beside it starts, and a node that fails and stops the run abandons every
 * branch still waiting its turn.
 */
const runOrder = (workflow: Workflow, from: string): string[] => {
	const byName = new Map(workflow.nodes.map((n) => [n.name, n]));
	const order: string[] = [];
	const stack = [from];
	while (stack.length) {
		const name = stack.shift()!;
		if (order.includes(name)) continue;
		order.push(name);
		const next = Object.values(workflow.connections[name] ?? {})
			.flat()
			.flatMap((list) => list ?? [])
			.map((connection) => byName.get(connection.node)!)
			.sort((a, b) => a.position[1] - b.position[1] || a.position[0] - b.position[0]);
		stack.unshift(...next.map((n) => n.name));
	}
	return order;
};

/**
 * The nodes that run before a template's queue watcher and would stop the run,
 * and the watcher with it, if they failed. Waits, Sets and the like have no
 * outside system to fail on; everything else must continue on an error output.
 */
const unprotectedBeforeWatcher = (workflow: Workflow): string[] => {
	const starter = workflow.nodes.find((n) => n.parameters.operation === 'startCall')!;
	const order = runOrder(workflow, starter.name);
	const cannotFail = new Set([
		'n8n-nodes-base.noOp',
		'n8n-nodes-base.set',
		'n8n-nodes-base.if',
		'n8n-nodes-base.switch',
		'n8n-nodes-base.wait',
	]);
	return order.slice(1, order.indexOf('Was the operation queued?')).filter((name) => {
		const node = workflow.nodes.find((n) => n.name === name)!;
		return (
			!cannotFail.has(node.type) &&
			!['continueErrorOutput', 'continueRegularOutput'].includes(node.onError ?? '')
		);
	});
};

describe('the catalog', () => {
	it('lists every template file, and only files that exist', () => {
		const onDisk = [
			...readdirSync(workflowDir).filter((f) => f.endsWith('.json') && f !== 'catalog.json'),
			...readdirSync(join(workflowDir, 'alternatives')).map((f) => `alternatives/${f}`),
			...readdirSync(join(workflowDir, 'commercial'), { withFileTypes: true })
				.filter((entry) => entry.isDirectory())
				.map((entry) => `commercial/${entry.name}/workflow.json`),
		].sort();
		expect(catalog.map((c) => c.file).sort()).toEqual(onDisk);
		expect(new Set(catalog.map((c) => c.id)).size).toBe(catalog.length);
	});

	it('describes each template completely', () => {
		for (const entry of catalog) {
			for (const field of [
				'title',
				'description',
				'businessUseCase',
				'audience',
				'sampleData',
				'errorHandling',
				'expectedResults',
				'publicationStatus',
			] as const) {
				expect(entry[field], `${entry.id}.${field}`).toBeTruthy();
			}
			for (const field of [
				'requiredIntegrations',
				'ringeeFeatures',
				'credentials',
				'prerequisites',
				'configuration',
			] as const) {
				expect(entry[field].length, `${entry.id}.${field}`).toBeGreaterThan(0);
			}
			expect(entry.ringeeLink).toBe('https://ringee.io');
			// n8n templates are found by search: titles say what they do.
			expect(entry.title.length, entry.id).toBeGreaterThan(30);
		}
	});

	it('does not claim a template was tested with accounts it was not tested with', () => {
		for (const entry of catalog)
			expect(entry.status.testedWithLiveThirdPartyAccounts, entry.id).toBe(false);
	});

	it('has generated documentation that is up to date', () => {
		expect(() =>
			execFileSync(process.execPath, [join(root, 'scripts/build-template-docs.mjs'), '--check'], {
				stdio: 'pipe',
			}),
		).not.toThrow();
	});
});

describe.each(workflows)('template $entry.id', ({ entry, workflow, raw }) => {
	const names = workflow.nodes.map((n) => n.name);

	it('is a well-formed, inactive workflow', () => {
		expect(workflow.name.length).toBeGreaterThan(10);
		expect(workflow.active ?? false).toBe(false);
		expect(new Set(names).size).toBe(names.length);
		expect(new Set(workflow.nodes.map((n) => n.id)).size).toBe(workflow.nodes.length);
		for (const node of workflow.nodes) {
			expect(node.position, node.name).toHaveLength(2);
			expect(node.typeVersion, node.name).toBeGreaterThan(0);
		}
		for (const [from, groups] of Object.entries(workflow.connections)) {
			expect(names, `connection from ${from}`).toContain(from);
			for (const list of Object.values(groups)) {
				for (const outputs of list)
					for (const c of outputs ?? []) expect(names, `${from} → ${c.node}`).toContain(c.node);
			}
		}
		for (const key of Object.keys(workflow.pinData ?? {}))
			expect(names, `pinData for ${key}`).toContain(key);
	});

	it('uses only n8n nodes and versions it was checked against', () => {
		for (const node of workflow.nodes) {
			expect(KNOWN[node.type], `${node.name}: ${node.type}`).toBeDefined();
			expect(KNOWN[node.type], `${node.name}: ${node.type} v${node.typeVersion}`).toContain(
				node.typeVersion,
			);
		}
	});

	it('explains itself: sticky notes, a link to Ringee, a consent reminder', () => {
		const notes = workflow.nodes
			.filter((n) => n.type === 'n8n-nodes-base.stickyNote')
			.map((n) => String(n.parameters.content));
		expect(notes.length).toBeGreaterThanOrEqual(2);
		expect(notes.join('\n')).toContain('https://ringee.io');
		if (entry.id !== 'alt-01-ai-appointment-reminder-http-request')
			expect(notes.join('\n')).toMatch(/Ringee/);
		expect(notes.join('\n').toLowerCase()).toMatch(/consent|agreed to be|permission/);
	});

	it('carries no credentials, secrets or real people', () => {
		expect(workflow.nodes.every((n) => n.credentials === undefined)).toBe(true);
		expect(raw).not.toMatch(/cik_live_[0-9a-f]{20,}/);
		expect(raw).not.toMatch(/whsec_[0-9a-f]{20,}/);
		expect(raw).not.toMatch(/sk-[A-Za-z0-9]{20,}/);
		expect(raw).not.toMatch(/xox[bp]-/);
		// Phone numbers are in the 555-0100…0199 range reserved for fiction.
		for (const number of raw.match(/\+\d{9,}/g) ?? []) {
			expect(number, `${entry.id}: ${number}`).toMatch(/^\+1415555 ?01\d\d$|^\+1415555 ?0\d\d\d$/);
			expect(Number(number.slice(-4)), number).toBeLessThan(200);
		}
	});

	it('gives every webhook-based node its own stable webhook id', () => {
		const hooked = workflow.nodes.filter((n) =>
			[
				'n8n-nodes-base.webhook',
				'n8n-nodes-base.wait',
				'n8n-nodes-ringee.ringeeTrigger',
				'@n8n/n8n-nodes-langchain.chatTrigger',
				'n8n-nodes-base.hubspotTrigger',
			].includes(n.type),
		);
		for (const node of hooked) expect(node.webhookId, node.name).toMatch(/^[0-9a-f-]{36}$/);
	});

	it('gives every Ringee node parameters its description actually shows', () => {
		for (const node of workflow.nodes.filter((n) => n.type in ringeeDescriptions)) {
			const description = ringeeDescriptions[node.type];
			const parameters = fill(node.parameters) as INodeParameters;
			const kept = NodeHelpers.getNodeParameters(
				description.properties,
				parameters,
				true,
				false,
				node as never,
				description,
			) as Record<string, unknown>;
			expect(
				unseenParameters(parameters as Record<string, unknown>, kept, description.properties),
				node.name,
			).toEqual([]);
		}
	});

	it('lets the user choose the agent; the template never hard-codes one', () => {
		for (const node of workflow.nodes.filter((n) => n.parameters.operation === 'startCall')) {
			expect(node.parameters.agentId, node.name).toEqual({ __rl: true, value: '', mode: 'list' });
		}
	});

	it('listens only for events Ringee sends', () => {
		const known = RINGEE_EVENTS.map((e) => e.value) as string[];
		for (const node of workflow.nodes.filter((n) => n.type === 'n8n-nodes-ringee.ringeeTrigger')) {
			for (const event of node.parameters.events as string[])
				expect(known, node.name).toContain(event);
		}
	});

	it('never places a call twice for the same thing', () => {
		for (const node of workflow.nodes.filter(
			(n) => n.parameters.operation === 'startCall' && n.type === 'n8n-nodes-ringee.ringee',
		)) {
			const options = node.parameters.options as Record<string, string>;
			if (entry.id === '00-quick-start-first-ai-call') continue; // a button click: one run, one call
			expect(options.idempotencyKey, `${node.name} needs an idempotency key`).toBeTruthy();
			expect(
				options.externalId,
				`${node.name} needs an external id to find the record again`,
			).toBeTruthy();
		}
		for (const node of workflow.nodes.filter(
			(n) => n.type === 'n8n-nodes-base.httpRequest' && String(n.parameters.method) === 'POST',
		)) {
			expect(JSON.stringify(node.parameters), node.name).toContain('Idempotency-Key');
		}
	});

	it('finds the calls it started: the trigger prefix matches the external id', () => {
		const starters = workflow.nodes.filter(
			(n) => n.parameters.operation === 'startCall' && n.type === 'n8n-nodes-ringee.ringee',
		);
		const triggers = workflow.nodes.filter((n) => n.type === 'n8n-nodes-ringee.ringeeTrigger');
		for (const trigger of triggers) {
			const prefix = (trigger.parameters.options as Record<string, string>).externalIdPrefix;
			if (!prefix || starters.length === 0) continue;
			const matches = starters.some((s) =>
				String((s.parameters.options as Record<string, string>).externalId).includes(`'${prefix}'`),
			);
			expect(matches, `${trigger.name} listens for ${prefix} but no call is started with it`).toBe(
				true,
			);
		}
	});

	it('never reads a call result straight after starting the call', () => {
		const resultReaders = new Set(
			workflow.nodes
				.filter(
					(n) =>
						n.parameters.operation === 'getCallResult' ||
						(n.type === 'n8n-nodes-base.httpRequest' &&
							/ai-voice-agents\/calls\//.test(String(n.parameters.url))),
				)
				.map((n) => n.name),
		);
		for (const starter of workflow.nodes.filter(
			(n) =>
				n.parameters.operation === 'startCall' ||
				(n.type === 'n8n-nodes-base.httpRequest' && String(n.parameters.method) === 'POST'),
		)) {
			// Walk on from the call, but stop at a Wait: whatever lies past it is allowed to read.
			const beforeAnyWait = reachable(
				workflow,
				starter.name,
				(n) => n.type === 'n8n-nodes-base.wait',
			);
			for (const reader of resultReaders) {
				expect(
					beforeAnyWait.has(reader),
					`${reader} runs right after ${starter.name} without waiting`,
				).toBe(false);
			}
		}
	});

	it('never starts a paid call from a webhook that anyone who finds its URL could post to', () => {
		const placesCalls = workflow.nodes.some(
			(n) =>
				n.parameters.operation === 'startCall' ||
				(n.type === 'n8n-nodes-base.httpRequest' &&
					String(n.parameters.method) === 'POST' &&
					/ai-voice-agents\/.+\/calls/.test(String(n.parameters.url))),
		);
		if (!placesCalls) return;
		// A fixed, readable path is not a secret: the template is public.
		for (const hook of workflow.nodes.filter((n) =>
			['n8n-nodes-base.webhook', 'n8n-nodes-base.formTrigger'].includes(n.type),
		)) {
			expect(
				['basicAuth', 'headerAuth', 'jwtAuth'],
				`${hook.name} starts paid calls and needs authentication`,
			).toContain(hook.parameters.authentication);
		}
	});

	it('gives a call that cannot be placed somewhere to go when a batch started it', () => {
		// One rejected number (Do-Not-Call, invalid) must not stop the rest of the
		// batch: the triggers below do not hand the later items over again.
		const batchTriggers = workflow.nodes.filter((n) =>
			[
				'n8n-nodes-base.scheduleTrigger',
				'n8n-nodes-base.googleSheetsTrigger',
				'n8n-nodes-base.hubspotTrigger',
			].includes(n.type),
		);
		for (const trigger of batchTriggers) {
			const downstream = reachable(workflow, trigger.name, () => false);
			for (const node of workflow.nodes.filter(
				(n) =>
					downstream.has(n.name) &&
					n.type === 'n8n-nodes-ringee.ringee' &&
					n.parameters.operation === 'startCall',
			)) {
				expect(node.onError, `${node.name} needs its own error output`).toBe('continueErrorOutput');
				const outputs = workflow.connections[node.name]?.main ?? [];
				expect(outputs[1]?.length ?? 0, `${node.name}: error output goes nowhere`).toBeGreaterThan(
					0,
				);
			}
		}
	});

	it('never lets a failure disappear: every error output that is switched on goes somewhere', () => {
		// "Continue (using error output)" with nothing on it makes the run succeed
		// and hides the failure; the node a template ends it on is where a person
		// attaches an alert.
		for (const node of workflow.nodes.filter((n) => n.onError === 'continueErrorOutput')) {
			const outputs = workflow.connections[node.name]?.main ?? [];
			expect(outputs[1]?.length ?? 0, `${node.name}: error output goes nowhere`).toBeGreaterThan(0);
		}
	});

	it('never acts on a call result before it has checked that the result exists', () => {
		for (const reader of workflow.nodes.filter(
			(n) =>
				n.type === 'n8n-nodes-ringee.ringee' &&
				((n.parameters.resource === 'aiAgent' && n.parameters.operation === 'getCallResult') ||
					(n.parameters.resource === 'transcript' && n.parameters.operation === 'getAnalysis')),
		)) {
			// The last try of a bounded retry may write what it has, labelled as pending.
			if (/second try/i.test(reader.name)) continue;
			// The success output: an error output carries no result to act on.
			const next = workflow.connections[reader.name]?.main?.[0] ?? [];
			for (const connection of next) {
				const target = workflow.nodes.find((n) => n.name === connection.node)!;
				expect(
					['n8n-nodes-base.if', 'n8n-nodes-base.switch'],
					`${reader.name} feeds ${target.name} without checking the analysis is ready`,
				).toContain(target.type);
			}
		}
	});

	it('invents no contact: no placeholder address stands in for a missing one', () => {
		expect(raw).not.toMatch(/example\.invalid/);
	});

	it('calls a missed caller back at most once per four hours, never forever', () => {
		const starter = workflow.nodes.find(
			(n) => n.name === 'Call them back' && n.parameters.operation === 'startCall',
		);
		if (!starter) return;
		const expression = String(
			(starter.parameters.options as Record<string, string>).idempotencyKey,
		);
		const keyFor = (number: string, missedAtMs: number, runAtMs = missedAtMs) => {
			const missedAt = new Date(missedAtMs).toISOString();
			return new Function(
				'$',
				'$now',
				`return (${expression.replace(/^=\{\{/, '').replace(/\}\}$/, '')});`,
			)(
				() => ({
					item: {
						json: {
							occurredAt: missedAt,
							data: { fromNumber: number, callId: 'call-1', occurredAt: missedAt },
						},
					},
				}),
				{ toMillis: () => runAtMs },
			) as string;
		};
		const noon = Date.UTC(2026, 10, 24, 12, 0, 0);
		const key = keyFor('+1 (415) 555-0123', noon);
		expect(key).toMatch(/^callback-\+14155550123-\d+$/);
		// A retry of the same missed call is the same operation, however late it runs...
		expect(keyFor('+14155550123', noon, noon + 30 * 3_600_000)).toBe(key);
		// ...and so is the same caller ringing again within the window...
		expect(keyFor('+14155550123', noon + 3 * 3_600_000)).toBe(key);
		// ...another caller, or the same one much later, is a new one.
		expect(keyFor('+14155550124', noon)).not.toBe(key);
		expect(keyFor('+14155550123', noon + 5 * 3_600_000)).not.toBe(key);
	});

	it('reads the phone number from one line, never into the next', () => {
		const prepare = workflow.nodes.find(
			(n) => n.type === 'n8n-nodes-base.set' && JSON.stringify(n.parameters).includes('Phone:'),
		);
		if (!prepare) return;
		const assignments = (
			prepare.parameters.assignments as { assignments: Array<{ name: string; value: string }> }
		).assignments;
		const expression = assignments.find((a) => a.name === 'phone')!.value;
		const read = new Function(
			'$json',
			`return (${expression.replace(/^=\{\{/, '').replace(/\}\}$/, '')});`,
		) as (json: unknown) => string;
		expect(read({ description: 'Phone: +14155550123\n12 Main Street\nName: Ada' })).toMatch(
			/^\+?14155550123$/,
		);
		expect(read({ description: 'Name: Ada\nPhone: +1 (415) 555-0123' }).replace(/\D/g, '')).toBe(
			'14155550123',
		);
		expect(read({ description: 'No number here' })).toBe('');
	});
});

describe('the HTTP Request alternative', () => {
	it('needs no community node', () => {
		const alternative = workflows.find((w) => w.entry.file.startsWith('alternatives/'))!;
		expect(alternative.workflow.nodes.some((n) => n.type.startsWith('n8n-nodes-ringee'))).toBe(
			false,
		);
		expect(existsSync(join(workflowDir, alternative.entry.file))).toBe(true);
	});
});

describe('what the templates do with real inputs', () => {
	interface Condition {
		leftValue: string;
		rightValue: unknown;
		operator: { type: string; operation: string };
	}
	const template = (id: string) => workflows.find((w) => w.entry.id === id)!.workflow;
	const nodeOf = (workflow: Workflow, name: string) => workflow.nodes.find((n) => n.name === name)!;
	const inner = (expression: unknown) =>
		String(expression)
			.replace(/^=\{\{/, '')
			.replace(/\}\}$/, '');
	const run = (expression: unknown, names: string[], ...values: unknown[]) =>
		new Function(...names, `return (${inner(expression)});`)(...values) as unknown;
	const conditionsOf = (node: WNode) =>
		node.parameters.conditions as { conditions: Condition[]; combinator: string };
	const assignmentsOf = (node: WNode) =>
		(node.parameters.assignments as { assignments: Array<{ name: string; value: string }> })
			.assignments;
	/** What an IF node lets through, for the operators the templates use. */
	const passes = (node: WNode, json: Record<string, unknown>) =>
		conditionsOf(node).conditions.every((c) => {
			const value = run(c.leftValue, ['$json'], json);
			return c.operator.operation === 'notEmpty' ? String(value ?? '') !== '' : value === true;
		});

	it('calls a meeting only when its own timed start falls in the run’s window', () => {
		// n8n's expressions use luxon, which n8n-workflow brings along.
		const { DateTime } = createRequire(__filename)('luxon') as { DateTime: unknown };
		for (const id of [
			'01-ai-appointment-reminder',
			'alt-01-ai-appointment-reminder-http-request',
		]) {
			const workflow = template(id);
			const calendar = nodeOf(workflow, 'Meetings in about an hour');
			expect(calendar.parameters.returnAll, `${id} reads every page`).toBe(true);
			const $ = () => ({ first: () => ({ json: { timestamp: '2026-11-24T15:00:07.123-04:00' } }) });
			const [condition] = conditionsOf(nodeOf(workflow, 'Starts in about an hour?')).conditions;
			const starts = (start: Record<string, unknown>) =>
				run(condition.leftValue, ['$json', '$', 'DateTime'], { start }, $, DateTime);
			expect(starts({ dateTime: '2026-11-24T15:55:00-04:00' }), id).toBe(true);
			expect(starts({ dateTime: '2026-11-24T16:09:59-04:00' }), id).toBe(true);
			// The next run's window, and one that has passed.
			expect(starts({ dateTime: '2026-11-24T16:10:00-04:00' }), id).toBe(false);
			expect(starts({ dateTime: '2026-11-24T15:54:59-04:00' }), id).toBe(false);
			// Under way already, or all day: Google returns both for the window.
			expect(starts({ dateTime: '2026-11-24T14:30:00-04:00' }), id).toBe(false);
			expect(starts({ date: '2026-11-24' }), id).toBe(false);
			// The query's two bounds come from the same run time.
			const bound = (expression: unknown) =>
				Date.parse(String(run(expression, ['$', 'DateTime'], $, DateTime)));
			expect(bound(calendar.parameters.timeMin), id).toBe(Date.parse('2026-11-24T15:55:00-04:00'));
			expect(bound(calendar.parameters.timeMax), id).toBe(Date.parse('2026-11-24T16:10:00-04:00'));
		}
	});

	it('finds a lead’s row by its Lead ID, which the Row Added trigger does carry', () => {
		const workflow = template('02-automatic-lead-qualification');
		// The trigger's item is the row's columns, and nothing else: no row_number.
		const row = { 'Lead ID': ' L-1042 ', Name: 'Ada Lovelace', Phone: '+14155550123' };
		const prepared = Object.fromEntries(
			assignmentsOf(nodeOf(workflow, 'Prepare lead')).map((a) => [
				a.name,
				run(a.value, ['$json'], row),
			]),
		);
		expect(prepared.leadId).toBe('L-1042');
		const options = nodeOf(workflow, 'Start qualification call').parameters.options as Record<
			string,
			string
		>;
		for (const key of [options.externalId, options.idempotencyKey])
			expect(run(key, ['$json'], prepared)).toBe('lead-L-1042');
		for (const name of ['Mark row as called', 'Write result to the sheet']) {
			const columns = nodeOf(workflow, name).parameters.columns as {
				matchingColumns: string[];
				value: Record<string, string>;
			};
			expect(columns.matchingColumns, name).toEqual(['Lead ID']);
			expect(columns.value['Lead ID'], name).toBeTruthy();
		}
		expect(JSON.stringify(workflow)).not.toContain('row_number');
	});

	it('reads a simplified Facebook lead and calls only on an explicit yes', () => {
		const workflow = template('04-facebook-lead-ads-ai-call');
		// The trigger's item with Simplify Output on (n8n 2.49): the answers sit under `data`.
		const lead = (data: Record<string, unknown>) => ({
			id: 'l-1',
			data,
			form: { id: 'f-1', name: 'Demo request' },
			created_time: '2026-11-24T15:00:00+0000',
		});
		const prepare = (item: unknown) =>
			Object.fromEntries(
				assignmentsOf(nodeOf(workflow, 'Prepare lead')).map((a) => [
					a.name,
					run(a.value, ['$json'], item),
				]),
			);
		const gate = nodeOf(workflow, 'Phone and consent to call?');
		expect(conditionsOf(gate).combinator).toBe('and');
		const ada = prepare(
			lead({
				phone_number: '+14155550123',
				full_name: 'Ada Lovelace',
				email: 'ada@example.com',
				consent_to_call: 'Yes',
			}),
		);
		expect(ada).toMatchObject({
			phone: '+14155550123',
			fullName: 'Ada Lovelace',
			email: 'ada@example.com',
			leadId: 'l-1',
			consent: 'yes',
		});
		expect(passes(gate, ada)).toBe(true);
		expect(
			prepare(lead({ first_name: 'Ada', last_name: 'Lovelace', phone_number: '+1' })).fullName,
		).toBe('Ada Lovelace');
		for (const answer of [undefined, '', 'no', 'No, thanks'])
			expect(
				passes(gate, prepare(lead({ phone_number: '+14155550123', consent_to_call: answer }))),
				String(answer),
			).toBe(false);
		expect(passes(gate, prepare(lead({ consent_to_call: 'yes' })))).toBe(false);
	});

	it('refuses a no-show without its meeting ID or phone, and logs only on one exact contact', () => {
		const workflow = template('03-missed-meeting-follow-up');
		expect(nodeOf(workflow, 'Meeting was missed').parameters.responseMode).toBe('responseNode');
		const gate = nodeOf(workflow, 'Has a meeting ID and a phone?');
		const accepts = (body: Record<string, unknown>) => passes(gate, { body });
		expect(accepts({ phone: '+14155550123', meetingId: 'mtg_123' })).toBe(true);
		expect(accepts({ phone: '+14155550123', meetingId: 42 })).toBe(true);
		expect(accepts({ phone: '+14155550123' })).toBe(false);
		expect(accepts({ phone: '  ', meetingId: 'mtg_123' })).toBe(false);
		const [accepted, refused] = workflow.connections['Has a meeting ID and a phone?'].main;
		expect(nodeOf(workflow, accepted[0].node).type).toBe('n8n-nodes-base.respondToWebhook');
		const refusal = nodeOf(workflow, refused[0].node);
		expect((refusal.parameters.options as { responseCode: number }).responseCode).toBe(400);
		expect(workflow.connections[refusal.name]).toBeUndefined();
		expect(
			reachable(workflow, accepted[0].node, () => false).has('Offer a new time by phone'),
		).toBe(true);
		// A meeting that some other call booked never reaches HubSpot.
		expect(
			(nodeOf(workflow, 'New meeting booked').parameters.options as Record<string, unknown>)
				.externalIdPrefix,
		).toBe('noshow-');
		const [one] = conditionsOf(nodeOf(workflow, 'Exactly one contact?')).conditions;
		const matches = (count: number) =>
			run(one.leftValue, ['$input'], { all: () => Array.from({ length: count }) });
		expect(matches(1)).toBe(one.rightValue);
		expect(matches(2)).not.toBe(one.rightValue);
		expect(workflow.connections['Exactly one contact?'].main[0].map((e) => e.node)).toEqual([
			'Log the new meeting in HubSpot',
		]);
	});

	it('reads a result again after a failed read, and hands a second failure to a person', () => {
		for (const id of [
			'01-ai-appointment-reminder',
			'02-automatic-lead-qualification',
			'05-hubspot-lead-calling',
		]) {
			const workflow = template(id);
			const first = nodeOf(workflow, 'Get call result');
			const second = nodeOf(workflow, 'Get call result (second try)');
			expect(first.onError, id).toBe('continueErrorOutput');
			expect(second.onError, id).toBe('continueErrorOutput');
			expect(
				workflow.connections[first.name].main[1].map((e) => nodeOf(workflow, e.node).type),
				id,
			).toEqual(['n8n-nodes-base.wait']);
			expect(reachable(workflow, first.name, () => false).has(second.name), id).toBe(true);
		}
	});
});

describe.each(
	workflows.filter(({ workflow }) =>
		workflow.nodes.some(
			(node) =>
				node.type === 'n8n-nodes-ringee.ringee' && node.parameters.operation === 'startCall',
		),
	),
)('queued deadline branch $entry.id', ({ workflow }) => {
	it('closes eventless operations with bounded status reads and never redials', () => {
		const byName = (name: string) => workflow.nodes.find((node) => node.name === name)!;
		const starter = workflow.nodes.find((node) => node.parameters.operation === 'startCall')!;
		const queued = byName('Was the operation queued?');
		const remember = byName('Remember queued operation');
		const wait = byName('Wait until queue deadline');
		const status = byName('Check queued call status');
		const outcome = byName('Queue check: inspect attention items');
		expect(
			workflow.connections[starter.name].main[0].some((edge) => edge.node === queued.name),
		).toBe(true);
		expect(reachable(workflow, starter.name, () => false).has(status.name)).toBe(true);
		expect(status.parameters).toMatchObject({ resource: 'aiAgent', operation: 'getCallStatus' });
		expect(status.onError).toBe('continueErrorOutput');
		for (const branch of workflow.connections[status.name].main)
			expect(branch.some((edge) => edge.node === outcome.name)).toBe(true);
		const afterStatus = reachable(workflow, status.name, () => false);
		expect(afterStatus.has(wait.name)).toBe(false);
		expect(afterStatus.has(starter.name)).toBe(false);
		expect(workflow.connections[outcome.name]).toBeUndefined();

		const evaluate = (expression: unknown, json: Record<string, unknown>, inputs = [json]) =>
			new Function(
				'$json',
				'$input',
				'Date',
				'return (' +
					String(expression)
						.replace(/^=\{\{/, '')
						.replace(/\}\}$/, '') +
					');',
			)(
				json,
				{ all: () => inputs.map((value) => ({ json: value })) },
				{ now: () => Date.UTC(2026, 11, 1, 12), parse: Date.parse },
			);
		const condition = (
			queued.parameters.conditions as {
				conditions: Array<{ leftValue: string; rightValue: string }>;
			}
		).conditions[0];
		expect(evaluate(condition.leftValue, { status: 'queued' })).toBe(condition.rightValue);
		expect(evaluate(condition.leftValue, { status: 'initiating' })).not.toBe(condition.rightValue);
		const fields = (node: WNode) =>
			(node.parameters.assignments as { assignments: Array<{ name: string; value: string }> })
				.assignments;
		expect(
			evaluate(fields(remember).find((field) => field.name === 'call_id')!.value, {
				call_id: 'operation-1',
			}),
		).toBe('operation-1');
		expect(status.parameters.callId).toBe('={{ $json.call_id }}');
		expect(wait.parameters.unit).toBe('seconds');
		expect(
			evaluate(wait.parameters.amount, {}, [
				{ expires_at: '2026-12-01T12:01:00Z' },
				{ expires_at: '2026-12-01T12:02:00Z' },
			]),
		).toBe(121);
		for (const expiry of ['', 'invalid', '2026-11-01T00:00:00Z', '2027-01-01T00:00:00Z']) {
			const seconds = evaluate(wait.parameters.amount, {}, [{ expires_at: expiry }]) as number;
			expect(seconds).toBeGreaterThanOrEqual(1);
			expect(seconds).toBeLessThanOrEqual(86_401);
		}
		const classification = fields(outcome).find((field) => field.name === 'queue_check')!.value;
		const attention = fields(outcome).find((field) => field.name === 'needs_attention')!.value;
		for (const value of ['expired', 'cancelled']) {
			expect(evaluate(classification, { status: value })).toBe('never_dialed');
			expect(evaluate(attention, { status: value })).toBe(true);
		}
		expect(evaluate(classification, { status: 'failed' })).toBe('failed');
		for (const value of ['queued', 'created', 'initiating', 'in_progress', undefined]) {
			expect(evaluate(classification, { status: value })).toBe('unresolved_inspect_ringee');
			expect(evaluate(attention, { status: value })).toBe(true);
		}
		expect(evaluate(classification, { status: 'completed' })).toBe('ended_see_result_or_event');
		expect(evaluate(attention, { status: 'completed' })).toBe(false);
	});

	it('runs after the other branches of the call, so its Wait delays nothing beside it', () => {
		const starter = workflow.nodes.find((node) => node.parameters.operation === 'startCall')!;
		const order = runOrder(workflow, starter.name);
		const watcher = order.indexOf('Was the operation queued?');
		expect(watcher, 'the watcher follows Start Call').toBeGreaterThan(0);
		const inWatcher = reachable(workflow, 'Was the operation queued?', () => false);
		for (const name of order.slice(watcher + 1))
			expect(inWatcher.has(name), `${name} would wait behind the queue deadline`).toBe(true);
	});

	it('cannot be stopped by a failure beside it: what runs before it continues on error', () => {
		expect(unprotectedBeforeWatcher(workflow)).toEqual([]);
	});
});

describe('the run order the queue checks rely on', () => {
	const node = (name: string, x: number, y: number): WNode => ({
		id: name,
		name,
		type: 'n8n-nodes-base.noOp',
		typeVersion: 1,
		position: [x, y],
		parameters: {},
	});
	const output = (...names: string[]) =>
		names.map((name) => ({ node: name, type: 'main', index: 0 }));

	it('runs the topmost branch first and finishes it before the next one starts', () => {
		const workflow: Workflow = {
			name: 'order',
			nodes: [
				node('start', 0, 0),
				node('low', 100, 300),
				node('high', 100, 0),
				node('after', 300, 0),
			],
			connections: { start: { main: [output('low', 'high')] }, high: { main: [output('after')] } },
		};
		expect(runOrder(workflow, 'start')).toEqual(['start', 'high', 'after', 'low']);
	});

	it('goes leftmost first at the same height, and ranks an error output by position like any other', () => {
		const workflow: Workflow = {
			name: 'order',
			nodes: [
				node('start', 0, 0),
				node('right', 400, 100),
				node('left', 200, 100),
				node('above', 900, 0),
			],
			connections: { start: { main: [output('right'), output('left', 'above')] } },
		};
		expect(runOrder(workflow, 'start')).toEqual(['start', 'above', 'left', 'right']);
	});

	it('catches the failure the queue watcher is isolated from: a step beside it that stops the run', () => {
		for (const [id, step] of [
			['00-quick-start-first-ai-call', 'Get call result'],
			['02-automatic-lead-qualification', 'Mark row as called'],
			['06-automated-missed-call-callback', 'Log the callback'],
		] as const) {
			const { workflow } = workflows.find((w) => w.entry.id === id)!;
			expect(unprotectedBeforeWatcher(workflow), id).toEqual([]);
			const unprotected = structuredClone(workflow);
			delete unprotected.nodes.find((n) => n.name === step)!.onError;
			expect(unprotectedBeforeWatcher(unprotected), `${id} without its error output`).toEqual([
				step,
			]);
		}
	});
});
