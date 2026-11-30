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

- **Backend:** give the path **from inside `backend/`** (`tests/health.test.ts`). A path starting with `backend/` finds no tests, and a bare name like `health` is rejected.
- **Libs:** a file name (`tryCatch`) or a path from inside the lib (`src/execution/tryCatch`) both work. A path starting with `libs/…` finds no tests.
- **Frontend:** give a path or a name containing a dot or a slash (`Button.spec`, `src/components/Button`). A bare word like `Button` is rejected as an unknown mode.
- **Watch mode and debugging:** `pnpm test:frontend watch <path>`, `pnpm test:backend watch <path>`, `pnpm test:backend debug <path>` (then attach VS Code).
- **All unit tests at once:** `pnpm test`.

## Unit tests

Frontend, backend and library tests use [Vitest](https://vitest.dev/), with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro) for components. The [Vitest VS Code extension](https://marketplace.visualstudio.com/items?itemName=vitest.explorer) runs them from the editor. For additional CLI options, see the [Vitest docs](https://vitest.dev/guide/cli#options).

- **Unit tests ignore your settings.** They always use the defaults in `frontend/src/env.ts`. To test a flag, call `env.partialUpdate({ ALLOW_CHAT: false })` in the test; it resets after each test.
- **Backend tests** run one file at a time and use Vitest (not Jest any more): `vi.fn()`, `vi.mock()`.

### Writing tests (checked in review)

Full rules: the **Test Authoring** section of [AGENTS.md](../AGENTS.md) and [`.github/instructions/test-files.instructions.md`](../.github/instructions/test-files.instructions.md). In short:

- Don't over-test. One good test of the real behaviour beats many small variations.
- Only mock outside things (the Vonage SDK, browser APIs). Don't mock our own contexts, hooks or components; use `makeTestProvider`.
- Use `vi.mocked(...)`. Casting with `as Mocked<...>` is not allowed.
- No `toMatchSnapshot`. The only exception is Playwright screenshots.
- File names are camelCase. Put tests next to the code.

## End-to-end tests

End-to-end tests use [Playwright](https://playwright.dev/). The [Playwright VS Code extension](https://playwright.dev/docs/getting-started-vscode) runs them from the editor.

1. **Use real Vonage credentials** in `backend/.env` and set `AUTH_ENABLED='false'` there. Otherwise every page goes to the login screen and the tests fail.
2. **Start the app yourself** in another terminal. Playwright reuses it, and its own auto-start still calls yarn. `pnpm start` serves a build, so restart it after changing frontend code.

   ```bash
   # In one terminal
   pnpm start

   # In another terminal, or from the VS Code extension
   pnpm test:integration playwright
   ```

- **Sign-in tests** (`pnpm test:integration auth`) need the sign-in settings in your shell or in `integration-tests/auth/backend.env` (not committed). Copy the values from the `auth-e2e` job in `.github/workflows/run-tests.yml` and add an `AUTH_COOKIE_SECRET` from `pnpm generate:secret`. This suite always starts its own app and still does that with yarn. See [Authentication › Tests](./AUTHENTICATION.md#42-tests).
- End-to-end tests use real video sessions with a fake camera and microphone. They're slower and sometimes flaky; CI retries them twice.
- **Fails only in Firefox or Mobile Chrome?** You probably only ran Chrome. Try `cd integration-tests && npx playwright test <spec> --project=firefox`.

## Screenshot tests

The end-to-end suite also compares screenshots, using [Playwright Visual Comparison](https://playwright.dev/docs/test-snapshots). Running the end-to-end tests runs them too. They are the only snapshot-style tests allowed in this repo.

### Where they are

- Tests with screenshots: `integration-tests/tests/visualComparisons.spec.ts` and `integration-tests/tests/multiparty.spec.ts`.
- Saved images sit next to them, in folders ending in `-snapshots`, e.g. `Landing-page-UI-test-1-firefox-darwin.png`. There is one image per browser: Chrome, Firefox and Mobile Chrome.
- **Only Mac (`-darwin`) images are saved, and CI compares against them too.** Browsers [render interfaces with subtle differences](https://github.com/microsoft/playwright/issues/18240#issuecomment-1287546463) on each operating system. A test fails if more than **5%** of the pixels differ, and images made on Linux or Windows can be more than 5% off, so **create images on a Mac**.
- On Linux, set `PLAYWRIGHT_SNAPSHOT_PLATFORM=darwin` before running. Otherwise new `-linux` images are written instead of compared. Never commit `-linux` or `-win32` images.
- Parts of the page that change every time, like the app version, are hidden (`mask`). If your change adds a time or random text to the page, hide it the same way.

### Check

Do steps 1 and 2 of [End-to-end tests](#end-to-end-tests) first, then:

```bash
pnpm test:integration playwright                                          # all browsers
cd integration-tests && npx playwright test tests/visualComparisons.spec.ts --project=firefox
```

If something fails, look at the report: `cd integration-tests && npx playwright show-report`. It shows the old image, the new image and the difference. Decide whether the change is on purpose before updating anything.

### Update

Only when the change is on purpose:

```bash
pnpm test:integration update                                   # both screenshot files, all browsers
pnpm test:integration update tests/visualComparisons.spec.ts   # one file
```

Then:

1. Run the check again. It should pass **twice in a row**. If not, the screenshot is catching an animation or loading state.
2. `git status integration-tests/` should show only `-darwin.png` files for the screens you changed. Other screens changing means something else is wrong (fonts, old build).
3. Look at each image in the pull request and say which screens changed and why.

There is no CI job that updates the images; update them on a Mac.

### Add a new screenshot check

```ts
await expect(page).toHaveScreenshot({
  mask: [page.locator('[data-testid="app-version"]')],
  maxDiffPixelRatio: SCREENSHOT.MAX_DIFF_PIXEL_RATIO,
});
```

Wait until the page is fully ready (fonts loaded, videos playing, no tooltips open). Then run `pnpm test:integration update <your spec>` and commit the new images with the test. If it's a new file, add it to `VISUAL_COMPARISON_SPEC_FILES` in `scripts/testIntegration.ts`.

- Theme or text changes can change many screenshots at once. Update them in the same pull request.
- Don't raise the 5% limit to make a test pass. If the difference is only faint edges, the image was probably made on a non-Mac machine; make it again on a Mac.

## What runs automatically

| When | What runs | Run it yourself with |
|---|---|---|
| Before a commit | type check, lint, formatting check | `pnpm nx run-many -t ts-check`, `pnpm lint`, `pnpm prettier . --check` (fix: `pnpm lint:fix`) |
| Before a push | all unit tests + `libs/common` hash check | `pnpm test`, `pnpm nx run common:hash:check` |
| Pull request CI | unit tests for every project, end-to-end on Chrome, Firefox and Mobile Chrome, sign-in tests, lint, types, formatting, file names, licences | same as above |

To check only one project: `pnpm nx run-many -t ts-check -p frontend` or `pnpm lint:fix frontend`.

### Works locally, fails in CI

1. **Screenshot test fails** → see [Screenshot tests](#screenshot-tests).
2. **Fails only in Firefox or Mobile Chrome** → you probably only ran Chrome. Try `cd integration-tests && npx playwright test <spec> --project=firefox`.
3. **Hash check fails** → you changed `libs/common`. Merge the latest `develop`, run `pnpm nx run common:hash:update`, commit `libs/common/manifest.json`.
4. **End-to-end tests skipped on a fork** → normal. They need repo secrets.
