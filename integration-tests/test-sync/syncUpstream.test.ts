import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const REPOSITORY_ROOT = path.resolve(__dirname, '../..');
const TSX_PATH = path.join(REPOSITORY_ROOT, 'node_modules/.bin/tsx');
const MARKER = '<!-- vonage-only -->';
const VERA_REPOSITORY_URL = 'https://github.com/Vonage/vonage-video-react-app.git';
const VERA_BRANCH = 'vera';

type PrebuildsManifest = {
  delete: string[];
  copy: { from: string; to: string }[];
  removeJsonKeys: { file: string; path: string[] }[];
  removeTaggedLines: string;
};

const README_V1 = [
  '# App',
  '',
  'Intro',
  '',
  `## Contributing ${MARKER}`,
  '',
  `Team text ${MARKER}`,
  '',
  '## Use',
  '',
  'Run it',
  '',
].join('\n');

const MANIFEST_V1: PrebuildsManifest = {
  delete: ['prebuilds.json', 'TEAM.md'],
  copy: [{ from: 'vcr.yml.example', to: 'vcr-gha.yml' }],
  removeJsonKeys: [{ file: 'package.json', path: ['scripts', 'publish:package'] }],
  removeTaggedLines: MARKER,
};

type Sandbox = {
  veraFolder: string;
  copyFolder: string;
  env: NodeJS.ProcessEnv;
  envWithoutIdentity: NodeJS.ProcessEnv;
};

let workspace: string;
let sandbox: Sandbox;

beforeEach(function createSandbox() {
  workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-upstream-test-'));
  sandbox = makeSandbox(workspace);
  const firstVeraCommit = commitToVera({
    files: {
      'README.md': README_V1,
      'TEAM.md': 'team\n',
      'vcr.yml.example': 'name: example\n',
      'app.txt': 'code v1\n',
      'package.json': formatJson({ name: 'app', scripts: { dev: 'vite', 'publish:package': 'x' } }),
      'prebuilds.json': formatJson(MANIFEST_V1),
    },
    message: 'VERA 1',
  });
  createDownload(firstVeraCommit);
});

afterEach(function removeSandbox() {
  fs.rmSync(workspace, { recursive: true, force: true });
});

