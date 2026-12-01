# Code Style

This document covers the project's linting, formatting, naming conventions, and documentation generation setup.

## Linting and Auto-Formatting

The project uses **ESLint** and **Prettier** to enforce consistent code style. Prettier issues are surfaced through ESLint via `eslint-plugin-prettier`, so all style feedback appears in a single tool.

### Editor Setup

Install the VSCode ESLint extension:

- Extension ID: `dbaeumer.vscode-eslint`

You can configure VSCode to fix ESLint issues on save, or fix them manually using the command palette:

```
Cmd + Shift + P > "ESLint: Fix all auto-fixable problems"
```

### Terminal Commands

| Command | Description |
|---------|-------------|
| `pnpm lint` | Check for ESLint issues |
| `pnpm lint:fix` | Fix auto-fixable issues and run Prettier on all files |

## File Names

File names use `camelCase`. CI checks every `.ts` file added since `main` (`scripts/lintFileNames.sh`).

## Documentation Generation

The project uses [typedoc](https://typedoc.org/) to generate documentation from JSDoc comments in the source code.

| Command | Description |
|---------|-------------|
| `pnpm nx run frontend:docs` | Generate documentation |

Generated documents are output to the `frontend/docs` folder, which is not committed.

## AI assistants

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

---

## Related Documentation

- [Contributing](https://github.com/Vonage/vonage-video-react-app/blob/main/docs/CONTRIBUTING.md) — Contribution workflow and guidelines
