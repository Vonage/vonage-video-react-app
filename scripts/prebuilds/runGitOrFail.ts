import runGit from './runGit';

/**
 * Runs a git command and returns its output, or throws `failure` when the command fails.
 */
function runGitOrFail({
  args,
  failure,
  isInteractive,
}: {
  args: string[];
  failure: string;
  isInteractive?: boolean;
}): string {
  const { isSuccess, output } = runGit({ args, isInteractive });
  if (!isSuccess) throw new Error(failure);

  return output;
}

export default runGitOrFail;
