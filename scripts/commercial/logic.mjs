/** Pure business rules embedded in native n8n Code nodes. No network or credentials. */
export function normalizeRecords(items, config, now, kind, sourceEvent = null) {
	const yes = (v) => v === true || String(v).trim().toLowerCase() === 'true';
	const no = (v) => v === false || String(v).trim().toLowerCase() === 'false';
	const cleanPhone = (v) => {
		const text = String(v ?? '').trim();
		if (!/^(?:\+|00)[\d\s().-]+$/.test(text)) return '';
		return text.replace(/^00/, '+').replace(/[\s().-]/g, '');
	};
	const safeId = (v) => /^[A-Za-z0-9_.:@/+~=-]{1,120}$/.test(String(v ?? ''));
	const namespace = String(config.clientNamespace ?? '');
	const limit = Math.max(1, Math.min(5, Math.floor(Number(config.maxCallsPerRun) || 1)));
	const seen = new Set();
	let accepted = 0;
	return items.map((item, index) => {
		let row = { ...(item.json.body ?? item.json) };
		let extra = {};
		if (kind === 'appointment' && row.eventId) {
			extra = {
				eventId: row.eventId,
				appointmentStart: row.appointmentStart,
				title: row.title,
				inReminderWindow: Date.parse(row.appointmentStart ?? '') > now.toMillis(),
			};
		} else if (kind === 'appointment') {
			const description = String(row.description ?? '');
			const line = (key) =>
				description.match(new RegExp('^' + key + ':[ \\t]*([^\\r\\n]*)', 'im'))?.[1]?.trim() ?? '';
			const startMillis = Date.parse(row.start?.dateTime ?? '');
			const anchor = Date.parse(config.runStartedAt ?? '') || now.toMillis();
			const minutes = (startMillis - anchor) / 60000;
			extra = {
				eventId: row.id,
				appointmentStart: row.start?.dateTime ?? '',
				title: row.summary ?? 'Appointment',
				inReminderWindow:
					Number.isFinite(startMillis) &&
					minutes >= Number(config.reminderMinutes) &&
					minutes < Number(config.reminderMinutes) + 15 &&
					row.status !== 'cancelled',
			};
			row = {
				recordId: row.id,
				phone: line('Phone'),
				name: line('Name'),
				timezone: line('Timezone'),
				consent: line('Consent'),
				consentRecordedAt: line('ConsentRecordedAt'),
				authorized: line('Authorized'),
				suppressionChecked: line('SuppressionChecked'),
				doNotCall: line('DoNotCall'),
				attemptCount: line('AttemptCount'),
				email: line('Email'),
			};
		}
		if (kind === 'callback') {
			const event = sourceEvent ?? {};
			const data = event.data ?? {};
			const timestamp = Date.parse(event.occurredAt ?? '');
			const age = now.toMillis() - timestamp;
			const isInboundMiss =
				event.event === 'call.missed' &&
				(data.direction === 'inbound' || data.call?.direction === 'inbound') &&
				!data.agent &&
				!data.call?.voiceAgentCall &&
				!String(data.externalId ?? '').startsWith('ringee-callback:') &&
				age >= 0 &&
				age <= 30 * 60000;
			extra = { eventId: event.eventId, missedCallId: data.callId, isInboundMiss };
			row = { ...row, recordId: data.callId, phone: data.fromNumber, name: row.name ?? 'Caller' };
		}
		const phone = cleanPhone(row.phone);
		const local = now.setZone(String(row.timezone ?? ''));
		const reasons = [];
		if (!yes(config.callsEnabled)) reasons.push('calls_disabled');
		if (!/^[A-Za-z0-9_.-]{1,120}$/.test(namespace) || namespace.includes('CHANGE_ME'))
			reasons.push('configure_client_namespace');
		if (!safeId(row.recordId)) reasons.push('missing_or_invalid_record_id');
		if (!/^\+[1-9]\d{7,14}$/.test(phone)) reasons.push('invalid_e164_phone');
		if (!yes(row.authorized) || !yes(row.consent)) reasons.push('authorization_or_consent_missing');
		const consentAt = Date.parse(row.consentRecordedAt ?? '');
		if (!Number.isFinite(consentAt) || consentAt > now.toMillis())
			reasons.push('invalid_consent_timestamp');
		if (!yes(row.suppressionChecked) || !no(row.doNotCall))
			reasons.push('suppression_check_required');
		if (
			!(
				row.attemptCount === 0 ||
				(typeof row.attemptCount === 'string' && row.attemptCount.trim() === '0')
			)
		)
			reasons.push('already_attempted_or_attempt_count_missing');
		const startHour = Number(config.startHour);
		const endHour = Number(config.endHour);
		const days = String(config.callingDays ?? '')
			.split(',')
			.map(Number);
		if (!local.isValid || !String(row.timezone ?? '').includes('/'))
			reasons.push('recipient_iana_timezone_required');
		else if (
			!Number.isInteger(startHour) ||
			!Number.isInteger(endHour) ||
			startHour < 0 ||
			endHour > 24 ||
			startHour >= endHour ||
			!days.includes(local.weekday) ||
			local.hour < startHour ||
			local.hour >= endHour
		)
			reasons.push('outside_calling_hours');
		if (kind === 'appointment' && !extra.inReminderWindow) reasons.push('not_in_reminder_window');
		if (kind === 'callback' && !extra.isInboundMiss)
			reasons.push('not_a_recent_human_inbound_missed_call');
		if (kind === 'followup') {
			const due = Date.parse(row.followUpAt ?? '');
			if (!Number.isFinite(due) || due > now.toMillis() || now.toMillis() - due > 86400000)
				reasons.push('followup_not_due');
			if (String(row.stage ?? '') !== String(config.eligibleStage ?? 'follow_up'))
				reasons.push('ineligible_crm_stage');
		}
		if (kind === 'invoice') {
			const due = Date.parse(row.dueAt ?? '');
			const daysToDue = (due - now.toMillis()) / 86400000;
			if (
				row.invoiceStatus !== 'open' ||
				!(Number(row.amountDue) > 0) ||
				!Number.isFinite(due) ||
				daysToDue > 3 ||
				daysToDue < -30 ||
				yes(row.disputed) ||
				!no(row.disputed)
			)
				reasons.push('invoice_not_eligible');
		}
		if (kind === 'agent' && (!yes(row.approved) || !safeId(row.authorizationId)))
			reasons.push('human_approval_required');
		if (['qualification', 'speed', 'booking', 'sheet'].includes(kind) && row.status !== 'ready')
			reasons.push('record_not_ready');
		// A retry must retain the missed event's recipient-local day across midnight.
		const eventMillis = Date.parse(sourceEvent?.occurredAt ?? '');
		const day =
			kind === 'callback' && local.isValid && Number.isFinite(eventMillis)
				? local.minus({ milliseconds: now.toMillis() - eventMillis }).toISODate()
				: local.isValid
					? local.toISODate()
					: now.toISODate();
		const identity =
			kind === 'callback'
				? phone + ':' + day
				: kind === 'agent'
					? row.authorizationId
					: row.recordId;
		const callKey = 'ringee-' + kind + ':' + namespace + ':' + String(identity ?? '');
		if (callKey.length > 255) reasons.push('call_key_too_long');
		if (seen.has(phone)) reasons.push('duplicate_phone_in_input');
		if (!reasons.length && accepted >= limit) reasons.push('run_call_limit_reached');
		if (!reasons.length) {
			accepted++;
			seen.add(phone);
		}
		return {
			json: {
				...row,
				...extra,
				...(kind === 'callback' ? { missedEventOccurredAt: sourceEvent?.occurredAt ?? '' } : {}),
				phone,
				callKey,
				eligible: reasons.length === 0,
				decision: reasons.length ? 'held' : 'eligible',
				holdReasons: reasons.join(', '),
				template: kind,
			},
			pairedItem: { item: index },
		};
	});
}

