import * as fs from 'node:fs';
import buildCleanedVeraCommit from './buildCleanedVeraCommit';
import fetchVera from './fetchVera';
import readSourceCommit from './readSourceCommit';
import runGitOrFail from './runGitOrFail';
import { VERA_BRANCH } from './veraRepository';

/**
 * Turns a downloaded copy without git into a repository connected to VERA. The `vera` branch gets
 * the VERA commit the download was built from, without the Vonage-only files, and your branch
 * commits the download (with your config and theme) on top of it. When a step fails or is stopped,
 * the repository this run created is removed so the next run starts clean.
 */
function connectToUpstream(): void {
  const sourceCommit = readSourceCommit();
  const shortSourceCommit = sourceCommit.slice(0, 7);

  try {
    runGitOrFail({ args: ['init', '--quiet'], failure: 'Could not create the git repository.' });
    fetchVera();
    runGitOrFail({
      args: ['cat-file', '-e', `${sourceCommit}^{commit}`],
      failure: `Commit ${sourceCommit} from SOURCE_COMMIT.txt is not in VERA.`,
    });

    const cleanedCommit = buildCleanedVeraCommit({ veraCommit: sourceCommit, parentCommit: null });
    runGitOrFail({
      args: ['branch', VERA_BRANCH, cleanedCommit],
      failure: `Could not create the ${VERA_BRANCH} branch.`,
    });
    runGitOrFail({
      args: ['reset', '--quiet', cleanedCommit],
      failure: 'Could not move to the source commit.',
    });
    runGitOrFail({ args: ['add', '--all'], failure: 'Could not stage the downloaded files.' });
    runGitOrFail({
      args: ['commit', '--quiet', '-m', `Start from VERA ${shortSourceCommit}`],
      isInteractive: true,
      failure: 'Could not create the first commit.',
    });
  } catch (error) {
    fs.rmSync('.git', { recursive: true, force: true });
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${reason} The new git repository was removed, so you can run this again.`, {
      cause: error,
    });
  }

  console.log(`\n✅ Connected to VERA at ${shortSourceCommit}.`);
  console.log('   Run `pnpm sync:upstream` again any time to pull its updates.\n');
}

export default connectToUpstream;
