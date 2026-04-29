import { createServer } from 'node:http';

import { afterEach, describe, expect, it } from 'vitest';

import { pullHttpFeedback } from '../../../src/core/feedback/pull-http-feedback.js';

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

describe('pullHttpFeedback', () => {
  it('pulls raw feedback text from the configured http endpoint', async () => {
    activeServer = createServer((_req, res) => {
      res.writeHead(200, { 'content-type': 'application/x-ndjson' });
      res.end('{"grade":8,"comments":"good"}\n');
    });

    const port = await listen(activeServer);
    const result = await pullHttpFeedback({
      provider: 'http',
      pullUrl: `http://127.0.0.1:${port}/feedback`,
      markProcessedUrl: `http://127.0.0.1:${port}/mark`,
    });

    expect(result).toBe('{"grade":8,"comments":"good"}\n');
  });

  it('throws a clear error when the feedback endpoint returns non-success', async () => {
    activeServer = createServer((_req, res) => {
      res.writeHead(503, { 'content-type': 'text/plain' });
      res.end('temporarily unavailable');
    });

    const port = await listen(activeServer);

    await expect(
      pullHttpFeedback({
        provider: 'http',
        pullUrl: `http://127.0.0.1:${port}/feedback`,
        markProcessedUrl: `http://127.0.0.1:${port}/mark`,
      }),
    ).rejects.toThrow('Feedback pull failed with status 503');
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
