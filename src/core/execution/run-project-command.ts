import { exec } from 'node:child_process';
import { promisify } from 'node:util';

import type { AutoPmfConfig } from '../config/config-schema.js';

const execAsync = promisify(exec);

export type ProjectCommandName = keyof AutoPmfConfig['commands'];

export interface ProjectCommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export async function runProjectCommand(
  projectRoot: string,
  config: AutoPmfConfig,
  commandName: string,
): Promise<ProjectCommandResult> {
  if (!isProjectCommandName(commandName, config)) {
    throw new Error(
      `Command "${commandName}" is not configured for this project`,
    );
  }

  try {
    const { stdout, stderr } = await execAsync(config.commands[commandName], {
      cwd: projectRoot,
    });

    return {
      exitCode: 0,
      stdout,
      stderr,
    };
  } catch (error: unknown) {
    if (isExecError(error)) {
      return {
        exitCode: error.code,
        stdout: error.stdout,
        stderr: error.stderr,
      };
    }

    throw error;
  }
}

function isProjectCommandName(
  commandName: string,
  config: AutoPmfConfig,
): commandName is ProjectCommandName {
  return commandName in config.commands;
}

function isExecError(error: unknown): error is {
  code: number;
  stdout: string;
  stderr: string;
} {
  return (
    error instanceof Error &&
    'code' in error &&
    'stdout' in error &&
    'stderr' in error &&
    typeof error.code === 'number' &&
    typeof error.stdout === 'string' &&
    typeof error.stderr === 'string'
  );
}
