import runGit from './runGit';
import runGitOrFail from './runGitOrFail';
import { VERA_REPOSITORY_URL } from './veraRepository';

/**
 * Adds VERA as the `upstream` remote when it's missing. Stops when `upstream` points elsewhere,
 * so your own remotes are never changed.
 */
function ensureUpstreamRemote(): void {
  const { isSuccess, output: currentUrl } = runGit({
    args: ['config', '--get', 'remote.upstream.url'],
  });

  if (!isSuccess) {
    runGitOrFail({
      args: ['remote', 'add', 'upstream', VERA_REPOSITORY_URL],
      failure: `Could not add the upstream remote ${VERA_REPOSITORY_URL}.`,
    });
    return;
  }

  if (currentUrl !== VERA_REPOSITORY_URL) {
    throw new Error(
      `The 'upstream' remote points to ${currentUrl}, not ${VERA_REPOSITORY_URL}. Rename it with: git remote rename upstream <new-name>`
    );
  }
}

export default ensureUpstreamRemote;