export function classifyResult(result, context, kind) {
	const final = [
		'completed',
		'no_answer',
		'busy',
		'voicemail',
		'failed',
		'cancelled',
		'expired',
	].includes(result.status);
	const analysisReady = final && Boolean(result.outcome || result.summary);
	let route = 'needs_review';
	if (!final) route = 'pending_manual_review';
	else if (['cancelled', 'expired'].includes(result.status)) route = 'never_dialed';
	else if (['no_answer', 'busy', 'voicemail', 'failed'].includes(result.status))
		route = 'unreached';
	else if (!analysisReady) route = 'analysis_pending';
	else if (kind === 'appointment')
		route =
			result.outcome === 'confirmed'
				? 'confirmed'
				: result.outcome === 'cannot_attend'
					? 'cancelled_by_customer'
					: 'follow_up';
	else if (['meeting_booked', 'appointment_booked'].includes(result.outcome)) route = 'sales_ready';
	else if (['callback_requested', 'callback_scheduled'].includes(result.outcome))
		route = 'follow_up';
	else if (['not_interested', 'wrong_number'].includes(result.outcome)) route = 'closed';
	if (kind === 'invoice' && final && analysisReady) route = 'staff_review';
	return {
		...context,
		call_id: result.call_id || context.call_id || '',
		status: result.status || 'unresolved',
		outcome: result.outcome ?? '',
		summary: result.summary ?? '',
		sentiment: result.sentiment ?? '',
		extracted_data: result.extracted_data ?? {},
		appointment: result.appointment ?? null,
		analysisReady,
		route,
		needsAttention: !['confirmed', 'sales_ready', 'closed'].includes(route),
		notification:
			'Ringee ' +
			kind +
			': ' +
			route +
			'. Record ' +
			String(context.recordId ?? '') +
			'. Call ' +
			String(result.call_id || context.call_id || '') +
			'. Review the conversation in Ringee.',
	};
}

