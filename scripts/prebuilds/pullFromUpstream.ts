import applyPrebuildsManifest from './applyPrebuildsManifest';
import isDeletedPath from './isDeletedPath';
import mergeWithoutTaggedLines from './mergeWithoutTaggedLines';
import runGit from './runGit';
import type { PrebuildsManifest } from './readPrebuildsManifest';

/**
 * Merges an upstream branch, tag or commit into the current branch, then applies prebuilds.json
 * again so files and lines removed from the download stay removed. Conflicts on removed files are
 * resolved by keeping them removed, on copied files by writing the copy again, and in Markdown
 * files by merging again without the tagged lines; any other conflict is left for you to resolve.
 */
function pullFromUpstream({ manifest, ref }: { manifest: PrebuildsManifest; ref: string }): void {
  const hasUpstreamRemote = runGit({ args: ['remote'] })
    .output.split('\n')
    .includes('upstream');
  if (!hasUpstreamRemote) {
    throw new Error(
      `This folder is a git repository without an 'upstream' remote. Add it with: git remote add upstream ${manifest.upstream}`
    );
  }

  const hasUncommittedChanges = runGit({ args: ['status', '--porcelain'] }).output !== '';
  if (hasUncommittedChanges) {
    throw new Error('You have uncommitted changes. Commit or stash them, then run this again.');
  }

  console.log(`\n📥 Fetching ${manifest.upstream}...\n`);
  if (!runGit({ args: ['fetch', 'upstream', '--tags'], isInteractive: true }).isSuccess) {
    throw new Error(`Could not fetch ${manifest.upstream}. Check your network connection.`);
  }

  const target = [`upstream/${ref}`, ref].find(
    (candidate) =>
      runGit({ args: ['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`] }).isSuccess
  );
  if (!target) throw new Error(`'${ref}' is not a branch, tag or commit in ${manifest.upstream}.`);

  console.log(`\n🔀 Merging ${target}...\n`);
  const isMerged = runGit({ args: ['merge', '--no-edit', target], isInteractive: true }).isSuccess;

  if (!isMerged) {
    const conflictedFiles = runGit({ args: ['diff', '--name-only', '--diff-filter=U'] })
      .output.split('\n')
      .filter(Boolean);
    const copyTargets = new Set(manifest.copy.map(({ to }) => to));

    const unresolvedFiles = conflictedFiles.filter(function resolveConflict(relativePath) {
      if (isDeletedPath({ manifest, relativePath })) {
        runGit({ args: ['rm', '--quiet', '--force', '--', relativePath] });
        console.log(`  • ${relativePath}: kept removed (listed in prebuilds.json)`);
        return false;
      }
      if (copyTargets.has(relativePath)) {
        console.log(`  • ${relativePath}: written again from prebuilds.json`);
        return false;
      }
      const isMergedWithoutTaggedLines =
        relativePath.endsWith('.md') &&
        mergeWithoutTaggedLines({ relativePath, tag: manifest.removeTaggedLines });
      if (isMergedWithoutTaggedLines) {
        console.log(`  • ${relativePath}: merged without the ${manifest.removeTaggedLines} lines`);
        return false;
      }
      return true;
    });

    if (unresolvedFiles.length > 0) {
      console.error('\n⚠️  Resolve these conflicts, then `git add` them and `git commit`:\n');
      unresolvedFiles.forEach((file) => console.error(`  • ${file}`));
      console.error('\nThen run `pnpm sync:upstream` again to apply prebuilds.json.\n');
      process.exit(1);
    }
  }

  applyPrebuildsManifest(manifest);

  const hasManifestChanges = runGit({ args: ['status', '--porcelain'] }).output !== '';
  if (hasManifestChanges || !isMerged) {
    runGit({ args: ['add', '--all'] });
    const message = isMerged ? `Apply prebuilds.json after merging ${target}` : undefined;
    const commitArgs = message
      ? ['commit', '--quiet', '-m', message]
      : ['commit', '--quiet', '--no-edit'];
    if (!runGit({ args: commitArgs, isInteractive: true }).isSuccess) {
      throw new Error('Could not commit the update.');
    }
  }

  console.log(
    `\n✅ Up to date with ${target}. Run \`pnpm install\` in case dependencies changed.\n`
  );
}

export default pullFromUpstream;
