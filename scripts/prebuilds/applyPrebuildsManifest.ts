import * as fs from 'node:fs';
import * as path from 'node:path';
import removeTaggedLines from './removeTaggedLines';
import runGit from './runGit';
import type { PrebuildsManifest } from './readPrebuildsManifest';

/**
 * Applies prebuilds.json to the current folder the same way the dashboard does when it builds the
 * download: deletes the listed paths, writes the copies, removes the listed JSON keys, then removes
 * the tagged lines from every Markdown file. Paths and keys that are already gone are skipped.
 */
function applyPrebuildsManifest(manifest: PrebuildsManifest): void {
  manifest.delete.forEach(function deletePath(entry) {
    fs.rmSync(entry, { recursive: true, force: true });
  });

  manifest.copy.forEach(function copyFile({ from, to }) {
    if (!fs.existsSync(from)) return;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  });

  const files = new Set(manifest.removeJsonKeys.map(({ file }) => file));

  files.forEach(function removeKeysFromFile(file) {
    if (!fs.existsSync(file)) return;

    const original = fs.readFileSync(file, 'utf8');
    const json = JSON.parse(original) as Record<string, unknown>;

    manifest.removeJsonKeys
      .filter((entry) => entry.file === file)
      .forEach(({ path: keyPath }) => removeKeyPath({ json, keyPath }));

    const updated = `${JSON.stringify(json, null, 2)}\n`;
    if (updated !== original) fs.writeFileSync(file, updated);
  });

  removeTaggedLinesFromMarkdownFiles(manifest.removeTaggedLines);
}

function removeKeyPath({ json, keyPath }: { json: Record<string, unknown>; keyPath: string[] }) {
  const parentPath = keyPath.slice(0, -1);
  const key = keyPath[keyPath.length - 1];

  const parent = parentPath.reduce<unknown>(function descend(node, segment) {
    if (typeof node !== 'object' || node === null) return undefined;
    return (node as Record<string, unknown>)[segment];
  }, json);

  if (typeof parent !== 'object' || parent === null) return;
  delete (parent as Record<string, unknown>)[key];
}

function removeTaggedLinesFromMarkdownFiles(tag: string) {
  const markdownFiles = runGit({
    args: ['ls-files', '--cached', '--others', '--exclude-standard', '--', '*.md'],
  })
    .output.split('\n')
    .filter((file) => file !== '' && fs.existsSync(file));
  new Set(markdownFiles).forEach(function removeTaggedLinesFromFile(file) {
    const original = fs.readFileSync(file, 'utf8');
    const updated = removeTaggedLines({ text: original, tag });
    if (updated !== original) fs.writeFileSync(file, updated);
  });
}

export default applyPrebuildsManifest;
