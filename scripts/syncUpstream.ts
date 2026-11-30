#!/usr/bin/env tsx
import * as fs from 'node:fs';
import runGit from './prebuilds/runGit';
import readPrebuildsManifest from './prebuilds/readPrebuildsManifest';
import connectToUpstream from './prebuilds/connectToUpstream';
import pullFromUpstream from './prebuilds/pullFromUpstream';

/**
 * Keeps a copy downloaded from the Vonage dashboard connected to the upstream repository in
 * prebuilds.json.
 *
 * Usage:
 * - pnpm sync:upstream           first run: connect to upstream; later runs: merge upstream/main
 * - pnpm sync:upstream v1.8.0    merge a tag, branch or commit instead
 */
function main() {
  const isGitInstalled = runGit({ args: ['--version'] }).isSuccess;
  if (!isGitInstalled) throw new Error('git is not installed or not on your PATH.');

  const manifest = readPrebuildsManifest();
  if (!fs.existsSync('.git')) {
    connectToUpstream({ manifest });
    return;
  }

  pullFromUpstream({ manifest, ref: process.argv[2] ?? 'main' });
}

try {
  main();
} catch (error) {
  console.error(`\n❌ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
}
