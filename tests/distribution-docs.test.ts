/* eslint-disable @n8n/community-nodes/no-restricted-imports, @n8n/community-nodes/no-restricted-globals -- regression test runs the local documentation generator in a disposable directory, never a service or call */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

it('preserves published channels, the catalog incident and the held submission when distribution docs are regenerated', () => {
	const root = join(__dirname, '..');
	const fixture = mkdtempSync(join(tmpdir(), 'ringee-distribution-docs-'));
	try {
		for (const relative of [
			'scripts/build-distribution-docs.mjs',
			'workflows/catalog.json',
			'docs/distribution/publication-tracker.json',
			'docs/distribution/publication-tracker.md',
			'docs/distribution/submission-metadata.json',
			'docs/distribution/website/apps/frontend/src/features/marketing/content/n8n-commercial.ts.txt',
			'docs/distribution/submissions/01-appointment-confirmation.md',
			'docs/distribution/submissions/01-appointment-confirmation.portal.json',
		]) {
			mkdirSync(dirname(join(fixture, relative)), { recursive: true });
			cpSync(join(root, relative), join(fixture, relative));
		}
		const catalog = JSON.parse(readFileSync(join(root, 'workflows/catalog.json'), 'utf8')) as {
			templates: Array<{ file: string; commercial?: unknown }>;
		};
		for (const entry of catalog.templates) {
			const target = join(fixture, 'workflows', entry.file);
			mkdirSync(dirname(target), { recursive: true });
			cpSync(join(root, 'workflows', entry.file), target);
		}
		const tracker = readFileSync(
			join(fixture, 'docs/distribution/publication-tracker.json'),
			'utf8',
		);
		const trackerDescription = readFileSync(
			join(fixture, 'docs/distribution/publication-tracker.md'),
			'utf8',
		);
		const held = readFileSync(
			join(fixture, 'docs/distribution/submissions/01-appointment-confirmation.portal.json'),
			'utf8',
		);
		const metadataPath = join(fixture, 'docs/distribution/submission-metadata.json');
		const metadata = JSON.parse(readFileSync(metadataPath, 'utf8')) as {
			templates: Array<{
				slug: string;
				workflowSha256: string;
				readyForLaterSubmission?: boolean;
				sourceAcceptanceHistory?: Array<{
					workflowSha256: string;
					readyForLaterSubmission?: boolean;
				}>;
			}>;
		};
		metadata.templates[0].readyForLaterSubmission = true;
		metadata.templates[1].workflowSha256 = '0'.repeat(64);
		metadata.templates[1].readyForLaterSubmission = true;
		writeFileSync(metadataPath, JSON.stringify(metadata));
		// eslint-disable-next-line @n8n/community-nodes/no-dangerous-functions -- fixed local generator and fixture paths only; no service or user-controlled command
		execFileSync(process.execPath, [join(fixture, 'scripts/build-distribution-docs.mjs')], {
			stdio: 'pipe',
		});
		expect(readFileSync(join(fixture, 'docs/distribution/publication-tracker.json'), 'utf8')).toBe(
			tracker,
		);
		expect(
			readFileSync(
				join(fixture, 'docs/distribution/submissions/01-appointment-confirmation.portal.json'),
				'utf8',
			),
		).toBe(held);
		const description = readFileSync(
			join(fixture, 'docs/distribution/publication-tracker.md'),
			'utf8',
		);
		expect(description).toBe(trackerDescription);
		expect(description).toContain('All twelve commercial templates are published');
		expect(description).toContain('#24211');
		expect(description).not.toContain('Nothing has been externally submitted or published');
		expect(readFileSync(join(fixture, 'workflows/commercial/README.md'), 'utf8')).not.toContain(
			'These are local release candidates',
		);
		const refreshed = JSON.parse(readFileSync(metadataPath, 'utf8')) as typeof metadata;
		expect(refreshed.templates[0].readyForLaterSubmission).toBe(true);
		expect(refreshed.templates[1].readyForLaterSubmission).toBe(false);
		expect(refreshed.templates[1].workflowSha256).not.toBe('0'.repeat(64));
		expect(refreshed.templates[1].sourceAcceptanceHistory).toContainEqual(
			expect.objectContaining({ workflowSha256: '0'.repeat(64), readyForLaterSubmission: true }),
		);
		// A second build must retain the same source history, not re-approve or duplicate it.
		// eslint-disable-next-line @n8n/community-nodes/no-dangerous-functions -- fixed local generator and fixture paths only; no service or user-controlled command
		execFileSync(process.execPath, [join(fixture, 'scripts/build-distribution-docs.mjs')], {
			stdio: 'pipe',
		});
		expect(JSON.parse(readFileSync(metadataPath, 'utf8'))).toEqual(refreshed);
	} finally {
		rmSync(fixture, { recursive: true, force: true });
	}
});
