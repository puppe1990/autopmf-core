import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

import { describe, expect, it } from 'vitest';

import type { AutoPmfConfig } from '../../../src/core/config/config-schema.js';
import { runProjectCommand } from '../../../src/core/execution/run-project-command.js';

function createConfig(): AutoPmfConfig {
  return {
    project: {
      spec: ['product.md'],
      editablePaths: ['src'],
    },
    feedback: {
      provider: 'http',
      pullUrl: 'https://example.com/api/feedback',
      markProcessedUrl: 'https://example.com/api/feedback/process',
    },
    commands: {
      test: 'node scripts/test-success.js',
      build: 'node scripts/build-success.js',
      deploy: 'node scripts/deploy-success.js',
    },
    rules: {
      requireTests: true,
      maxFilesChanged: 10,
    },
  };
}

describe('runProjectCommand', () => {
  it('runs a configured project command in the target project root', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-core-'));
    const scriptsDir = join(projectRoot, 'scripts');
    await mkdir(scriptsDir);

    await writeFile(
      join(scriptsDir, 'test-success.js'),
      "console.log(process.cwd()); console.log('test ok');",
    );

    const result = await runProjectCommand(projectRoot, createConfig(), 'test');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain(projectRoot);
    expect(result.stdout).toContain('test ok');
    expect(result.stderr).toBe('');
  });

  it('throws a clear error when the requested command is not configured', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-core-'));

    await expect(
      runProjectCommand(projectRoot, createConfig(), 'install'),
    ).rejects.toThrow('Command "install" is not configured for this project');
  });

  it('returns a structured failure result when the process exits non-zero', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-core-'));
    const scriptsDir = join(projectRoot, 'scripts');
    await mkdir(scriptsDir);

    await writeFile(
      join(scriptsDir, 'build-success.js'),
      "console.error('build failed'); process.exit(7);",
    );

    const result = await runProjectCommand(
      projectRoot,
      createConfig(),
      'build',
    );

    expect(result.exitCode).toBe(7);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('build failed');
  });
});
