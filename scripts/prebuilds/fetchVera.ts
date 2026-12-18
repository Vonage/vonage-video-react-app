import ensureUpstreamRemote from './ensureUpstreamRemote';
import runGitOrFail from './runGitOrFail';
import { VERA_REPOSITORY_URL } from './veraRepository';

/**
 * Fetches VERA's branches and tags into the `upstream` remote, adding the remote when it's missing.
 */
function fetchVera(): void {
  ensureUpstreamRemote();

  console.log(`\n📥 Fetching ${VERA_REPOSITORY_URL}...\n`);
  runGitOrFail({
    args: ['fetch', 'upstream', '--tags'],
    isInteractive: true,
    failure: `Could not fetch ${VERA_REPOSITORY_URL}. Check your network connection.`,
  });
}

export default fetchVera;
