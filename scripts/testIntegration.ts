#!/usr/bin/env npx tsx

import { execSync } from 'child_process';
import withDebuggerAutoAttach from './debugger/withDebuggerAutoAttach';

const args = process.argv.slice(2);

const VALID_MODES = [
  'api',
  'auth',
  'debug',
  'inspect',
  'canon',
  'update',
  'updateScreenshots',
  'playwright',
  'sync',
] as const;

type ValidMode = (typeof VALID_MODES)[number];

const VISUAL_COMPARISON_SPEC_FILES = [
  'tests/multiparty.spec.ts',
  'tests/visualComparisons.spec.ts',
] as const;

/**
 * Checks if a string looks like a file path.
 * File paths typically contain '/' or '.' characters.
 */
const isFilePath = (str: string): boolean => {
  return str.includes('/') || str.includes('.');
};

/**
 * Helper to execute shell commands with visible output.
 * Clears NODE_OPTIONS by default to prevent debugger from attaching to child processes.
 * Pass preserveNodeOptions=true for debug/inspect modes to keep the debugger and make it attach to
 * every child process.
 */
const runCommand = (command: string, { preserveNodeOptions = false } = {}) => {
  console.log(`\n🚀 Running: ${command}\n`);
  execSync(command, {
    stdio: 'inherit',
    env: preserveNodeOptions
      ? withDebuggerAutoAttach(process.env)
      : { ...process.env, NODE_OPTIONS: '' },
  });
};

/**
 * Checks if the given path points to an API integration test inside tests/api/.
 */
const isApiTestPath = (testPath: string): boolean => {
  return testPath === 'api' || testPath.includes('test-api/') || testPath.includes('apiIntegrity');
};

/**
 * Runs API integration tests (Vitest-based tests in test-api/).
 * Optionally filters by a specific test file path.
 */
const runApiTests = (testFilePath?: string) => {
  const target = testFilePath ? `file: ${testFilePath}` : 'all API tests';
  console.log(`\n🤖 Running API integration tests: ${target}\n`);
  const testPattern = testFilePath ? ` "${testFilePath}"` : '';
  const command = `bash -c 'source ../../env.sh && vitest run${testPattern}'`;
  console.log(`\n🚀 Running: ${command}\n`);
  execSync(command, {
    stdio: 'inherit',
    cwd: 'integration-tests/test-api',
    env: { ...process.env, NODE_OPTIONS: '' },
  });
};

/**
 * Runs the pnpm sync:upstream E2E tests (Vitest-based tests in test-sync/) against local git
 * repositories.
 */
const runSyncTests = () => {
  console.log('\n🔁 Running sync:upstream E2E tests...\n');
  execSync('vitest run', {
    stdio: 'inherit',
    cwd: 'integration-tests/test-sync',
    env: { ...process.env, NODE_OPTIONS: '' },
  });
};

/**
 * Runs all Playwright integration tests across all browsers.
 * Uses Playwright's default configuration (Chrome, Firefox, Mobile Chrome).
 * Uses nx target for caching benefits.
 */
const runAllPlaywrightTests = () => {
  console.log(
    '\n🤖 Running all Playwright integration tests (Chrome, Firefox, Mobile Chrome)...\n'
  );
  runCommand('nx run integration-tests:test');
};

/**
 * Runs the auth E2E suite: the built app with AUTH_ENABLED=true against apps/local-oidc.
 */
const runAuthTests = () => {
  console.log('\n🔐 Running auth E2E tests against local-oidc...\n');
  runCommand(
    "cd integration-tests && bash -c 'source ../env.sh && if [ -f auth/backend.env ]; then set -a && source auth/backend.env && set +a; fi && playwright test -c playwright.auth.config.ts'"
  );
};

/**
 * Runs all integration tests: API tests (Vitest), sync:upstream tests (Vitest) + Playwright tests.
 */
const runAllTests = () => {
  runApiTests();
  runSyncTests();
  runAllPlaywrightTests();
};

/**
 * Runs a specific test in headed Chrome mode.
 * Test runs in headed mode (browser window visible) for debugging.
 */
const runHeadedTest = (testNameOrPath: string) => {
  console.log(`\n🤖 Running test in headed Chrome: ${testNameOrPath}\n`);
  runCommand(
    `cd integration-tests && headedMode=true playwright test ${testNameOrPath} --project='Google Chrome Fake Devices' --workers=1 --headed`
  );
};

/**
 * Runs tests in debug mode with Playwright Inspector.
 * Allows step-through debugging of test execution.
 */
const runDebug = (testNameOrPath?: string) => {
  const target = testNameOrPath || 'all tests';
  console.log(`\n🐛 Debug mode activated (Playwright Inspector) for ${target}\n`);
  const testArg = testNameOrPath || '';
  runCommand(
    `cd integration-tests && headedMode=true debugMode=true inspectMode=true PWDEBUG=1 playwright test ${testArg} --project='Google Chrome Fake Devices' --workers=1 --timeout=0`,
    { preserveNodeOptions: true }
  );
};

/**
 * Runs tests with Playwright Inspector in inspect mode.
 * Similar to debug but with different UI experience.
 */
const runInspect = (testNameOrPath?: string) => {
  const target = testNameOrPath || 'all tests';
  console.log(`\n🔍 Inspect mode activated (Chrome DevTools) for ${target}\n`);
  const testArg = testNameOrPath || '';
  runCommand(
    `cd integration-tests && headedMode=true inspectMode=true playwright test ${testArg} --project='Google Chrome Fake Devices' --workers=1 --headed`,
    { preserveNodeOptions: true }
  );
};