describe('pnpm sync:upstream', () => {
  it('connects a downloaded copy on the first run, without the Vonage-only files', () => {
    const result = runSync();

    expect(result.status).toBe(0);
    expect(git(sandbox.copyFolder, 'status', '--porcelain')).toBe('');
    expect(git(sandbox.copyFolder, 'log', '-1', '--format=%s')).toMatch(/^Start from VERA /);
    expect(git(sandbox.copyFolder, 'rev-parse', '--verify', VERA_BRANCH)).not.toBe('');
    expect(trackedFiles()).toEqual(
      expect.arrayContaining(['app-config.json', 'SOURCE_COMMIT.txt', 'vcr-gha.yml'])
    );
    expect(trackedFiles()).not.toContain('TEAM.md');
    expect(trackedFiles()).not.toContain('prebuilds.json');
    expect(readCopyFile('README.md')).not.toContain(MARKER);
    expect(readCopyFile('package.json')).not.toContain('publish:package');
  });

  it('stops before creating a repository when git has no name and email', () => {
    const result = runSync({ env: sandbox.envWithoutIdentity });

    expect(result.status).toBe(1);
    expect(result.output).toContain('Set your git name and email first');
    expect(fs.existsSync(path.join(sandbox.copyFolder, '.git'))).toBe(false);
  });

  it('removes the repository it created when the first run fails, so the next run connects', () => {
    const sourceCommit = readCopyFile('SOURCE_COMMIT.txt');
    writeCopyFile('SOURCE_COMMIT.txt', `${'a'.repeat(40)}\n`);

    const failedResult = runSync();

    expect(failedResult.status).toBe(1);
    expect(failedResult.output).toContain('The new git repository was removed');
    expect(fs.existsSync(path.join(sandbox.copyFolder, '.git'))).toBe(false);

    writeCopyFile('SOURCE_COMMIT.txt', sourceCommit);

    expect(runSync().status).toBe(0);
  });

  it('connects a copy that already has its own history without changing files or commits', () => {
    git(sandbox.copyFolder, 'init', '--quiet');
    git(sandbox.copyFolder, 'add', '--all');
    git(sandbox.copyFolder, 'commit', '--quiet', '-m', 'My first commit');
    writeCopyFile('app.txt', 'code v1\nmy line\n');
    git(sandbox.copyFolder, 'commit', '--quiet', '-am', 'My change');
    const treeBefore = git(sandbox.copyFolder, 'rev-parse', 'HEAD^{tree}');

    const result = runSync();

    expect(result.status).toBe(0);
    expect(git(sandbox.copyFolder, 'rev-parse', 'HEAD^{tree}')).toBe(treeBefore);
    expect(git(sandbox.copyFolder, 'log', '--format=%s')).toContain('My change');
    expect(git(sandbox.copyFolder, 'log', '-1', '--format=%s')).toMatch(/^Connect to VERA /);
  });

  it('does nothing in a VERA clone, which is not a downloaded copy', () => {
    const headBefore = git(sandbox.veraFolder, 'rev-parse', 'HEAD');

    const result = runSync({ folder: sandbox.veraFolder });

    expect(result.status).toBe(0);
    expect(result.output).toContain('Nothing to sync');
    expect(git(sandbox.veraFolder, 'rev-parse', 'HEAD')).toBe(headBefore);
    expect(git(sandbox.veraFolder, 'branch', '--list', VERA_BRANCH)).toBe('');
    expect(git(sandbox.veraFolder, 'remote')).toBe('');
  });

  it('merges VERA changes with the user changes and keeps the Vonage-only files out', () => {
    expect(runSync().status).toBe(0);
    writeCopyFile('README.md', `${readCopyFile('README.md')}My note\n`);
    writeCopyFile('TEAM.md', 'my own team file\n');
    git(sandbox.copyFolder, 'add', '--all');
    git(sandbox.copyFolder, 'commit', '--quiet', '-m', 'My changes');
    commitToVera({
      files: {
        'README.md': README_V1.replace('Intro', 'Intro v2').replace('Team text', 'Team text v2'),
        'TEAM.md': 'team v2\n',
        'LATER.md': 'later\n',
        'app.txt': 'code v2\n',
        'prebuilds.json': formatJson({
          ...MANIFEST_V1,
          delete: [...MANIFEST_V1.delete, 'LATER.md'],
        }),
      },
      message: 'VERA 2',
    });

    const result = runSync();

    expect(result.status).toBe(0);
    expect(readCopyFile('README.md')).toContain('Intro v2');
    expect(readCopyFile('README.md')).toContain('My note');
    expect(readCopyFile('README.md')).not.toContain(MARKER);
    expect(readCopyFile('TEAM.md')).toBe('my own team file\n');
    expect(readCopyFile('app.txt')).toBe('code v2\n');
    expect(trackedFiles()).not.toContain('LATER.md');
    expect(trackedFiles()).not.toContain('prebuilds.json');
    expect(git(sandbox.copyFolder, 'status', '--porcelain')).toBe('');
  });

  it('leaves a conflict for the user instead of overwriting their file', () => {
    expect(runSync().status).toBe(0);
    writeCopyFile('vcr-gha.yml', 'name: my-deploy\n');
    git(sandbox.copyFolder, 'commit', '--quiet', '-am', 'My deploy name');
    commitToVera({ files: { 'vcr.yml.example': 'name: example-v2\n' }, message: 'VERA 2' });

    const result = runSync();

    expect(result.status).toBe(1);
    expect(result.output).toContain('Resolve the conflicts');
    expect(git(sandbox.copyFolder, 'diff', '--name-only', '--diff-filter=U')).toBe('vcr-gha.yml');
  });

  it('stops without changing the branch or the repository when the merge cannot start', () => {
    expect(runSync().status).toBe(0);
    commitToVera({ files: { 'app.txt': 'code v2\n' }, message: 'VERA 2' });
    const headBefore = git(sandbox.copyFolder, 'rev-parse', 'HEAD');
    fs.writeFileSync(path.join(sandbox.copyFolder, '.git/index.lock'), '');

    const result = runSync();

    expect(result.status).toBe(1);
    expect(result.output).toContain('Could not merge VERA');
    expect(git(sandbox.copyFolder, 'rev-parse', 'HEAD')).toBe(headBefore);
    expect(fs.existsSync(path.join(sandbox.copyFolder, '.git/HEAD'))).toBe(true);
  });
});

