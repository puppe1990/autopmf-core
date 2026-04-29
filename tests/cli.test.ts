import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const cliEntrypoint = join(process.cwd(), 'src', 'cli.ts');
const tsxLoaderPath = join(
  process.cwd(),
  'node_modules',
  'tsx',
  'dist',
  'loader.mjs',
);

describe('autopmf CLI', () => {
  it('init creates a starter autopmf.config.json in the target project', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-cli-'));

    await execFileAsync(
      'node',
      ['--import', tsxLoaderPath, cliEntrypoint, 'init'],
      {
        cwd: projectRoot,
        env: {
          ...process.env,
        },
      },
    );

    const configContent = await readFile(
      join(projectRoot, 'autopmf.config.json'),
      'utf8',
    );

    expect(JSON.parse(configContent)).toMatchObject({
      project: {
        spec: ['product.md'],
      },
      feedback: {
        provider: 'http',
      },
      commands: {
        test: 'npm test',
      },
      rules: {
        requireTests: true,
      },
    });
  });

  it('run executes a configured project command using the local config', async () => {
    const projectRoot = await mkdtemp(join(tmpdir(), 'autopmf-cli-'));
    const scriptsDir = join(projectRoot, 'scripts');
    await mkdir(scriptsDir);

    await writeFile(
      join(projectRoot, 'autopmf.config.json'),
      JSON.stringify({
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
          test: 'node scripts/test.js',
          build: 'node scripts/build.js',
          deploy: 'node scripts/deploy.js',
        },
        rules: {
          requireTests: true,
          maxFilesChanged: 10,
        },
      }),
    );

    await writeFile(join(scriptsDir, 'test.js'), "console.log('cli test ok');");
    await writeFile(join(scriptsDir, 'build.js'), "console.log('build ok');");
    await writeFile(join(scriptsDir, 'deploy.js'), "console.log('deploy ok');");

    const result = await execFileAsync(
      'node',
      ['--import', tsxLoaderPath, cliEntrypoint, 'run', 'test'],
      {
        cwd: projectRoot,
        env: {
          ...process.env,
        },
      },
    );

    expect(result.stdout).toContain('cli test ok');
    expect(result.stderr).toBe('');
  });
});
