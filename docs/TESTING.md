# Testing

Run the smallest test that proves your change. One file takes seconds.

> Back to the [README](../README.md).

## Which command

| Your file is in | One file | Everything there |
|---|---|---|
| `frontend/src/` | `pnpm test:frontend Button.spec` (a path, or a name with a dot) | `pnpm test:frontend` |
| `backend/` | `pnpm test:backend tests/session.test.ts` | `pnpm nx test backend` |
| `libs/ui/` | `pnpm nx test ui <file name>` | `pnpm nx test ui` |
| `libs/core/` | `pnpm nx test core <file name>` | `pnpm nx test core` |
| `libs/common/` | `pnpm nx test common <file name>` | `pnpm nx test common` |
| `libs/api/` | `pnpm nx test api <file name>` | `pnpm nx test api` |
| `integration-tests/tests/` | `pnpm test:integration chat.spec.ts` (opens Chrome) | `pnpm test:integration playwright` |
| `integration-tests/tests-auth/` | — | `pnpm test:integration auth` |
| `integration-tests/test-api/` | — | `pnpm test:integration api` |
| `integration-tests/test-sync/` | — | `pnpm test:integration sync` |

- **Backend:** paths start inside `backend/` (`tests/health.test.ts`). `backend/…` paths find nothing, and bare names like `health` are rejected.
- **Libs:** a file name (`tryCatch`) or a path inside the lib (`src/execution/tryCatch`). `libs/…` paths find nothing.
- **Frontend:** a path or a name with a dot or slash (`Button.spec`). A bare word like `Button` is rejected.
- **Watch and debug:** `pnpm test:frontend watch <path>`, `pnpm test:backend watch <path>`, `pnpm test:backend debug <path>` (then attach VS Code).
- **All unit tests:** `pnpm test`.

## Unit tests