function makeSandbox(folder: string): Sandbox {
  const veraFolder = path.join(folder, 'vera');
  const copyFolder = path.join(folder, 'copy');
  const configPath = path.join(folder, 'gitconfig');
  const configWithoutIdentityPath = path.join(folder, 'gitconfig-without-identity');
  const sharedConfig = [
    '[init]',
    '  defaultBranch = main',
    '[commit]',
    '  gpgsign = false',
    `[url "${veraFolder}"]`,
    `  insteadOf = ${VERA_REPOSITORY_URL}`,
    '',
  ].join('\n');

  fs.mkdirSync(veraFolder);
  fs.mkdirSync(copyFolder);
  fs.writeFileSync(
    configPath,
    `[user]\n  name = Sync Test\n  email = sync@test.local\n${sharedConfig}`
  );
  fs.writeFileSync(configWithoutIdentityPath, sharedConfig);

  const baseEnv = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', NODE_OPTIONS: '' };
  const env = { ...baseEnv, GIT_CONFIG_GLOBAL: configPath };
  spawnSync('git', ['-C', veraFolder, 'init', '--quiet'], { env });

  return {
    veraFolder,
    copyFolder,
    env,
    envWithoutIdentity: { ...baseEnv, GIT_CONFIG_GLOBAL: configWithoutIdentityPath },
  };
}

function commitToVera({ files, message }: { files: Record<string, string>; message: string }) {
  fs.mkdirSync(path.join(sandbox.veraFolder, 'scripts'), { recursive: true });
  fs.cpSync(
    path.join(REPOSITORY_ROOT, 'scripts/prebuilds'),
    path.join(sandbox.veraFolder, 'scripts/prebuilds'),
    {
      recursive: true,
    }
  );
  fs.copyFileSync(
    path.join(REPOSITORY_ROOT, 'scripts/syncUpstream.ts'),
    path.join(sandbox.veraFolder, 'scripts/syncUpstream.ts')
  );
  Object.entries(files).forEach(function writeVeraFile([file, content]) {
    fs.writeFileSync(path.join(sandbox.veraFolder, file), content);
  });
  git(sandbox.veraFolder, 'add', '--all');
  git(sandbox.veraFolder, 'commit', '--quiet', '-m', message);

  return git(sandbox.veraFolder, 'rev-parse', 'HEAD');
}

function createDownload(veraCommit: string) {
  const archive = spawnSync(
    'git',
    ['-C', sandbox.veraFolder, 'archive', '--format=tar', veraCommit],
    {
      env: sandbox.env,
    }
  );
  spawnSync('tar', ['-x', '-C', sandbox.copyFolder], { input: archive.stdout });
  const cleanupScriptPath = path.join(workspace, 'createDownload.ts');
  const applyScriptPath = path.join(
    sandbox.veraFolder,
    'scripts/prebuilds/applyPrebuildsManifest.ts'
  );
  fs.writeFileSync(
    cleanupScriptPath,
    [
      "import * as fs from 'node:fs';",
      `import applyPrebuildsManifest from ${JSON.stringify(applyScriptPath)};`,
      `const folder = ${JSON.stringify(sandbox.copyFolder)};`,
      "const manifest = JSON.parse(fs.readFileSync(`${folder}/prebuilds.json`, 'utf8'));",
      'applyPrebuildsManifest({ folder, manifest });',
    ].join('\n')
  );
  spawnSync(TSX_PATH, [cleanupScriptPath], { env: sandbox.env });
  writeCopyFile('app-config.json', formatJson({ brand: 'mine' }));
  writeCopyFile('SOURCE_COMMIT.txt', `${veraCommit}\n`);
}

function runSync({
  env = sandbox.env,
  folder = sandbox.copyFolder,
}: { env?: NodeJS.ProcessEnv; folder?: string } = {}) {
  const result = spawnSync(TSX_PATH, ['scripts/syncUpstream.ts'], {
    cwd: folder,
    env,
    encoding: 'utf8',
  });

  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

function git(folder: string, ...args: string[]): string {
  const result = spawnSync('git', ['-C', folder, ...args], { encoding: 'utf8', env: sandbox.env });

  if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);

  return result.stdout.trim();
}

function trackedFiles(): string[] {
  return git(sandbox.copyFolder, 'ls-files').split('\n');
}

function readCopyFile(file: string): string {
  return fs.readFileSync(path.join(sandbox.copyFolder, file), 'utf8');
}

function writeCopyFile(file: string, content: string) {
  fs.writeFileSync(path.join(sandbox.copyFolder, file), content);
}

function formatJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}
