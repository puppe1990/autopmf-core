import { mkdtemp, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';

import { afterEach, describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const cliEntrypoint = join(process.cwd(), 'src', 'cli.ts');
const tsxLoaderPath = join(
  process.cwd(),
  'node_modules',
  'tsx',
  'dist',
  'loader.mjs',
);

let activeServer: ReturnType<typeof createServer> | undefined;
let capturedBody = '';

afterEach(async () => {
  capturedBody = '';
  if (activeServer) {
    await new Promise<void>((resolve, reject) => {
      activeServer?.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
    activeServer = undefined;
  }
});

describe('autopmf CLI feedback mark-processed', () => {
  it('posts timestamps from the CLI to the configured provider', async () => {
    activeServer = createServer((req, res) => {
      req.setEncoding('utf8');
      req.on('data', (chunk) => {
        capturedBody += chunk;
      });
      req.on('end', () => {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      });
    });

    const port = await listen(activeServer);
    const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-cli-feedback-'));

    await writeFile(
      join(projectRoot, 'autopmf.config.json'),
      JSON.stringify({
        project: {
          spec: ['product.md'],
          editablePaths: ['src'],
        },
        feedback: {
          provider: 'http',
          pullUrl: `http://127.0.0.1:${port}/feedback`,
          markProcessedUrl: `http://127.0.0.1:${port}/mark`,
        },
        commands: {
          test: 'npm test',
          build: 'npm run build',
          deploy: 'npm run deploy',
        },
        rules: {
          requireTests: true,
          maxFilesChanged: 10,
        },
      }),
    );

    const result = await execFileAsync(
      'node',
      [
        '--import',
        tsxLoaderPath,
        cliEntrypoint,
        'feedback',
        'mark-processed',
        '2026-01-01T00:00:00.000Z',
        '2026-01-02T00:00:00.000Z',
      ],
      {
        cwd: projectRoot,
        env: {
          ...process.env,
        },
      },
    );

    expect(JSON.parse(capturedBody)).toEqual({
      timestamps: ['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'],
    });
    expect(result.stdout).toContain('Marked 2 feedback item(s) as processed');
    expect(result.stderr).toBe('');
  });
});

async function listen(
  server: ReturnType<typeof createServer>,
): Promise<number> {
  await new Promise<void>((resolve, reject) => {
    server.listen(0, '127.0.0.1', (error?: Error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to get server address');
  }

  return address.port;
}
