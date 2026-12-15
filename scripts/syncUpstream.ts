#!/usr/bin/env tsx
import * as fs from 'node:fs';
import runGit from './prebuilds/runGit';
import connectToUpstream from './prebuilds/connectToUpstream';
import connectExistingRepository from './prebuilds/connectExistingRepository';
import findCleanedVeraCommit from './prebuilds/findCleanedVeraCommit';
import pullFromUpstream from './prebuilds/pullFromUpstream';
import { SOURCE_COMMIT_FILE } from './prebuilds/readSourceCommit';

/**
 * Keeps a copy downloaded from the Vonage dashboard connected to VERA.
 *
 * Usage:
 * - pnpm sync:upstream           first run: connect to VERA; later runs: merge VERA's main
 * - pnpm sync:upstream v1.8.0    merge a tag, branch or commit instead
 */
function main() {
  const isGitInstalled = runGit({ args: ['--version'] }).isSuccess;
  if (!isGitInstalled) throw new Error('git is not installed or not on your PATH.');

  const isRepository = fs.existsSync('.git');
  const previous = isRepository ? findCleanedVeraCommit() : null;
  const isDownloadedCopy = fs.existsSync(SOURCE_COMMIT_FILE);

  if (previous === null && !isDownloadedCopy) {
    console.log(
      `\n✅ Nothing to sync: this folder has no ${SOURCE_COMMIT_FILE}, so it isn't a copy downloaded from the Vonage dashboard.\n`
    );
    return;
  }

  const hasGitIdentity = ['user.name', 'user.email'].every(
    (key) => runGit({ args: ['config', key] }).output !== ''
  );
  if (!hasGitIdentity) {
    throw new Error(
      'Set your git name and email first: git config --global user.name "Your Name" and git config --global user.email "you@example.com"'
    );
  }

  process.on('SIGINT', function waitForGitToStop() {});

  if (!isRepository) {
    connectToUpstream();
    return;
  }

  if (previous === null) {
    connectExistingRepository();
    return;
  }

  pullFromUpstream({ ref: process.argv[2] ?? 'main', previous });
}

try {
  main();
} catch (error) {
  console.error(`\n❌ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