Unit tests use [Vitest](https://vitest.dev/guide/cli#options), with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro) for components; the [Vitest extension](https://marketplace.visualstudio.com/items?itemName=vitest.explorer) runs them from VS Code. They always use the defaults in `frontend/src/env.ts`: to test a flag, call `env.partialUpdate({ ALLOW_CHAT: false })`, which resets after each test. Backend tests run one file at a time.

### Writing tests (checked in review)

Full rules: **Test Authoring** in [AGENTS.md](../AGENTS.md) and [`.github/instructions/test-files.instructions.md`](../.github/instructions/test-files.instructions.md). In short:

- Test the real behaviour once rather than many variations.
- Mock only outside things (the Vonage SDK, browser APIs). For our own contexts, hooks and components, use `makeTestProvider`.
- Use `vi.mocked(...)`, not `as Mocked<...>`.
- No `toMatchSnapshot`, except Playwright screenshots.
- camelCase file names, next to the code.

## End-to-end tests

End-to-end tests use [Playwright](https://playwright.dev/), also runnable from its [VS Code extension](https://playwright.dev/docs/getting-started-vscode). They run real video sessions with a fake camera and microphone, so they're slower and sometimes flaky; CI retries them twice.

1. Put real Vonage credentials and `AUTH_ENABLED='false'` in `backend/.env`. With sign-in on, every page goes to the login screen.
2. Start the app yourself; Playwright reuses it. `pnpm start` serves a build, so restart it after frontend changes.

   ```bash
   pnpm start                          # terminal 1
   pnpm test:integration playwright    # terminal 2, or the VS Code extension
   ```

**Sign-in tests** (`pnpm test:integration auth`) start their own app. They need the values from the `auth-e2e` job in `.github/workflows/run-tests.yml` and an `AUTH_COOKIE_SECRET` from `pnpm generate:secret`, in your shell or in `integration-tests/auth/backend.env` (not committed). See [Authentication › Tests](./AUTHENTICATION.md#42-tests).

## Screenshot tests

The end-to-end tests also compare screenshots with [Playwright Visual Comparison](https://playwright.dev/docs/test-snapshots). They're the only snapshot tests allowed.

### Where they are

- `integration-tests/tests/visualComparisons.spec.ts` and `multiparty.spec.ts`, with one image per browser (Chrome, Firefox, Mobile Chrome) in the `-snapshots` folders next to them, e.g. `Landing-page-UI-test-1-firefox-darwin.png`.
- **Only Mac (`-darwin`) images are committed, and CI compares against them.** A test fails when more than **5%** of the pixels differ, and [each OS renders slightly differently](https://github.com/microsoft/playwright/issues/18240#issuecomment-1287546463), so make images on a Mac. On Linux, set `PLAYWRIGHT_SNAPSHOT_PLATFORM=darwin`, or new `-linux` images are written instead of compared. Never commit `-linux` or `-win32` images.
- Parts that change every run, like the app version, are hidden with `mask`. Hide anything your change adds that varies.

### Check

With the app running ([End-to-end tests](#end-to-end-tests), steps 1 and 2):

```bash
pnpm test:integration playwright                                          # all browsers
cd integration-tests && npx playwright test tests/visualComparisons.spec.ts --project=firefox
cd integration-tests && npx playwright show-report                        # old, new and diff
```

Decide whether a difference is on purpose before updating anything.

### Update

Only for intended changes, on a Mac (no CI job updates them):

```bash
pnpm test:integration update                                   # both screenshot files, all browsers
pnpm test:integration update tests/visualComparisons.spec.ts   # one file
```

Then run the check twice; if it doesn't pass both times, the screenshot is catching an animation or loading state. `git status integration-tests/` should list only `-darwin.png` files for the screens you changed; other screens point to fonts or an old build. In the pull request, say which screens changed and why. Theme or text changes can change many screenshots; update them in the same pull request.

### Add a new screenshot check

```ts
await expect(page).toHaveScreenshot({
  mask: [page.locator('[data-testid="app-version"]')],
  maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
});
```

Wait until the page is ready (fonts loaded, videos playing, no tooltips), run `pnpm test:integration update <your spec>`, and commit the images with the test. Add a new spec file to `VISUAL_COMPARISON_SPEC_FILES` in `scripts/testIntegration.ts`. Don't raise the 5% limit to pass; faint edge differences mean the image wasn't made on a Mac.

## What runs automatically

| When | What runs | Run it yourself with |
|---|---|---|
| Before a commit | type check, lint, formatting check | `pnpm nx run-many -t ts-check`, `pnpm lint`, `pnpm prettier . --check` (fix: `pnpm lint:fix`) |
| Before a push | all unit tests + `docs/DEPENDENCIES.md` check | `pnpm test`, `pnpm dependencies:check` |
| Pull request CI | unit tests for every project, end-to-end on Chrome, Firefox and Mobile Chrome, sign-in tests, `sync:upstream` tests, lint, types, formatting, file names, licences | same as above |

The push hook also runs the `libs/common` hash check. See [Vonage team](./VONAGE_TEAM.md#libscommon-hash-check). <!-- vonage-only -->

For one project: `pnpm nx run-many -t ts-check -p frontend` or `pnpm lint:fix frontend`.

To run the pull request CI in your own GitHub repository, add the repository variable `VIDEO_SERVICE_PROVIDER` (`vonage` or `opentok`) and the repository secrets `VONAGE_APP_ID` and `VONAGE_PRIVATE_KEY` (or `API_KEY` and `API_SECRET` for `opentok`), `SESSION_KEY_SECRET`, and `AUTH_COOKIE_SECRET` for the sign-in tests.

The commit and push checks are git hooks. Don't skip them with `--no-verify`; CI runs the same checks. When one fails:

- **Commit check:** `pnpm lint:fix` fixes most failures.
- **`docs/DEPENDENCIES.md does not match package.json`:** run `pnpm install` and `pnpm dependencies:update`, then commit `docs/DEPENDENCIES.md`.
- **`<package> is not installed`:** run `pnpm install`.

### Works locally, fails in CI

- **Screenshot test** → [Screenshot tests](#screenshot-tests).
- **Only Firefox or Mobile Chrome** → run `cd integration-tests && npx playwright test <spec> --project=firefox`.
- **`docs/DEPENDENCIES.md` check** → [What runs automatically](#what-runs-automatically).
- **End-to-end tests skipped on a fork** → expected; they need repo secrets.
