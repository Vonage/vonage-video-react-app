import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import removeTaggedLines from './removeTaggedLines';
import runGit from './runGit';

/**
 * Resolves a merge conflict in a Markdown file by merging it again with the tagged lines removed
 * from the common ancestor and from the incoming version, so your own edits stay. Returns whether
 * the file merged cleanly; when it didn't, the conflict is left as it was.
 */
function mergeWithoutTaggedLines({
  relativePath,
  tag,
}: {
  relativePath: string;
  tag: string;
}): boolean {
  const [ancestor, current, incoming] = [1, 2, 3].map((stage) =>
    readStagedFile({ relativePath, stage })
  );
  if (ancestor === null || current === null || incoming === null) return false;

  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-upstream-'));
  const ancestorFile = path.join(folder, 'ancestor');
  const currentFile = path.join(folder, 'current');
  const incomingFile = path.join(folder, 'incoming');
  fs.writeFileSync(ancestorFile, removeTaggedLines({ text: ancestor, tag }));
  fs.writeFileSync(currentFile, current);
  fs.writeFileSync(incomingFile, removeTaggedLines({ text: incoming, tag }));
  const merge = spawnSync('git', ['merge-file', '-p', currentFile, ancestorFile, incomingFile], {
    encoding: 'utf8',
  });
  fs.rmSync(folder, { recursive: true, force: true });
  if (merge.status !== 0) return false;

  fs.writeFileSync(relativePath, merge.stdout);
  return runGit({ args: ['add', '--', relativePath] }).isSuccess;
}

function readStagedFile({ relativePath, stage }: { relativePath: string; stage: number }) {
  const result = spawnSync('git', ['show', `:${stage}:${relativePath}`], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout : null;
}

export default mergeWithoutTaggedLines;
