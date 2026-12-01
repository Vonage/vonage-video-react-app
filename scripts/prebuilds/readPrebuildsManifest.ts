import * as fs from 'node:fs';

export const PREBUILDS_MANIFEST_FILE = 'prebuilds.json';

export type PrebuildsManifest = {
  upstream: string;
  delete: string[];
  copy: { from: string; to: string }[];
  removeJsonKeys: { file: string; path: string[] }[];
  removeTaggedLines: string;
};

/**
 * Reads prebuilds.json from the current folder. Its shape is checked by `pnpm validate:config`
 * against specs/prebuilds.schema.json.
 */
function readPrebuildsManifest(): PrebuildsManifest {
  if (!fs.existsSync(PREBUILDS_MANIFEST_FILE)) {
    throw new Error(`${PREBUILDS_MANIFEST_FILE} not found. Run this from the project root.`);
  }

  return JSON.parse(fs.readFileSync(PREBUILDS_MANIFEST_FILE, 'utf8')) as PrebuildsManifest;
}

export default readPrebuildsManifest;
