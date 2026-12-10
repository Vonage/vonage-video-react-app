#!/usr/bin/env node
import { execSync } from 'child_process';

/**
 * Workspace quality checks (TypeScript + lint + formatting).
 *
 * @description
 * Default behavior matches the previous package.json script:
 * - Runs `ts-check` and `lint` targets across the workspace (Nx run-many)
 * - Runs Prettier in check mode across the repo
 *
 * Optionally, you can scope the checks to a single project:
 * - `pnpm quality-check api`
 * - `pnpm quality-check frontend`
 *
 * @example
 * pnpm quality-check
 * pnpm quality-check api
 * pnpm quality-check frontend
 * pnpm quality-check backend
 */

const PROJECT_ROOTS: Record<string, string> = {
  frontend: 'frontend',
  backend: 'backend',
  api: 'libs/api',
  core: 'libs/core',
  ui: 'libs/ui',
  common: 'libs/common',
  'integration-tests': 'integration-tests',
};

function runCommand(command: string) {
  execSync(command, { stdio: 'inherit' });
}

function printHelp() {
  console.log('Usage:');
  console.log('  pnpm quality-check');
  console.log('  pnpm quality-check <project>');
  console.log('');
  console.log('Projects:');
  console.log(`  ${Object.keys(PROJECT_ROOTS).join(', ')}`);
  console.log('');
  console.log('Examples:');
  console.log('  pnpm quality-check');
  console.log('  pnpm quality-check api');
  console.log('  pnpm quality-check frontend');
}

function main() {
  const commandLineArguments = process.argv.slice(2);
  const [firstArgument, secondArgument] = commandLineArguments;

  const isHelpFlag = (value?: string) => value === '-h' || value === '--help';

  const shouldPrintHelp = isHelpFlag(firstArgument) || isHelpFlag(secondArgument);
  if (shouldPrintHelp) {
    printHelp();
    return;
  }

  if (secondArgument) {
    console.error('\n❌ Error: Only one project name is supported.\n');
    printHelp();
    process.exit(1);
  }

  const projectName = firstArgument;

  if (projectName && !PROJECT_ROOTS[projectName]) {
    console.error(`\n❌ Error: Unknown project '${projectName}'.\n`);
    printHelp();
    process.exit(1);
  }

  const resolvedProjectName = projectName ? PROJECT_ROOTS[projectName] : null;

  const taskRunnerCommand = (() => {
    if (!projectName) return 'pnpm nx run-many -t ts-check,lint --parallel';
    return `pnpm nx run-many -t ts-check,lint -p ${resolvedProjectName} --parallel`;
  })();

  runCommand(taskRunnerCommand);

  const prettierTarget = resolvedProjectName ?? '.';

  runCommand(`pnpm prettier ${prettierTarget} --check --log-level warn`);
}

main();
