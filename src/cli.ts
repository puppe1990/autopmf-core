import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { createStarterConfig } from './core/config/create-starter-config.js';
import { loadConfig } from './core/config/load-config.js';
import { runProjectCommand } from './core/execution/run-project-command.js';
import { markHttpFeedbackProcessed } from './core/feedback/mark-http-feedback-processed.js';
import { parseFeedbackFeed } from './core/feedback/parse-feedback-feed.js';
import { pullHttpFeedback } from './core/feedback/pull-http-feedback.js';

const [, , command, ...args] = process.argv;

async function main(): Promise<void> {
  switch (command) {
    case 'init':
      await handleInit(process.cwd());
      return;
    case 'run':
      await handleRun(process.cwd(), args[0]);
      return;
    case 'feedback':
      await handleFeedback(process.cwd(), args[0], args.slice(1));
      return;
    case 'cycle':
      await handleCycle(process.cwd(), args);
      return;
    default:
      printUsage();
      process.exitCode = 1;
  }
}

async function handleInit(projectRoot: string): Promise<void> {
  const configPath = join(projectRoot, 'autopmf.config.json');
  const config = createStarterConfig();
  const content = `${JSON.stringify(config, null, 2)}\n`;

  await writeFile(configPath, content, { flag: 'wx' });
  console.log(`Created ${configPath}`);
}

async function handleRun(
  projectRoot: string,
  commandName?: string,
): Promise<void> {
  if (!commandName) {
    throw new Error('Usage: autopmf run <command>');
  }

  const config = await loadConfig(projectRoot);
  const result = await runProjectCommand(projectRoot, config, commandName);

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }

  process.exitCode = result.exitCode;
}

async function handleFeedback(
  projectRoot: string,
  action?: string,
  args: string[] = [],
): Promise<void> {
  const config = await loadConfig(projectRoot);

  if (action === 'pull') {
    const feedback = await pullHttpFeedback(config.feedback);
    process.stdout.write(feedback);
    return;
  }

  if (action === 'mark-processed') {
    if (args.length === 0) {
      throw new Error('Usage: autopmf feedback mark-processed <timestamp...>');
    }

    await markHttpFeedbackProcessed(config.feedback, args);
    console.log(`Marked ${args.length} feedback item(s) as processed`);
    return;
  }

  throw new Error('Usage: autopmf feedback <pull|mark-processed>');
}

async function handleCycle(projectRoot: string, args: string[]): Promise<void> {
  const shouldMarkProcessed = args.includes('--mark-processed');
  const config = await loadConfig(projectRoot);
  const rawFeedback = await pullHttpFeedback(config.feedback);
  const summary = parseFeedbackFeed(rawFeedback);

  if (shouldMarkProcessed && summary.timestamps.length > 0) {
    await markHttpFeedbackProcessed(config.feedback, summary.timestamps);
  }

  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
}

function printUsage(): void {
  console.error('Usage: autopmf <init|run|feedback|cycle>');
}

await main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
