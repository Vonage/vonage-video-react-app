import runGit from './runGit';
import { VERA_BRANCH, VERA_COMMIT_TRAILER } from './veraRepository';

export type CleanedVeraCommit = {
  cleanedCommit: string;
  veraCommit: string;
};

/**
 * Finds the last VERA commit merged into this repository: the tip of the `vera` branch, or, in a
 * clone without that branch, the last commit in the history with a `Vera-Commit` trailer. Returns
 * null when the repository was never connected to VERA.
 */
function findCleanedVeraCommit(): CleanedVeraCommit | null {
  const veraBranch = runGit({
    args: ['rev-parse', '--verify', '--quiet', `refs/heads/${VERA_BRANCH}`],
  });
  const cleanedCommit = veraBranch.isSuccess
    ? veraBranch.output
    : runGit({ args: ['log', '-1', '--format=%H', `--grep=^${VERA_COMMIT_TRAILER}: `, 'HEAD'] })
        .output;

  if (cleanedCommit === '') return null;

  const veraCommit = runGit({
    args: ['log', '-1', `--format=%(trailers:key=${VERA_COMMIT_TRAILER},valueonly)`, cleanedCommit],
  }).output;

  return { cleanedCommit, veraCommit };
}

export default findCleanedVeraCommit;