/**
 * Runs visual comparison tests to generate canonical screenshots.
 * Used to establish baseline screenshots for visual regression testing.
 */
const runCanon = (testNameOrPath?: string) => {
  const target = testNameOrPath || 'all tests';
  console.log(`\n📸 Generating canonical screenshots for ${target}\n`);
  const testArg = testNameOrPath || '';
  runCommand(
    `cd integration-tests && playwright test ${testArg} --project='Google Chrome Fake Devices' --workers=1`
  );
};

/**
 * Updates test screenshots to match current visual state.
 * Used when intentional UI changes require new baseline screenshots.
 * Runs across all browsers (Chrome, Firefox, Mobile Chrome).
 */
const updateScreenshots = (testNameOrPath?: string) => {
  const normalizedTestNameOrPath = testNameOrPath?.trim();

  const targetSpecs = normalizedTestNameOrPath
    ? [normalizedTestNameOrPath]
    : [...VISUAL_COMPARISON_SPEC_FILES];
  const targetDescription = normalizedTestNameOrPath || targetSpecs.join(' ');

  console.log(`\n🔄 Updating screenshots for ${targetDescription}\n`);

  const targetSpecsArg = targetSpecs.join(' ');

  runCommand(
    `cd integration-tests && playwright test ${targetSpecsArg} --project='Google Chrome Fake Devices' --project=firefox --project='Mobile Chrome' --update-snapshots`
  );
};

/**
 * Main entry point for Playwright integration tests.
 *
 * @description
 * Runs Playwright end-to-end tests with various modes.
 * Tests run across multiple browsers (Chrome, Firefox, Mobile Chrome) by default.
 * Defaults to running a specific test in headed Chrome if the first argument doesn't match a mode.
 *
 * @modes
 * - (no args)             - Run all tests in all browsers (headless)
 * - api                   - Run only API integration tests (Vitest)
 * - playwright            - Run only Playwright tests (skip API tests)
 * - auth                  - Run the auth E2E suite against apps/local-oidc
 * - sync                  - Run the pnpm sync:upstream E2E suite against local git repositories
 * - debug [test-name]     - Debug mode (Playwright Inspector + Chrome DevTools, timeout disabled)
 * - inspect [test-name]   - Inspect mode (Chrome DevTools, headed mode)
 * - canon [test-name]     - Generate canonical screenshots (baseline for visual regression)
 * - update [test-name]    - Update screenshots for one test or all visual comparison specs (all browsers)
 * - <test-name>           - Run specific test in headed Chrome
 *
 * @example
 * pnpm test:integration
 * pnpm test:integration api
 * pnpm test:integration playwright
 * pnpm test:integration sync
 * pnpm test:integration callQuality
 * pnpm test:integration debug
 * pnpm test:integration debug callQuality
 * pnpm test:integration inspect visualComparisons
 * pnpm test:integration canon
 * pnpm test:integration update
 * pnpm test:integration update tests/visualComparisons.spec.ts
 */
const main = () => {
  const [firstArg, secondArg] = args;

  const noArgs = !firstArg;
  const isDebugMode = firstArg === 'debug';
  const isInspectMode = firstArg === 'inspect';
  const isCanonMode = firstArg === 'canon';
  const isUpdateMode = firstArg === 'update' || firstArg === 'updateScreenshots';
  const isPlaywrightMode = firstArg === 'playwright';
  const isKnownMode = VALID_MODES.includes(firstArg as ValidMode);

  if (noArgs) {
    runAllTests();
    return;
  }

  // Validate mode if it looks like a mode (not a test path)
  if (firstArg && !isFilePath(firstArg) && !isKnownMode) {
    // Could be a test name, which is valid
    // Only show error if it starts with '-' or looks like an invalid flag
    if (firstArg.startsWith('-') || firstArg.startsWith('--')) {
      console.error(`\n❌ Error: Unknown mode '${firstArg}'\n`);
      console.error('Valid modes:');
      console.error('  • playwright - Run only Playwright tests (skip API tests)');
      console.error('  • debug      - Debug mode (Playwright Inspector, no timeout)');
      console.error('  • inspect    - Inspect mode (Chrome DevTools, headed)');
      console.error('  • canon      - Generate canonical screenshots');
      console.error('  • update     - Update test screenshots');
      console.error('  • <test-name>- Run specific test in headed Chrome\n');
      console.error('Examples:');
      console.error('  pnpm test:integration');
      console.error('  pnpm test:integration callQuality');
      console.error('  pnpm test:integration debug');
      console.error('  pnpm test:integration update\n');
      process.exit(1);
    }
  }

  if (isPlaywrightMode) {
    runAllPlaywrightTests();
    return;
  }

  if (firstArg === 'auth') {
    runAuthTests();
    return;
  }

  if (firstArg === 'sync') {
    runSyncTests();
    return;
  }

  if (isDebugMode) {
    runDebug(secondArg);
    return;
  }

  if (isInspectMode) {
    runInspect(secondArg);
    return;
  }

  if (isCanonMode) {
    runCanon(secondArg);
    return;
  }

  if (isUpdateMode) {
    updateScreenshots(secondArg);
    return;
  }

  if (isApiTestPath(firstArg)) {
    runApiTests(firstArg === 'api' ? undefined : firstArg);
    return;
  }

  runHeadedTest(firstArg);
};

main();
