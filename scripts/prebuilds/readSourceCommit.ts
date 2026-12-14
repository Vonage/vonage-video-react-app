import * as fs from 'node:fs';

export const SOURCE_COMMIT_FILE = 'SOURCE_COMMIT.txt';
const FULL_SHA = /^[0-9a-f]{40}$/i;

/**
 * Reads the VERA commit the dashboard built this download from.
 */
function readSourceCommit(): string {
  const sourceCommit = fs.existsSync(SOURCE_COMMIT_FILE)
    ? fs.readFileSync(SOURCE_COMMIT_FILE, 'utf8').trim()
    : '';

  if (!FULL_SHA.test(sourceCommit)) {
    throw new Error(
      `${SOURCE_COMMIT_FILE} is missing or doesn't hold a commit, so the VERA commit this copy was made from is unknown.`
    );
  }

  return sourceCommit;
}

export default readSourceCommit;
