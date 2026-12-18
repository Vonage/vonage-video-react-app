import buildCleanedVeraCommit from './buildCleanedVeraCommit';
import fetchVera from './fetchVera';
import runGit from './runGit';
import runGitOrFail from './runGitOrFail';
import { VERA_BRANCH } from './veraRepository';
import type { CleanedVeraCommit } from './findCleanedVeraCommit';

/**
 * Brings a VERA branch, tag or commit into your branch. The VERA commit is first committed on the
 * `vera` branch without the Vonage-only files, on top of the last one merged, then merged into
 * your branch, so only VERA's changes since the last update arrive. Conflicts are left for you.
 */
function pullFromUpstream({ ref, previous }: { ref: string; previous: CleanedVeraCommit }): void {
  const hasUncommittedChanges = runGit({ args: ['status', '--porcelain'] }).output !== '';
  if (hasUncommittedChanges) {
    throw new Error('You have uncommitted changes. Commit or stash them, then run this again.');
  }

  fetchVera();

  const veraCommit = [`upstream/${ref}`, ref]
    .map((candidate) =>
      runGit({
        args: ['rev-parse', '--verify', '--quiet', '--end-of-options', `${candidate}^{commit}`],
      })
    )
    .find(({ isSuccess }) => isSuccess)?.output;
  if (veraCommit === undefined) throw new Error(`'${ref}' is not a branch, tag or commit in VERA.`);

  const target = `${ref} (${veraCommit.slice(0, 7)})`;
  if (veraCommit === previous.veraCommit) {
    console.log(`\n✅ Already up to date with VERA ${target}.\n`);
    return;
  }

  const cleanedCommit = buildCleanedVeraCommit({
    veraCommit,
    parentCommit: previous.cleanedCommit,
  });
  runGitOrFail({
    args: ['branch', '--force', VERA_BRANCH, cleanedCommit],
    failure: `Could not update the ${VERA_BRANCH} branch.`,
  });

  console.log(`\n🔀 Merging VERA ${target}...\n`);
  const isMerged = runGit({
    args: ['merge', '--no-edit', '-m', `Merge VERA ${target}`, VERA_BRANCH],
    isInteractive: true,
  }).isSuccess;

  if (isMerged) {
    console.log(
      `\n✅ Up to date with VERA ${target}. Run \`pnpm install\` in case dependencies changed.\n`
    );
    return;
  }

  const hasConflicts = runGit({
    args: ['rev-parse', '--verify', '--quiet', 'MERGE_HEAD'],
  }).isSuccess;
  if (!hasConflicts)
    throw new Error(`Could not merge VERA ${target}. Your branch was not changed.`);

  console.error('\n⚠  Resolve the conflicts, then `git add` the files and `git commit`.');
  console.error('   Run `pnpm install` afterwards.\n');
  process.exit(1);
}

export default pullFromUpstream;
