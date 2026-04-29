import { mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { describe, expect, it } from 'vitest';

import { loadConfig } from '../../../src/core/config/load-config.js';

describe('loadConfig', () => {
  it('loads a valid AutoPMF config file from the project root', async () => {
    const projectDir = await mkdtemp(join(tmpdir(), 'autopmf-core-'));
    const configPath = join(projectDir, 'autopmf.config.json');

    await writeFile(
      configPath,
      JSON.stringify({
        project: {
          spec: ['product.md'],
          editablePaths: ['src', 'app'],
        },
        feedback: {
          provider: 'http',
          pullUrl: 'https://example.com/api/feedback',
          markProcessedUrl: 'https://example.com/api/feedback/process',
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

    await expect(loadConfig(projectDir)).resolves.toEqual({
      project: {
        spec: ['product.md'],
        editablePaths: ['src', 'app'],
      },
      feedback: {
        provider: 'http',
        pullUrl: 'https://example.com/api/feedback',
        markProcessedUrl: 'https://example.com/api/feedback/process',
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
    });
  });

  it('loads a valid AutoPMF yaml config file from the project root', async () => {
    const projectDir = await mkdtemp(join(tmpdir(), 'autopmf-core-'));
    const configPath = join(projectDir, 'autopmf.config.yaml');

    await writeFile(
      configPath,
      `project:
  spec:
    - product.md
  editablePaths:
    - src
    - app
feedback:
  provider: http
  pullUrl: https://example.com/api/feedback
  markProcessedUrl: https://example.com/api/feedback/process
commands:
  test: npm test
  build: npm run build
  deploy: npm run deploy
rules:
  requireTests: true
  maxFilesChanged: 10
`,
    );

    await expect(loadConfig(projectDir)).resolves.toEqual({
      project: {
        spec: ['product.md'],
        editablePaths: ['src', 'app'],
      },
      feedback: {
        provider: 'http',
        pullUrl: 'https://example.com/api/feedback',
        markProcessedUrl: 'https://example.com/api/feedback/process',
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
    });
  });

  it('prefers json config when json and yaml are both present', async () => {
    const projectDir = await mkdtemp(join(tmpdir(), 'autopmf-core-'));

    await writeFile(
      join(projectDir, 'autopmf.config.json'),
      JSON.stringify({
        project: {
          spec: ['json-product.md'],
          editablePaths: ['json-src'],
        },
        feedback: {
          provider: 'http',
          pullUrl: 'https://json.example.com/api/feedback',
          markProcessedUrl: 'https://json.example.com/api/feedback/process',
        },
        commands: {
          test: 'npm run json:test',
          build: 'npm run json:build',
          deploy: 'npm run json:deploy',
        },
        rules: {
          requireTests: true,
          maxFilesChanged: 5,
        },
      }),
    );

    await writeFile(
      join(projectDir, 'autopmf.config.yaml'),
      `project:
  spec:
    - yaml-product.md
  editablePaths:
    - yaml-src
feedback:
  provider: http
  pullUrl: https://yaml.example.com/api/feedback
  markProcessedUrl: https://yaml.example.com/api/feedback/process
commands:
  test: npm run yaml:test
  build: npm run yaml:build
  deploy: npm run yaml:deploy
rules:
  requireTests: false
  maxFilesChanged: 9
`,
    );

    await expect(loadConfig(projectDir)).resolves.toMatchObject({
      project: {
        spec: ['json-product.md'],
        editablePaths: ['json-src'],
      },
      commands: {
        test: 'npm run json:test',
      },
    });
  });

  it('throws a clear error when the config file is missing', async () => {
    const projectDir = await mkdtemp(join(tmpdir(), 'autopmf-core-'));

    await expect(loadConfig(projectDir)).rejects.toThrow(
      `AutoPMF config file not found in ${projectDir}`,
    );
  });

  it('throws a clear error when the config file is invalid', async () => {
    const projectDir = await mkdtemp(join(tmpdir(), 'autopmf-core-'));
    const configPath = join(projectDir, 'autopmf.config.json');

    await writeFile(
      configPath,
      JSON.stringify({
        project: {
          spec: [],
          editablePaths: ['src'],
        },
      }),
    );

    await expect(loadConfig(projectDir)).rejects.toThrow(
      `Invalid AutoPMF config at ${configPath}`,
    );
  });
});
