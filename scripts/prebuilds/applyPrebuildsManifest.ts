import * as fs from 'node:fs';
import * as path from 'node:path';
import removeTaggedLines from './removeTaggedLines';
import type { PrebuildsManifest } from './readPrebuildsManifest';

/**
 * Applies prebuilds.json to a checkout of VERA the same way the dashboard does when it builds the
 * download: deletes the listed paths, writes the copies, removes the listed JSON keys, then removes
 * the tagged lines from every Markdown file. Paths and keys that are already gone are skipped.
 */
function applyPrebuildsManifest({
  folder,
  manifest,
}: {
  folder: string;
  manifest: PrebuildsManifest;
}): void {
  manifest.delete.forEach(function deletePath(entry) {
    fs.rmSync(path.join(folder, entry), { recursive: true, force: true });
  });

  manifest.copy.forEach(function copyFile({ from, to }) {
    const source = path.join(folder, from);
    const target = path.join(folder, to);
    if (!fs.existsSync(source)) return;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  });

  const files = new Set(manifest.removeJsonKeys.map(({ file }) => file));

  files.forEach(function removeKeysFromFile(file) {
    const filePath = path.join(folder, file);
    if (!fs.existsSync(filePath)) return;

    const original = fs.readFileSync(filePath, 'utf8');
    const json = JSON.parse(original) as Record<string, unknown>;

    manifest.removeJsonKeys
      .filter((entry) => entry.file === file)
      .forEach(({ path: keyPath }) => removeKeyPath({ json, keyPath }));

    const updated = `${JSON.stringify(json, null, 2)}\n`;
    if (updated !== original) fs.writeFileSync(filePath, updated);
  });

  removeTaggedLinesFromMarkdownFiles({ folder, tag: manifest.removeTaggedLines });
}

function removeKeyPath({ json, keyPath }: { json: Record<string, unknown>; keyPath: string[] }) {
  const parentPath = keyPath.slice(0, -1);
  const [key] = keyPath.slice(-1);

  const parent = parentPath.reduce<unknown>(function descend(node, segment) {
    if (typeof node !== 'object' || node === null) return undefined;
    return (node as Record<string, unknown>)[segment];
  }, json);

  if (typeof parent !== 'object' || parent === null) return;
  delete (parent as Record<string, unknown>)[key];
}

function removeTaggedLinesFromMarkdownFiles({ folder, tag }: { folder: string; tag: string }) {
  fs.readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.md') && !file.split(path.sep).includes('.git'))
    .map((file) => path.join(folder, file))
    .filter((filePath) => fs.lstatSync(filePath).isFile())
    .forEach(function removeTaggedLinesFromFile(filePath) {
      const original = fs.readFileSync(filePath, 'utf8');
      const updated = removeTaggedLines({ text: original, tag });
      if (updated !== original) fs.writeFileSync(filePath, updated);
    });
}

export default applyPrebuildsManifest;
