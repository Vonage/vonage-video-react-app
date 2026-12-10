import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { parse } from 'dotenv';

const VCR_CONFIG_FILE = 'vcr-dev.yml';
const BACKEND_ENV_FILE = 'backend/.env';
const APPLICATION_ID_LINE = /^\s*application-id:\s*['"]?([^'"#\s]*)/m;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const REQUIRED_VALUES_BY_PROVIDER: Record<string, string[]> = {
  vonage: ['VONAGE_APP_ID', 'VONAGE_PRIVATE_KEY'],
  opentok: ['OT_API_KEY', 'OT_API_SECRET'],
};

type VcrDeployProblems = {
  errors: string[];
  warnings: string[];
};

/**
 * Lists what would make `pnpm vcr:dev` fail or deploy a broken instance, before it starts the
 * build: the VCR CLI, the application ID in vcr-dev.yml, and the values backend/.env must hold.
 */
function findVcrDeployProblems(): VcrDeployProblems {
  const errors: string[] = [];
  const warnings: string[] = [];

  const isVcrCliInstalled = spawnSync('vcr', ['--version'], { stdio: 'ignore' }).status === 0;
  if (!isVcrCliInstalled) {
    errors.push('The VCR CLI is not installed or not on your PATH. See docs/DEPLOY_VCR.md.');
  }

  const vcrApplicationId = readVcrApplicationId({ errors });
  const backendEnv = readBackendEnv({ errors });

  if (backendEnv) {
    const provider = backendEnv.VIDEO_SERVICE_PROVIDER ?? '';
    const requiredValues = REQUIRED_VALUES_BY_PROVIDER[provider];

    if (!requiredValues) {
      errors.push(`${BACKEND_ENV_FILE}: set VIDEO_SERVICE_PROVIDER to 'vonage' or 'opentok'.`);
    }

    [...(requiredValues ?? []), 'SESSION_KEY_SECRET']
      .filter((name) => !backendEnv[name]?.trim())
      .forEach((name) => errors.push(`${BACKEND_ENV_FILE}: ${name} is empty.`));

    if (backendEnv.VCR_PORT !== undefined) {
      errors.push(`${BACKEND_ENV_FILE}: remove VCR_PORT. VCR sets it on the instance.`);
    }

    const isSameApplicationAsLocal =
      vcrApplicationId !== null && vcrApplicationId === backendEnv.VONAGE_APP_ID;
    if (isSameApplicationAsLocal) {
      warnings.push(
        `${VCR_CONFIG_FILE} uses the same application as ${BACKEND_ENV_FILE}. 'vcr app generate-keys' replaces that application's key; use a separate application for VCR.`
      );
    }
  }

  return { errors, warnings };
}

function readVcrApplicationId({ errors }: { errors: string[] }): string | null {
  if (!fs.existsSync(VCR_CONFIG_FILE)) {
    errors.push(`${VCR_CONFIG_FILE} not found. Create it: cp vcr.yml.example ${VCR_CONFIG_FILE}`);
    return null;
  }

  const applicationId =
    APPLICATION_ID_LINE.exec(fs.readFileSync(VCR_CONFIG_FILE, 'utf8'))?.[1] ?? '';

  if (applicationId.includes('${')) {
    errors.push(
      `${VCR_CONFIG_FILE}: replace the ${applicationId} placeholder in application-id with your VCR application ID.`
    );
    return null;
  }

  if (!UUID.test(applicationId)) {
    errors.push(
      `${VCR_CONFIG_FILE}: application-id must be your VCR application ID, for example 12345678-abcd-4ef0-9876-0123456789ab.`
    );
    return null;
  }

  return applicationId;
}

function readBackendEnv({ errors }: { errors: string[] }): Record<string, string> | null {
  if (!fs.existsSync(BACKEND_ENV_FILE)) {
    errors.push(`${BACKEND_ENV_FILE} not found. See docs/GETTING_STARTED.md.`);
    return null;
  }

  return parse(fs.readFileSync(BACKEND_ENV_FILE));
}

export default findVcrDeployProblems;
