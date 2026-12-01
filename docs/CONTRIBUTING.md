# Contributing to Vonage Video React App

## Welcome to Contributors
Thank you for your interest in contributing to our open source reference application! We're excited to have you join our community and help improve this project.

## Before you start — what gets accepted
To set expectations clearly, contributions are accepted when they:
- Address a discussed and approved issue for anything beyond a bug fix
- Are scoped small, with one concern per PR, split across multiple PRs if the feature is large
- Pass CI checks: tests, coverage on new code, and complexity thresholds
- Are architecturally coherent with the existing codebase
- Come from a contributor who can explain and maintain what they submitted

Contributions are declined or returned when they arrive as large undiscussed diffs, skip the issue-first step, bundle multiple unrelated changes, or cannot be explained by the contributor.

## Agent instructions and symlinks

The coding conventions live in `AGENTS.md` at the repository root. `CLAUDE.md`, `GEMINI.md`,
`.cursorrules`, `.windsurfrules` and `.github/copilot-instructions.md` are symlinks to it, so every
assistant reads the same rules. The task guides are [Agent Skills](https://agentskills.io/specification)
in `.agents/skills/`, and `.claude/skills` and `.kiro/skills` are symlinks to that folder.

Git only checks symlinks out as links when `core.symlinks` is enabled, which on Windows also
requires Developer Mode. Without it, each of those paths is checked out as a small text file whose
contents are the target path, and an assistant reading one silently gets no rules at all, with no
error. If you work on Windows, confirm with:

```sh
git config --get core.symlinks
readlink AGENTS.md
```

`AGENTS.md` is a regular file and should print nothing for `readlink`; `readlink CLAUDE.md` and
`readlink .claude/skills` should each print their target.

## Getting Started
Before you begin, please review the following:
- Read our [Code of Conduct](../CODE_OF_CONDUCT.md) to understand our community standards.
- Check the [README.md](../README.md) for an overview of the project, and [Getting Started](./GETTING_STARTED.md) for the setup instructions.
- Browse the [open issues](https://github.com/Vonage/vonage-video-react-app/issues) to see what needs attention.

## Contributing

### Opening an Issue — Bug Reports or Feature Requests
We always welcome feedback. If you've seen something that isn't quite right or you have a suggestion for a new feature, please go ahead and open an issue. Select the appropriate template and include as much information as you have. It really helps.

When opening an issue for a feature request or non-trivial change, please include:
- Problem: What are you trying to solve?
- Proposed solution: How do you plan to approach it?
- Alternatives considered: What other options did you evaluate and why did you rule them out?
- Architectural impact: Does this affect existing layers, patterns, or contracts in the codebase?

### Making a Code Change
Pull requests submitted without a linked issue or prior discussion may be labeled as Proof of Concept (PoC) and held until the proposal has been discussed and prioritized with the product team.

PRs should be kept small and focused. Only minor bug fixes submitted without prior discussion are likely to be considered for review.

When you're ready to start coding, fork this repository to your own GitHub account and make your changes in a new branch based on `develop`. Once you're happy, open a pull request to merge into `develop` and explain what the change is and why you think we should include it.

#### Pull Request Checklist
Before marking your PR as ready for review, please verify:
- [ ] A linked issue exists and has been discussed
- [ ] The change is scoped as small as reasonably possible
- [ ] New or updated logic is covered by tests
- [ ] No new dependencies have been introduced without prior discussion
- [ ] You can explain the change and are prepared to maintain it going forward

#### Review Expectations by PR Size
We apply different levels of scrutiny depending on scope:

| PR type | Criteria | Review process |
| --- | --- | --- |
| Small / focused | Single concern, one layer affected, minimal diff | Lightweight review, 1 approval |
| Large / cross-cutting | Multiple layers, significant new logic, new dependencies | In-depth review required; design discussion in the issue beforehand is strongly recommended |

If you're unsure which category your PR falls into, err on the side of opening an issue first.

#### Splitting large features into smaller PRs
Features that span multiple layers or require significant new logic must be broken down into a sequence of small, independently reviewable PRs. Each PR in the sequence should:
- Represent a single coherent unit of work: a layer, a component, or a well-defined step
- Be understandable on its own, without the reviewer needing the full feature context
- Reference the parent issue and indicate its position in the sequence, for example `[1/3] Add data model` or `[2/3] Add service layer`

A PR that bundles an entire feature in a single large diff will be returned with a request to split it, regardless of code quality. If you're unsure how to break a feature down, propose the sequence in the issue. Maintainers will help before you write any code.

#### How we think about task and PR decomposition
When splitting a feature, apply these principles:
- Verb + noun naming. Every PR title should describe the work, not the intent.
	- `Implement password reset API endpoint`
	- `Add email confirmation screen`
	- Avoid vague titles such as `Work on login` or `Backend stuff`
- Vertical slicing over layer slicing. Prefer PRs that deliver a working slice of behavior end to end, rather than PRs that own an entire technical layer.
	- `Fetch user profile data from API`, then `Display user profile data in UI`
	- Avoid `Do all the frontend` or `Do all the backend`
- Sizing. Each PR should represent roughly 4 to 16 hours of work. If a PR would likely take longer than two days, split it further.
- Cover all work types. A feature is not done when the code is done. Consider whether your sequence of PRs includes design, development, testing, and documentation when relevant.
- Current scope only. Break down the story at hand. Do not speculate or plan ahead for future iterations in the same PR sequence.

### Responsibility and AI-Assisted Contributions
You are welcome to use AI coding tools such as Copilot, Cursor, or Claude to help write code. However, the contributor is responsible for understanding and being able to explain every line of code submitted, regardless of how it was generated.

Once a contribution is merged, ongoing maintenance of that code becomes the responsibility of the project maintainers. This is precisely why we hold contributions to a high standard: we need to be confident we can own, extend, and debug what gets merged.

This means:
- Do not submit code you cannot explain or defend in a review
- AI-generated code is held to the same quality and architectural standards as hand-written code
- Reviewers may ask questions about any part of a PR; not being the original author is not an accepted reason for not knowing the answer

This is not a policy against AI tools. It is a policy for contributor accountability.

### Pull Request Activity and Abandonment
Please keep your pull request active once opened. If maintainers request changes, clarification, or additional context, respond within a reasonable time and keep the discussion moving.

We may close pull requests that appear abandoned, especially when they have unresolved review feedback, failing checks, or no contributor response for an extended period. Closed pull requests can be reopened later when the contributor is ready to continue and the branch is brought back into a reviewable state.

### Branching
Our `main` branch is the evergreen source of truth for the Vonage Video React Reference App. All new development should be done in the `develop` branch. Contributions should be made by branching off `develop`, and pull requests should be submitted against `develop`. Periodically, `develop` will be merged into `main` as a batch.

Internally, we use Jira for issue tracking. Internal branches use the format `DEVELOPERNAME/TICKETNUMBER-SHORTDESCRIPTION`, for example `alicesmith/VIDSOL-123-fix-broken-icon`. If you'd like to contribute a pull request from your fork, please use a descriptive branch name, for example `fix-broken-icon`. Pull request titles must start with the ticket key, a colon and one space, for example `VIDSOL-123: Fix broken icon`; CI checks this.

Releases are tagged `vMAJOR.MINOR.PATCH`, for example `v1.7.1`. We follow [Semantic Versioning](https://semver.org/).

The team's CI and shared deployments are described in [Vonage CI](./VONAGE_CI.md).

### Git hooks

- Before each **commit**, the hook checks types, lint and formatting. Fix most problems with `pnpm lint:fix`.
- Before each **push**, it runs all unit tests, the `libs/common` hash check and the `docs/DEPENDENCIES.md` check.
- Don't skip them with `--no-verify`; CI runs the same checks.
- The hooks still call `yarn` internally, so install yarn until they are switched to pnpm.
- **Push fails with `video-reference-apps-common hash check failed`:** you changed `libs/common`. Merge the latest `origin/develop`, run `pnpm nx run common:hash:update`, and commit `libs/common/manifest.json`.
- **Push fails with `docs/DEPENDENCIES.md does not match package.json`:** you added, removed or upgraded a root dependency. Run `pnpm install`, then `pnpm dependencies:update`, and commit `docs/DEPENDENCIES.md`.

### Package manager

Dependencies are installed with **pnpm**, and `pnpm-lock.yaml` is the only lockfile in the repository. Installing is covered in [Getting Started](./GETTING_STARTED.md#1-install-the-tools).

pnpm links dependencies from a shared store instead of copying them, which is substantially faster than yarn on this dependency tree.

pnpm 12 or newer is required, and the install is blocked below that. Earlier versions do not set the executable bit on package binaries, which makes `yarn prettier` and `yarn quality-check` fail with "Permission denied". Avoid `corepack enable` for this repository, since corepack currently ships pnpm 11.

#### Still want to use yarn?

You can, for running scripts. Only installing is pnpm-only.

Once dependencies are installed with pnpm, yarn works as a task runner exactly as before:

```bash
yarn dev
yarn test:frontend
yarn nx run-many -t build
```

`yarn run` does not read the lockfile, so the absence of `yarn.lock` makes no difference to it. Installing is the exception: `yarn install` and `npm install` stop with a message pointing here, because a second lockfile would drift from `pnpm-lock.yaml`.

If a [corepack](https://nodejs.org/api/corepack.html)-managed yarn refuses to run a script because `packageManager` is set to pnpm, run it with pnpm instead (`pnpm dev`), or use a globally installed yarn.

#### Upgrading an existing checkout

If you already had the project installed with yarn, the scripts detect it and tell you. Running `yarn dev` prints a notice that installs moved to pnpm, and offers to run `pnpm install` for you. Accept it, or run `pnpm install` yourself. Nothing else about your workflow changes.

#### Going back to yarn entirely

If the project ever needs to return to yarn as its package manager:

```bash
yarn migrate:yarn          # prints what it will do
yarn migrate:yarn --yes    # applies it
```

This restores `resolutions` in `package.json` from the pnpm overrides, resets `packageManager`, removes the install guard, deletes `pnpm-lock.yaml` and `pnpm-workspace.yaml`, and runs `yarn install` to generate a fresh `yarn.lock`.

Two caveats. The generated `yarn.lock` will not match the pnpm versions exactly, because yarn re-resolves the tree; direct dependencies are almost all pinned, so the drift is limited to transitive ones. And the CI workflows, git hooks and `vcrBuild.sh` still invoke pnpm: the script lists them on completion so they can be reverted from git history.
