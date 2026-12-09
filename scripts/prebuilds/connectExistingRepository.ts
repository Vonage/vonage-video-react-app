import buildCleanedVeraCommit from './buildCleanedVeraCommit';
import fetchVera from './fetchVera';
import readSourceCommit from './readSourceCommit';
import runGit from './runGit';
import runGitOrFail from './runGitOrFail';
import { VERA_BRANCH } from './veraRepository';

/**
 * Connects a downloaded copy that already has its own git history to VERA. The `vera` branch gets
 * the VERA commit the download was built from, and one merge records it in your history without
 * changing any file or rewriting any of your commits.
 */
function connectExistingRepository(): void {
  const sourceCommit = readSourceCommit();
  const shortSourceCommit = sourceCommit.slice(0, 7);

  const hasUncommittedChanges = runGit({ args: ['status', '--porcelain'] }).output !== '';
  if (hasUncommittedChanges) {
    throw new Error('You have uncommitted changes. Commit or stash them, then run this again.');
  }

  fetchVera();
  runGitOrFail({
    args: ['cat-file', '-e', `${sourceCommit}^{commit}`],
    failure: `Commit ${sourceCommit} from SOURCE_COMMIT.txt is not in VERA.`,
  });

  const cleanedCommit = buildCleanedVeraCommit({ veraCommit: sourceCommit, parentCommit: null });
  runGitOrFail({
    args: ['branch', '--force', VERA_BRANCH, cleanedCommit],
    failure: `Could not create the ${VERA_BRANCH} branch.`,
  });
  runGitOrFail({
    args: [
      'merge',
      '--quiet',
      '--strategy=ours',
      '--allow-unrelated-histories',
      '-m',
      `Connect to VERA ${shortSourceCommit}`,
      VERA_BRANCH,
    ],
    isInteractive: true,
    failure: 'Could not connect your history to VERA.',
  });

  console.log(`\n✅ Connected your repository to VERA at ${shortSourceCommit}.`);
  console.log('   Run `pnpm sync:upstream` again any time to pull its updates.\n');
}

export default connectExistingRepository;
