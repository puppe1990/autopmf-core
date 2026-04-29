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
let capturedMarkProcessedBody = '';

afterEach(async () => {
  capturedMarkProcessedBody = '';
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

describe('autopmf CLI cycle', () => {
  it('pulls and summarizes feedback as JSON', async () => {
    activeServer = createServer((req, res) => {
      if (req.url === '/feedback') {
        res.writeHead(200, { 'content-type': 'application/x-ndjson' });
        res.end(
          [
            '{"timestamp":"2026-01-01T00:00:00.000Z","grade":8,"comments":"good"}',
            '{"timestamp":"2026-01-02T00:00:00.000Z","grade":"10","comments":"great"}',
            '{"timestamp":"2026-01-03T00:00:00.000Z","grade":11,"comments":"bad data"}',
          ].join('\n'),
        );
        return;
      }

      res.writeHead(404);
      res.end();
    });

    const port = await listen(activeServer);
    const projectRoot = await createProject(port);

    const result = await execFileAsync(
      'node',
      ['--import', tsxLoaderPath, cliEntrypoint, 'cycle'],
      { cwd: projectRoot, env: { ...process.env } },
    );

    expect(JSON.parse(result.stdout)).toMatchObject({
      totalEntries: 3,
      skippedCount: 1,
      averageNps: 9,
      timestamps: ['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'],
    });
  });

  it('marks valid feedback as processed when --mark-processed is passed', async () => {
    activeServer = createServer((req, res) => {
      if (req.url === '/feedback') {
        res.writeHead(200, { 'content-type': 'application/x-ndjson' });
        res.end(
          [
            '{"timestamp":"2026-01-01T00:00:00.000Z","grade":8,"comments":"good"}',
            '{"timestamp":"2026-01-02T00:00:00.000Z","grade":"10","comments":"great"}',
          ].join('\n'),
        );
        return;
      }

      if (req.url === '/mark') {
        req.setEncoding('utf8');
        req.on('data', (chunk) => {
          capturedMarkProcessedBody += chunk;
        });
        req.on('end', () => {
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
        });
        return;
      }

      res.writeHead(404);
      res.end();
    });

    const port = await listen(activeServer);
    const projectRoot = await createProject(port);

    await execFileAsync(
      'node',
      ['--import', tsxLoaderPath, cliEntrypoint, 'cycle', '--mark-processed'],
      { cwd: projectRoot, env: { ...process.env } },
    );

    expect(JSON.parse(capturedMarkProcessedBody)).toEqual({
      timestamps: ['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'],
    });
  });
});

async function createProject(port: number): Promise<string> {
  const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-cli-cycle-'));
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

  return projectRoot;
}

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
