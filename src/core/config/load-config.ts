import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parse as parseYaml } from 'yaml';
import { ZodError } from 'zod';

import { autoPmfConfigSchema, type AutoPmfConfig } from './config-schema.js';

const CONFIG_FILE_NAMES = [
  'autopmf.config.json',
  'autopmf.config.yaml',
] as const;

export async function loadConfig(projectRoot: string): Promise<AutoPmfConfig> {
  for (const configFileName of CONFIG_FILE_NAMES) {
    const configPath = join(projectRoot, configFileName);
    let rawConfig: string;

    try {
      rawConfig = await readFile(configPath, 'utf8');
    } catch (error: unknown) {
      if (isMissingFileError(error)) {
        continue;
      }

      throw error;
    }

    let parsedConfig: unknown;

    try {
      parsedConfig =
        configFileName === 'autopmf.config.json'
          ? JSON.parse(rawConfig)
          : parseYaml(rawConfig);
    } catch {
      throw new Error(`Invalid AutoPMF config at ${configPath}`);
    }

    try {
      return autoPmfConfigSchema.parse(parsedConfig);
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        throw new Error(`Invalid AutoPMF config at ${configPath}`);
      }

      throw error;
    }
  }

  throw new Error(`AutoPMF config file not found in ${projectRoot}`);
}

function isMissingFileError(
  error: unknown,
): error is NodeJS.ErrnoException & { code: 'ENOENT' } {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}
