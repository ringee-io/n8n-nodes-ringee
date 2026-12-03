#!/usr/bin/env node
/** Exact vector node graphs from public exports; sticky notes are omitted for readability. */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
let stale = false;
const templates = JSON.parse(readFileSync(join(root, 'workflows/catalog.json'))).templates.filter(
	(t) => t.commercial,
);
const xml = (s) =>
	String(s)
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
function lines(text) {
	const out = [''];
	for (const word of text.split(' ')) {
		if ((out.at(-1) + ' ' + word).trim().length > 25) out.push(word);
		else out[out.length - 1] = (out.at(-1) + ' ' + word).trim();
	}
	return out;
}
for (const t of templates) {
	const w = JSON.parse(readFileSync(join(root, 'workflows', t.file)));
	const nodes = w.nodes.filter((n) => !n.type.endsWith('.stickyNote'));
	const positions = new Set();
	for (const n of nodes) {
		const p = n.position.join(',');
		if (positions.has(p)) throw new Error('Overlapping node position in ' + t.id + ': ' + n.name);
		positions.add(p);
	}
	const minY = Math.min(...nodes.map((n) => n.position[1]));
	const at = (n) => ({ x: n.position[0] + 40, y: n.position[1] - minY + 160 });
	const width = Math.max(...nodes.map((n) => at(n).x)) + 260,
		height = Math.max(...nodes.map((n) => at(n).y)) + 160;
	const byName = new Map(nodes.map((n) => [n.name, n]));
	const edges = [];
	for (const [from, channels] of Object.entries(w.connections))
		for (const [channel, outputs] of Object.entries(channels))
			outputs.forEach((list, index) => {
				for (const c of list) {
					const a = byName.get(from),
						b = byName.get(c.node);
					if (!a || !b) continue;
					const p = at(a),
						q = at(b);
					const x1 = p.x + 200,
						y1 = p.y + 44,
						x2 = q.x,
						y2 = q.y + 44;
					const delta = Math.max(70, Math.abs(x2 - x1) / 3);
					edges.push(
						`<path d="M${x1},${y1} C${x1 + delta},${y1} ${x2 - delta},${y2} ${x2},${y2}" fill="none" stroke="${channel === 'main' ? (index ? '#b45309' : '#64748b') : '#7c3aed'}" stroke-width="2" ${channel !== 'main' ? 'stroke-dasharray="7 5"' : ''} marker-end="url(#arrow)"/>`,
					);
				}
			});
	const boxes = nodes.map((n) => {
		const p = at(n),
			ringee = n.type.startsWith('n8n-nodes-ringee.'),
			ai = n.type.startsWith('@n8n/');
		const name = lines(n.name);
		return `<g><rect x="${p.x}" y="${p.y}" width="200" height="88" rx="14" fill="${ringee ? '#ecfdf5' : ai ? '#f5f3ff' : '#ffffff'}" stroke="${ringee ? '#047857' : ai ? '#7c3aed' : '#cbd5e1'}" stroke-width="2"/><text x="${p.x + 12}" y="${p.y + 24}" font-family="Arial,sans-serif" font-size="14" fill="#0f172a">${name.map((line, i) => `<tspan x="${p.x + 12}" dy="${i ? 17 : 0}">${xml(line)}</tspan>`).join('')}</text><text x="${p.x + 12}" y="${p.y + 76}" font-family="Arial,sans-serif" font-size="10" fill="#64748b">${xml(n.parameters.operation || n.type.split('.').at(-1))}</text></g>`;
	});
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xml(t.title)} node graph"><title>${xml(t.title)}</title><desc>Exact nodes and connections from workflow.json. Sticky notes omitted. Open at full size to inspect the graph.</desc><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill="#64748b"/></marker></defs><rect width="100%" height="100%" fill="#f8fafc"/><text x="40" y="45" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="#064e3b">${xml(t.title)}</text><text x="40" y="80" font-family="Arial,sans-serif" font-size="15" fill="#475569">Generated from workflow.json · Ringee 0.1.2 · ${nodes.length} nodes · setup sticky notes are in the importable workflow</text>${edges.join('')}${boxes.join('')}</svg>\n`;
	const file = join(root, 'workflows', dirname(t.file), 'workflow.svg');
	if (check) {
		if (readFileSync(file, 'utf8') !== svg) {
			console.error('Stale graph: ' + t.id);
			stale = true;
		}
	} else writeFileSync(file, svg);
}
if (stale) process.exitCode = 1;
else console.log((check ? 'Checked' : 'Generated') + ' 12 exact workflow graph images.');
