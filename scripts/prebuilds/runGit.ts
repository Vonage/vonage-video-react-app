import { spawnSync } from 'node:child_process';

type RunGitResult = {
  isSuccess: boolean;
  output: string;
};

/**
 * Runs a git command in the current folder. With `isInteractive`, git writes straight to the
 * terminal (progress, conflict messages, commit errors) and `output` is empty. Throws when the
 * command is stopped with Ctrl+C.
 */
function runGit({
  args,
  isInteractive = false,
}: {
  args: string[];
  isInteractive?: boolean;
}): RunGitResult {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    stdio: isInteractive ? 'inherit' : 'pipe',
  });

  if (result.signal === 'SIGINT') throw new Error('Stopped with Ctrl+C.');

  return { isSuccess: result.status === 0, output: (result.stdout ?? '').trim() };
}

export default runGit;
