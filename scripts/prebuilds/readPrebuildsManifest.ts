import * as fs from 'node:fs';
import * as path from 'node:path';

export const PREBUILDS_MANIFEST_FILE = 'prebuilds.json';

export type PrebuildsManifest = {
  delete: string[];
  copy: { from: string; to: string }[];
  removeJsonKeys: { file: string; path: string[] }[];
  removeTaggedLines: string;
};

/**
 * Reads prebuilds.json from a checkout of VERA. Its shape is checked by `pnpm validate:config`
 * against specs/prebuilds.schema.json.
 */
function readPrebuildsManifest({ folder }: { folder: string }): PrebuildsManifest {
  const manifestPath = path.join(folder, PREBUILDS_MANIFEST_FILE);

  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `This VERA version has no ${PREBUILDS_MANIFEST_FILE}, so it can't be merged. Choose a newer release.`
    );
  }

  return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as PrebuildsManifest;
}

export default readPrebuildsManifest;