/** Evaluated again by Start Call, including when an AI Agent waits before invoking its tool. */
export function phoneAtDialTime(row, config, now) {
	const local = now.setZone(String(row.timezone ?? ''));
	const enabled = config.callsEnabled === true || config.callsEnabled === 'true';
	const days = String(config.callingDays ?? '')
		.split(',')
		.map(Number);
	if (
		!enabled ||
		row.eligible !== true ||
		!local.isValid ||
		!days.includes(local.weekday) ||
		local.hour < Number(config.startHour) ||
		local.hour >= Number(config.endHour)
	) {
		throw new Error(
			'The approved calling window is no longer open. Hold this record for manual review.',
		);
	}
	if (!/^\+[1-9]\d{7,14}$/.test(String(row.phone ?? '')))
		throw new Error('A valid international phone number is required.');
	if (row.appointmentStart && Date.parse(row.appointmentStart) <= now.toMillis())
		throw new Error('The appointment has already started.');
	if (row.template === 'callback') {
		const age = now.toMillis() - Date.parse(row.missedEventOccurredAt ?? '');
		if (!Number.isFinite(age) || age < 0 || age > 30 * 60000)
			throw new Error('The missed call is no longer recent. Hold for manual review.');
	}
	return row.phone;
}

export function shapeCallDetail(call, event, mode) {
	const ai = call.voiceAgentCall ?? {};
	const ready = Boolean(ai.outcome && ai.summary);
	const contact = call.contact ?? {};
	return {
		callId: call.callId ?? event.data?.callId ?? '',
		eventId: event.eventId ?? '',
		email: contact.email ?? '',
		name: contact.fullName ?? '',
		phone: contact.phoneNumber ?? '',
		direction: call.direction ?? '',
		isAi: Boolean(ai.id || call.source === 'ai_voice_agent'),
		status: call.status ?? ai.status ?? 'unresolved',
		ready,
		outcome: ai.outcome ?? call.outcome ?? '',
		summary: ai.summary ?? '',
		sentiment: ai.sentiment ?? '',
		transcript: call.transcription?.text ?? '',
		transcriptReady: Boolean(call.transcription?.text),
		extractedData: ai.extractedData ?? {},
		needsFollowUp: !ready || ['callback_requested', 'callback_scheduled'].includes(ai.outcome),
		notification:
			'Ringee ' +
			mode +
			': ' +
			(ready ? 'conversation ready' : 'analysis pending; review in Ringee') +
			'. Call ' +
			String(call.callId ?? '') +
			'. Outcome: ' +
			String(ai.outcome ?? call.outcome ?? 'not available') +
			'.',
	};
}

export function aggregateCalls(items, config, now) {
	const seen = new Set();
	const rows = items
		.map((item) => item.json)
		.filter((row) => row.id && !seen.has(row.id) && seen.add(row.id));
	const outcomes = {};
	let answered = 0;
	let durationSeconds = 0;
	for (const row of rows) {
		if (
			row.answeredAt &&
			!['voicemail', 'no_answer', 'busy'].includes(String(row.status)) &&
			!['voicemail', 'no_answer', 'busy'].includes(String(row.outcome))
		)
			answered++;
		if (Number.isFinite(Number(row.durationSeconds)))
			durationSeconds += Math.max(0, Number(row.durationSeconds));
		const outcome = String(row.outcome || 'not_recorded');
		outcomes[outcome] = (outcomes[outcome] ?? 0) + 1;
	}
	return {
		generatedAt: now.toISO(),
		reportDays: Number(config.reportDays),
		totalCalls: rows.length,
		answeredCalls: answered,
		recordedDurationSeconds: durationSeconds,
		outcomes,
		notification:
			'Ringee call report (' +
			Number(config.reportDays) +
			' days): ' +
			rows.length +
			' calls; ' +
			answered +
			' with answeredAt; ' +
			durationSeconds +
			' recorded seconds. Outcomes: ' +
			JSON.stringify(outcomes) +
			'. Calls are grouped by createdAt, not completion time. Costs and agent qualification scores are not available in this report.',
	};
}
