import type { PrebuildsManifest } from './readPrebuildsManifest';

/**
 * Whether a repository-relative path is left out of the download: an exact file in `delete`, or
 * anything under a folder entry (one ending in '/').
 */
function isDeletedPath({
  manifest,
  relativePath,
}: {
  manifest: PrebuildsManifest;
  relativePath: string;
}): boolean {
  return manifest.delete.some(function matchesEntry(entry) {
    if (entry.endsWith('/')) return relativePath.startsWith(entry);
    return relativePath === entry;
  });
}

export default isDeletedPath;
