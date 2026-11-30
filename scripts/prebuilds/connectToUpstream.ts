import * as fs from 'node:fs';
import runGit from './runGit';
import type { PrebuildsManifest } from './readPrebuildsManifest';

const SOURCE_COMMIT_FILE = 'SOURCE_COMMIT.txt';
const FULL_SHA = /^[0-9a-f]{40}$/i;

/**
 * Turns a downloaded copy into a git repository whose history continues from the upstream commit
 * it was built from. The first commit records the download (upstream minus the removed files,
 * plus your config and theme), so later merges from upstream only touch what changed upstream.
 */
function connectToUpstream({ manifest }: { manifest: PrebuildsManifest }): void {
  const sourceCommit = readSourceCommit();

  runGitOrFail({ args: ['init', '--quiet'], failure: 'Could not create the git repository.' });
  runGitOrFail({
    args: ['remote', 'add', 'upstream', manifest.upstream],
    failure: `Could not add the upstream remote ${manifest.upstream}.`,
  });

  console.log(`\n📥 Fetching ${manifest.upstream}...\n`);
  runGitOrFail({
    args: ['fetch', 'upstream', '--tags'],
    isInteractive: true,
    failure: `Could not fetch ${manifest.upstream}. Check your network connection.`,
  });

  runGitOrFail({
    args: ['cat-file', '-e', `${sourceCommit}^{commit}`],
    failure: `Commit ${sourceCommit} from ${SOURCE_COMMIT_FILE} is not in ${manifest.upstream}.`,
  });

  runGitOrFail({
    args: ['reset', '--quiet', sourceCommit],
    failure: 'Could not move to the source commit.',
  });
  runGitOrFail({ args: ['add', '--all'], failure: 'Could not stage the downloaded files.' });
  runGitOrFail({
    args: [
      'commit',
      '--quiet',
      '-m',
      `Start from ${manifest.upstream} at ${sourceCommit.slice(0, 7)}`,
    ],
    isInteractive: true,
    failure:
      'Could not create the first commit. Set your name and email with git config, then run this again.',
  });

  console.log(`\n✅ Connected to ${manifest.upstream} at ${sourceCommit.slice(0, 7)}.`);
  console.log('   Run `pnpm sync:upstream` again any time to pull its updates.\n');
}

function readSourceCommit(): string {
  const sourceCommit = fs.existsSync(SOURCE_COMMIT_FILE)
    ? fs.readFileSync(SOURCE_COMMIT_FILE, 'utf8').trim()
    : '';

  if (!FULL_SHA.test(sourceCommit)) {
    throw new Error(
      `${SOURCE_COMMIT_FILE} is missing or doesn't hold a commit, so the upstream commit this copy was made from is unknown.`
    );
  }

  return sourceCommit;
}

function runGitOrFail({
  args,
  failure,
  isInteractive,
}: {
  args: string[];
  failure: string;
  isInteractive?: boolean;
}): void {
  if (!runGit({ args, isInteractive }).isSuccess) throw new Error(failure);
}

export default connectToUpstream;
