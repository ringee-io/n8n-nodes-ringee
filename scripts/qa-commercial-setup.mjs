// Initialize only the disposable localhost fixture described in docs/distribution/qa-report.md.
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
const dir = process.env.RINGEE_QA_DIRECTORY ?? join(tmpdir(), 'ringee-n8n-commercial-qa');
if (process.env.RINGEE_QA_DISPOSABLE !== '1')
	throw new Error('Set RINGEE_QA_DISPOSABLE=1 for an empty, disposable localhost n8n instance.');
const url = 'http://127.0.0.1:5692';
mkdirSync(dir, { recursive: true });
const file = dir + '/local-owner-password';
if (!existsSync(file))
	writeFileSync(file, 'Qa' + randomBytes(24).toString('base64url') + '7!', { mode: 0o600 });
const password = readFileSync(file, 'utf8');
const pending = (await (await fetch(url + '/rest/settings')).json()).data.userManagement
	.showSetupOnFirstLoad;
if (pending) {
	const r = await fetch(url + '/rest/owner/setup', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({
			email: 'template-qa@example.com',
			firstName: 'Ringee',
			lastName: 'Template QA',
			password,
		}),
	});
	if (!r.ok) throw new Error('Owner setup failed ' + r.status);
}
const login = await fetch(url + '/rest/login', {
	method: 'POST',
	headers: { 'content-type': 'application/json' },
	body: JSON.stringify({ emailOrLdapLoginId: 'template-qa@example.com', password }),
});
if (!login.ok) throw new Error('Login failed ' + login.status);
const cookie = login.headers
	.getSetCookie()
	.map((x) => x.split(';')[0])
	.join('; ');
const packs = await (await fetch(url + '/rest/community-packages', { headers: { cookie } })).json();
if (!packs.data?.some((p) => p.packageName === 'n8n-nodes-ringee')) {
	const r = await fetch(url + '/rest/community-packages', {
		method: 'POST',
		headers: { cookie, 'content-type': 'application/json' },
		body: JSON.stringify({ name: 'n8n-nodes-ringee', version: '0.1.2' }),
	});
	const body = await r.json();
	if (!r.ok) throw new Error('Package install failed ' + r.status + ' ' + JSON.stringify(body));
}
const types = await fetch(url + '/types/nodes.json', { headers: { cookie } });
if (!types.ok) throw new Error('Types read failed');
writeFileSync(dir + '/nodes.json', await types.text());
console.log(
	'Local owner ready; published Ringee 0.1.2 installed; node catalog saved. No calls made.',
);
