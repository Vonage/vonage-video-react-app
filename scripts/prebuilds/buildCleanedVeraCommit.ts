import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import applyPrebuildsManifest from './applyPrebuildsManifest';
import readPrebuildsManifest from './readPrebuildsManifest';
import runGit from './runGit';
import runGitOrFail from './runGitOrFail';
import { VERA_COMMIT_TRAILER } from './veraRepository';

/**
 * Checks out a VERA commit in a temporary folder, applies that commit's own prebuilds.json, and
 * commits the result on top of `parentCommit`. Your working tree is not touched. Returns the new
 * commit, which records the VERA commit in a `Vera-Commit` trailer.
 */
function buildCleanedVeraCommit({
  veraCommit,
  parentCommit,
}: {
  veraCommit: string;
  parentCommit: string | null;
}): string {
  const shortVeraCommit = veraCommit.slice(0, 7);
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'vera-'));

  try {
    runGitOrFail({
      args: ['worktree', 'add', '--quiet', '--detach', folder, veraCommit],
      failure: `Could not check out VERA ${shortVeraCommit}.`,
    });
    applyPrebuildsManifest({ folder, manifest: readPrebuildsManifest({ folder }) });
    runGitOrFail({
      args: ['-C', folder, 'add', '--all'],
      failure: 'Could not stage the VERA files.',
    });
    const tree = runGitOrFail({
      args: ['-C', folder, 'write-tree'],
      failure: 'Could not record the VERA files.',
    });
    const parentArgs = parentCommit === null ? [] : ['-p', parentCommit];

    return runGitOrFail({
      args: [
        'commit-tree',
        tree,
        ...parentArgs,
        '-m',
        `VERA ${shortVeraCommit} without the Vonage-only files`,
        '-m',
        `${VERA_COMMIT_TRAILER}: ${veraCommit}`,
      ],
      failure: `Could not commit VERA ${shortVeraCommit}.`,
    });
  } finally {
    runGit({ args: ['worktree', 'remove', '--force', folder] });
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

export default buildCleanedVeraCommit;
