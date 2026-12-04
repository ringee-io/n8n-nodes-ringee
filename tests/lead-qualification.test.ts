import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Ringee } from '../nodes/Ringee/Ringee.node';
import { RINGEE_EVENTS } from '../lib/types';
import { forgetCapabilities } from '../lib/api/capabilities';
import { MockRingee, MOCK_AGENT_ID, MOCK_API_KEY } from './helpers/mock-ringee';
import { makeContext } from './helpers/context';
const mock = new MockRingee(),
	node = new Ringee();
beforeAll(() => mock.start());
afterAll(() => mock.stop());
beforeEach(() => {
	mock.reset();
	forgetCapabilities();
});
const run = async (params: Record<string, unknown>) => {
	const { ctx } = makeContext({
		baseUrl: mock.baseUrl,
		params: { resource: 'aiAgent', ...params },
	});
	return node.execute.call(ctx);
};
describe('Lead Qualification', () => {
	it('creates a template-based agent without placing a call', async () => {
		const [rows] = await run({
			operation: 'createQualification',
			qualificationName: 'Qualification',
			qualificationTemplate: 'saas',
			qualificationConfig: '{}',
		});
		expect(rows[0].json.type).toBe('lead_qualification');
		expect(rows[0].json.qualificationVersion).toBe(1);
		expect(mock.agentCalls.size).toBe(0);
	});
	it('updates a qualification configuration through the public API', async () => {
		const [created] = await run({
			operation: 'createQualification',
			qualificationName: 'Qualification',
			qualificationTemplate: 'basic',
			qualificationConfig: '{}',
		});
		const agentId = String(created[0].json.id);
		const config = { schemaVersion: 1, questions: [] };
		const [rows] = await run({
			operation: 'updateQualification',
			confirmQualificationReplacement: true,
			agentId: { mode: 'id', value: agentId },
			qualificationConfig: JSON.stringify(config),
		});
		expect(rows[0].json.qualificationConfig).toEqual(config);
		expect(rows[0].json.qualificationVersion).toBe(2);
		const read = await fetch(`${mock.baseUrl}/api/v1/ai-voice-agents/${agentId}`, {
			headers: { 'X-Ringee-Api-Key': MOCK_API_KEY },
		});
		const persisted = (await read.json()) as {
			qualificationConfig: unknown;
			qualificationVersion: number;
		};
		expect(persisted.qualificationConfig).toEqual(config);
		expect(persisted.qualificationVersion).toBe(2);
		const [next] = await run({
			operation: 'updateQualification',
			confirmQualificationReplacement: true,
			agentId: { mode: 'id', value: agentId },
			qualificationConfig: JSON.stringify({ ...config, questions: [{ id: 'need' }] }),
		});
		expect(next[0].json.qualificationVersion).toBe(3);
		const [second] = await run({
			operation: 'createQualification',
			qualificationName: 'Second',
			qualificationTemplate: 'custom',
			qualificationConfig: '{}',
		});
		expect(second[0].json.id).not.toBe(agentId);
	});
	it('retrieves qualified contacts with score and classification filters', async () => {
		const [rows] = await run({
			operation: 'getQualifications',
			qualificationFilters: {
				agentId: MOCK_AGENT_ID,
				minScore: 80,
				maxScore: 100,
				status: 'completed',
				classification: 'hot',
			},
			returnAll: true,
		});
		expect(rows).toHaveLength(1);
		expect((rows[0].json.result as { score: number }).score).toBe(100);
	});
	it.each([
		{ status: 'incomplete' },
		{ agentId: '33333333-3333-4333-8333-333333333333' },
		{ maxScore: 50 },
		{ classification: 'cold' },
	])('applies qualification filters before pagination: %o', async (filters) => {
		const [rows] = await run({
			operation: 'getQualifications',
			qualificationFilters: filters,
			returnAll: true,
		});
		expect(rows).toHaveLength(0);
	});
	it('refuses unsupported deployments before any configuration write', async () => {
		mock.capabilities = { apiVersion: 1, capabilities: {} };
		await expect(
			run({
				operation: 'createQualification',
				qualificationName: 'Qualification',
				qualificationTemplate: 'bant',
				qualificationConfig: '{}',
			}),
		).rejects.toThrow(/too old/);
		expect(mock.agentCalls.size).toBe(0);
	});
	it('exposes all qualification triggers through the signature-verified event catalog', () => {
		for (const event of [
			'lead.qualification.completed',
			'lead.qualification.updated',
			'lead.qualified',
			'lead.disqualified',
		])
			expect(RINGEE_EVENTS.some((e) => e.value === event)).toBe(true);
	});

	it.each(['not-json', '[]', 'null', 'true'])(
		'rejects invalid configuration before a write without echoing its contents: %s',
		async (qualificationConfig) => {
			await expect(
				run({
					operation: 'createQualification',
					qualificationName: 'Example',
					qualificationConfig,
				}),
			).rejects.toThrow('must be a JSON object');
			expect(mock.requests.some((r) => r.method === 'POST')).toBe(false);
		},
	);

	it('requires explicit confirmation before replacing configuration', async () => {
		await expect(
			run({ operation: 'updateQualification', agentId: MOCK_AGENT_ID, qualificationConfig: '{}' }),
		).rejects.toThrow('Confirm replacement');
		expect(mock.requests.some((r) => r.method === 'PATCH')).toBe(false);
	});

	it('rejects configuration replacement even if an AI tool supplies a saved operation value', async () => {
		const { ctx } = makeContext({
			baseUrl: mock.baseUrl,
			nodeType: 'n8n-nodes-ringee.ringeeTool',
			params: {
				resource: 'aiAgent',
				operation: 'updateQualification',
				confirmQualificationReplacement: true,
				qualificationConfig: '{}',
				agentId: MOCK_AGENT_ID,
			},
		});
		await expect(node.execute.call(ctx)).rejects.toThrow('unavailable to AI tools');
		expect(mock.requests.some((r) => r.method === 'PATCH')).toBe(false);
	});

	it('does not retry a refused administrator-only configuration write', async () => {
		mock.failNext.push({ method: 'POST', pathStartsWith: '/api/v1/ai-voice-agents', status: 403 });
		await expect(
			run({
				operation: 'createQualification',
				qualificationName: 'Example',
				qualificationConfig: '{}',
			}),
		).rejects.toThrow();
		expect(mock.requests.filter((r) => r.method === 'POST')).toHaveLength(1);
		expect(mock.placedCalls).toBe(0);
	});

	it('preserves a backend not-found refusal for a resource outside the authorized workspace', async () => {
		await expect(
			run({
				operation: 'updateQualification',
				confirmQualificationReplacement: true,
				agentId: { mode: 'id', value: '99999999-9999-4999-8999-999999999999' },
				qualificationConfig: '{}',
			}),
		).rejects.toThrow();
		expect(mock.requests.filter((r) => r.method === 'PATCH')).toHaveLength(1);
		expect(mock.placedCalls).toBe(0);
	});

	it('keeps item pairing and continues after a refused input without placing any call', async () => {
		mock.failNext.push({ method: 'POST', pathStartsWith: '/api/v1/ai-voice-agents', status: 403 });
		const { ctx } = makeContext({
			baseUrl: mock.baseUrl,
			continueOnFail: true,
			items: [{ json: {} }, { json: {} }],
			params: {
				resource: 'aiAgent',
				operation: 'createQualification',
				qualificationName: (index: number) => 'Example ' + index,
				qualificationConfig: '{}',
			},
		});
		const [rows] = await node.execute.call(ctx);
		expect(rows).toHaveLength(2);
		expect(rows[0].json.error).toBeDefined();
		expect(rows[1].json.name).toBe('Example 1');
		expect(rows[1].pairedItem).toEqual({ item: 1 });
		expect(mock.placedCalls).toBe(0);
	});
});
