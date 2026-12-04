/** Focused, repeatable corrections to reviewed commercial exports. No service requests. */
import { createHash } from 'node:crypto';
import { normalizeRecords, phoneAtDialTime, shapeCallDetail, aggregateCalls } from './logic.mjs';

export function correctCommercialWorkflow(workflow, kind) {
	const nodes = workflow.nodes;
	const fail = nodes.find((node) => node.type === 'n8n-nodes-base.stopAndError').name;
	const get = (name) => nodes.find((node) => node.name === name);
	const edge = (name) => ({ node: name, type: 'main', index: 0 });
	const connect = (from, to, branch = 0) => {
		const outputs = ((workflow.connections[from] ??= {}).main ??= []);
		while (outputs.length <= branch) outputs.push([]);
		outputs[branch] = [edge(to)];
	};
	const add = (name, type, parameters, origin, extra = {}) => {
		if (get(name)) return get(name);
		const hash = createHash('sha256')
			.update(workflow.name + ':' + name)
			.digest('hex');
		const node = {
			id: `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`,
			name,
			type,
			typeVersion: 2,
			position: [origin.position[0], origin.position[1] + 220],
			parameters,
			...extra,
		};
		nodes.push(node);
		return node;
	};
	for (const name of ['Normalize and check eligibility', 'Recheck hours before dialing']) {
		const node = get(name);
		if (node) {
			const tail = node.parameters.jsCode.slice(
				node.parameters.jsCode.lastIndexOf('\nreturn normalizeRecords'),
			);
			node.parameters.jsCode = normalizeRecords.toString() + tail;
		}
	}
	for (const node of nodes.filter((n) => n.parameters.operation === 'startCall'))
		node.parameters.phoneNumber = `={{ (${phoneAtDialTime.toString()})($('Recheck hours before dialing').item.json, $('Configuration').first().json, $now) }}`;
	for (const node of nodes.filter(
		(n) => n.type === 'n8n-nodes-base.googleSheets' && n.parameters.operation !== 'read',
	))
		node.parameters.options = { ...node.parameters.options, cellFormat: 'RAW', useAppend: true };
	const hold = get('Held for manual review');
	if (get('Still eligible now?')) {
		add('Hold this record and continue', 'n8n-nodes-base.noOp', {}, hold, { typeVersion: 1 });
		connect('Still eligible now?', 'Hold this record and continue', 1);
		connect('Hold this record and continue', 'Process one record');
	}
	if (get('Withdraw queued call')) {
		const cancel = get('Withdraw queued call');
		add(
			'Reconcile failed withdrawal',
			'n8n-nodes-ringee.ringee',
			{
				resource: 'aiAgent',
				operation: 'getCallStatus',
				callId: "={{ $('Remember accepted call').item.json.call_id }}",
			},
			cancel,
			{ typeVersion: 1, onError: 'continueErrorOutput' },
		);
		add(
			'Require resolved withdrawal',
			'n8n-nodes-base.code',
			{
				mode: 'runOnceForAllItems',
				jsCode:
					"const row=$input.first().json; if (!row.status || row.status==='queued') throw new Error('Withdrawal is unconfirmed and the original call can still dispatch. Reconcile its call ID immediately; never start another call.'); return $input.all();",
			},
			cancel,
		);
		connect(cancel.name, 'Reconcile failed withdrawal', 1);
		connect('Reconcile failed withdrawal', 'Require resolved withdrawal');
		connect('Reconcile failed withdrawal', fail, 1);
		connect('Require resolved withdrawal', 'Wait for call completion');
	}
	if (get('Create or update Ringee contact')) {
		const contact = get('Create or update Ringee contact');
		add(
			'Read Ringee queue policy',
			'n8n-nodes-base.httpRequest',
			{
				method: 'GET',
				url: 'https://api.ringee.io/api/v1/capabilities',
				authentication: 'predefinedCredentialType',
				nodeCredentialType: 'ringeeApi',
				options: { redirect: { redirect: { followRedirects: false } }, timeout: 10000 },
			},
			contact,
			{ typeVersion: 4.5, onError: 'continueErrorOutput' },
		);
		add(
			'Require immediate dispatch support',
			'n8n-nodes-base.code',
			{
				mode: 'runOnceForAllItems',
				jsCode:
					"const c=$input.first().json; if(c.apiVersion!==1 || c.capabilities?.idempotentCalls!==true || c.capabilities?.queuedCalls!==false) throw new Error('This calling template requires a queue-disabled Ringee Cloud deployment. The published node cannot enforce a recipient-window dispatch deadline. No call was submitted.'); return [{json:$('Recheck hours before dialing').item.json}];",
			},
			contact,
		);
		connect('Still eligible now?', 'Read Ringee queue policy');
		connect('Read Ringee queue policy', 'Require immediate dispatch support');
		connect('Read Ringee queue policy', fail, 1);
		connect('Require immediate dispatch support', contact.name);
	}
	if (['qualification', 'booking', 'sheet', 'invoice'].includes(kind)) {
		let source = get('Read approved source rows');
		if (!source) {
			const trigger = get('New approved sheet row');
			trigger.type = 'n8n-nodes-base.scheduleTrigger';
			trigger.typeVersion = 1.3;
			trigger.parameters = { rule: { interval: [{ field: 'minutes', minutesInterval: 1 }] } };
			source = add(
				'Read approved source rows',
				'n8n-nodes-base.googleSheets',
				{
					resource: 'sheet',
					operation: 'read',
					documentId: { __rl: true, value: '', mode: 'list' },
					sheetName: { __rl: true, value: '', mode: 'list' },
					options: {},
				},
				get('Configuration'),
				{ typeVersion: 4.7, alwaysOutputData: true, onError: 'continueErrorOutput' },
			);
			connect('Configuration', source.name);
			connect(source.name, 'Normalize and check eligibility');
			connect(source.name, fail, 1);
		}
		connect(source.name, fail, 1);
		const parameters = structuredClone(source.parameters);
		parameters.filtersUI = {
			values: [
				{
					lookupColumn: 'recordId',
					lookupValue: "={{ $('Process one record').item.json.recordId }}",
				},
			],
		};
		add(
			'Refresh approved source row',
			'n8n-nodes-base.googleSheets',
			parameters,
			get('Process one record'),
			{ typeVersion: 4.7, alwaysOutputData: true, onError: 'continueErrorOutput' },
		);
		add(
			'Require one current source row',
			'n8n-nodes-base.code',
			{
				mode: 'runOnceForAllItems',
				jsCode:
					"const rows=$input.all(); const id=$('Process one record').item.json.recordId; if(rows.length!==1 || String(rows[0].json.recordId)!==String(id)) return [{json:{recordId:id,eligible:false,holdReasons:'source_row_missing_or_ambiguous'}}]; return rows;",
			},
			get('Process one record'),
		);
		connect('Process one record', 'Refresh approved source row', 1);
		connect('Refresh approved source row', 'Require one current source row');
		connect('Refresh approved source row', fail, 1);
		connect('Require one current source row', 'Recheck hours before dialing');
		if (kind === 'invoice')
			get('Run on schedule').parameters = {
				rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] },
			};
	}
	if (kind === 'agent') {
		const removed = 'Read a known call result';
		const removedIndex = nodes.findIndex((node) => node.name === removed);
		if (removedIndex >= 0) nodes.splice(removedIndex, 1);
		delete workflow.connections[removed];
		connect('Approved internal phone assistant', 'Find calls for the approved voice agent', 1);
		const intake = get('Authorized intake');
		intake.parameters.responseMode = 'responseNode';
		add(
			'Return accepted call reference',
			'n8n-nodes-base.respondToWebhook',
			{
				respondWith: 'json',
				responseBody:
					'={{ {authorizationId:$json.authorizationId, call_id:$json.call_id, status:$json.status} }}',
				options: { responseCode: 202 },
			},
			get('Remember accepted call'),
			{ typeVersion: 1.5 },
		);
		connect('Remember accepted call', 'Return accepted call reference');
		connect('Return accepted call reference', 'Was the call queued?');
		for (const node of workflow.nodes) {
			if (node.parameters.options?.systemMessage)
				node.parameters.options.systemMessage = node.parameters.options.systemMessage.replace(
					'and retrieve a known call result',
					'without reading arbitrary calls',
				);
		}
	}
	if (get('Upsert follow-up task')) {
		const task = get('Upsert follow-up task');
		const original = structuredClone(task.parameters);
		const readParameters = {
			resource: 'sheet',
			operation: 'read',
			documentId: structuredClone(original.documentId),
			sheetName: structuredClone(original.sheetName),
			options: {},
			filtersUI: {
				values: [
					{ lookupColumn: 'taskId', lookupValue: "={{ $('Business result').item.json.call_id }}" },
				],
			},
		};
		add('Read existing follow-up task', 'n8n-nodes-base.googleSheets', readParameters, task, {
			typeVersion: 4.7,
			alwaysOutputData: true,
			onError: 'continueErrorOutput',
		});
		const needs = get('Needs a follow-up task?');
		connect(needs.name, 'Read existing follow-up task');
		add(
			'Keep existing task or create',
			'n8n-nodes-base.code',
			{
				mode: 'runOnceForAllItems',
				jsCode:
					"const rows=$input.all().filter(item=>item.json.taskId); if(rows.length>1) throw new Error('The follow-up task key is ambiguous. Reconcile the task sheet.'); return [{json:{existingTask:rows.length===1}}];",
			},
			task,
		);
		connect('Read existing follow-up task', 'Keep existing task or create');
		connect('Read existing follow-up task', fail, 1);
		const condition = structuredClone(get('Has a CRM email?').parameters);
		condition.conditions.conditions[0].leftValue = '={{ $json.existingTask === true }}';
		add('Follow-up task already exists?', 'n8n-nodes-base.if', condition, task, {
			typeVersion: 2.3,
		});
		connect('Keep existing task or create', 'Follow-up task already exists?');
		task.parameters.operation = 'update';
		delete task.parameters.columns.value.status;
		delete task.parameters.columns.value.dueAt;
		delete task.parameters.options.useAppend;
		original.operation = 'append';
		original.options = { ...original.options, cellFormat: 'RAW', useAppend: true };
		original.columns.matchingColumns = [];
		add('Create new follow-up task', 'n8n-nodes-base.googleSheets', original, task, {
			typeVersion: 4.7,
			onError: 'continueErrorOutput',
		});
		connect('Follow-up task already exists?', task.name);
		connect('Follow-up task already exists?', 'Create new follow-up task', 1);
		connect('Create new follow-up task', 'Follow-up routing handled');
		connect('Create new follow-up task', fail, 1);
	}
	if (
		kind === 'followup' &&
		get('Update HubSpot call properties').type !== 'n8n-nodes-base.httpRequest'
	) {
		const crm = get('Update HubSpot call properties');
		const properties = Object.fromEntries(
			crm.parameters.additionalFields.customPropertiesUi.customPropertiesValues.map((field) => [
				field.property,
				field.value,
			]),
		);
		crm.type = 'n8n-nodes-base.httpRequest';
		crm.typeVersion = 4.5;
		crm.parameters = {
			method: 'PATCH',
			url: "={{ 'https://api.hubapi.com/crm/v3/objects/contacts/' + encodeURIComponent(String($('Business result').item.json.hubspotContactId)) }}",
			authentication: 'predefinedCredentialType',
			nodeCredentialType: 'hubspotOAuth2Api',
			sendBody: true,
			specifyBody: 'json',
			jsonBody:
				'={{ ' + JSON.stringify({ properties }).replace(/"=\{\{ (.*?) \}\}"/g, '$1') + ' }}',
			options: { redirect: { redirect: { followRedirects: false } }, timeout: 10000 },
		};
		get('Has a CRM email?').parameters.conditions.conditions[0].leftValue =
			"={{ Boolean($('Business result').item.json.hubspotContactId) }}";
	}
	if (['summary', 'receptionist'].includes(kind)) {
		get('Analysis available?').parameters.conditions.conditions[0].leftValue =
			'={{ Boolean($json.voiceAgentCall?.outcome && $json.voiceAgentCall?.summary) }}';
		const shaped = get('Conversation record');
		const tail = shaped.parameters.jsCode.slice(
			shaped.parameters.jsCode.lastIndexOf('\nreturn $input'),
		);
		shaped.parameters.jsCode = shapeCallDetail.toString() + tail;
		const result = get('Business result');
		result.parameters.jsCode =
			"return $input.all().map((item,index)=>({json:{...item.json,call_id:item.json.callId,recordId:item.json.callId,sourceRecordId:item.json.callId,status:item.json.status,route:item.json.ready?'conversation_ready':'analysis_pending',needsAttention:item.json.needsFollowUp},pairedItem:{item:index}}));";
		const values = get('Save actual call result').parameters.columns.value;
		delete values.callKey;
		values.sourceRecordId = "={{ $('Business result').item.json.call_id }}";
		values.recordId =
			"={{ $('Business result').item.json.call_id + ':' + ($('Business result').item.json.ready ? 'ready' : 'pending') }}";
		const notify = get('Notify each conversation state once');
		notify.type = 'n8n-nodes-base.code';
		notify.typeVersion = 2;
		notify.parameters = {
			mode: 'runOnceForAllItems',
			jsCode:
				"const row=$('Business result').item.json; const key=row.call_id+':'+(row.ready?'ready':'pending'); const sent=$getWorkflowStaticData('node'); return sent[key] ? [] : $input.all();",
		};
		add(
			'Remember accepted Slack notification',
			'n8n-nodes-base.code',
			{
				mode: 'runOnceForAllItems',
				jsCode:
					"const row=$('Business result').item.json; const key=row.call_id+':'+(row.ready?'ready':'pending'); const sent=$getWorkflowStaticData('global'); const cache=sent.ringeeConfirmedNotifications ??= {}; cache[key]=true; const keys=Object.keys(cache); for(const k of keys.slice(0,Math.max(0,keys.length-10000))) delete cache[k]; return $input.all();",
			},
			get('Notify the receiving team'),
		);
		notify.parameters.jsCode =
			"const row=$('Business result').item.json; const key=row.call_id+':'+(row.ready?'ready':'pending'); const cache=$getWorkflowStaticData('global').ringeeConfirmedNotifications ?? {}; return cache[key] ? [] : $input.all();";
		connect('Notify the receiving team', 'Remember accepted Slack notification');
		if (kind === 'receptionist') {
			get('Completed conversation').parameters.options.onlyAiAgentCalls = false;
			get('Conversation belongs to this use case?').parameters.conditions.conditions[0].leftValue =
				"={{ $json.direction === 'inbound' && $json.isAi === true }}";
		}
	}
	if (kind === 'report') {
		get('Run on schedule').parameters.rule.interval[0].expression = '0 9 * * *';
		const node = get('Aggregate recorded call metrics');
		node.parameters.jsCode =
			aggregateCalls.toString() +
			node.parameters.jsCode.slice(node.parameters.jsCode.lastIndexOf('\nreturn'));
	}
	for (const node of workflow.nodes.filter((node) => node.type === 'n8n-nodes-base.stickyNote')) {
		node.parameters.content = node.parameters.content.replace(
			'CRM properties are overwritten by call ID; tasks use an upsert key.',
			'Review CRM snapshot ordering and task ownership before activation.',
		);
		node.parameters.content = node.parameters.content.replace(
			/CRM note/gi,
			'CRM contact properties',
		);
		if (['summary', 'receptionist'].includes(kind))
			node.parameters.content = node.parameters.content.replace(
				/call key|idempotency key/gi,
				'existing call ID',
			);
		if (
			['receptionist', 'booking'].includes(kind) &&
			node.parameters.content.includes('Update the destination')
		)
			node.parameters.content =
				'## Update the destination\nSelect the private result sheet and team channel. Results retain the existing call ID. This branch does not create CRM tasks.';
		if (
			['qualification', 'booking', 'sheet', 'invoice'].includes(kind) &&
			node.parameters.content.includes('Update the destination')
		)
			node.parameters.content =
				'## Persist attempts in the source queue\nSelect the same source document and tab in the initial read, refresh read and result write. The result updates attemptCount and status so later polls can process remaining records.';
	}
	const addedNames = [
		'Hold this record and continue',
		'Reconcile failed withdrawal',
		'Require resolved withdrawal',
		'Read Ringee queue policy',
		'Require immediate dispatch support',
		'Refresh approved source row',
		'Require one current source row',
		'Return accepted call reference',
		'Read existing follow-up task',
		'Keep existing task or create',
		'Follow-up task already exists?',
		'Create new follow-up task',
		'Remember accepted Slack notification',
	];
	for (const [index, name] of addedNames.filter((name) => get(name)).entries())
		get(name).position = [520 + (index % 5) * 400, 2200 + Math.floor(index / 5) * 280];
	return workflow;
}
