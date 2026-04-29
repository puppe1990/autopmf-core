import { createServer } from 'node:http';

import { afterEach, describe, expect, it } from 'vitest';

import { markHttpFeedbackProcessed } from '../../../src/core/feedback/mark-http-feedback-processed.js';

let activeServer: ReturnType<typeof createServer> | undefined;

afterEach(async () => {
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

describe('markHttpFeedbackProcessed', () => {
  it('posts the provided timestamps to the configured endpoint', async () => {
    let capturedMethod = '';
    let capturedBody = '';

    activeServer = createServer((req, res) => {
      capturedMethod = req.method ?? '';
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

    await markHttpFeedbackProcessed(
      {
        provider: 'http',
        pullUrl: `http://127.0.0.1:${port}/feedback`,
        markProcessedUrl: `http://127.0.0.1:${port}/mark`,
      },
      ['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'],
    );

    expect(capturedMethod).toBe('POST');
    expect(JSON.parse(capturedBody)).toEqual({
      timestamps: ['2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z'],
    });
  });

  it('throws a clear error when mark-processed fails', async () => {
    activeServer = createServer((_req, res) => {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end('boom');
    });

    const port = await listen(activeServer);

    await expect(
      markHttpFeedbackProcessed(
        {
          provider: 'http',
          pullUrl: `http://127.0.0.1:${port}/feedback`,
          markProcessedUrl: `http://127.0.0.1:${port}/mark`,
        },
        ['2026-01-01T00:00:00.000Z'],
      ),
    ).rejects.toThrow('Feedback mark-processed failed with status 500');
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
