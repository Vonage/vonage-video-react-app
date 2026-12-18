# Vonage team

This page is for the Vonage Video team: the deploys on Vonage's own VCR account. To deploy your own copy, see [Deploy to Vonage Cloud Runtime](./DEPLOY_VCR.md).

## Deployments

| Way | When | How |
|---|---|---|
| **Pull request preview** | You want to try a pull request | Comment exactly `vcr:deploy` on the pull request. A bot replies with the link. Comment `vcr:remove` to delete it; closing the pull request also deletes it. Only for branches in this repo. **Sign-in is on** (Okta). |
| **Shared `dev` instance** | Happens by itself | Every merge into `develop` deploys it (`deploy-to-vcr.yml`). Don't deploy there by hand. |
| **Production** | Happens by itself | Every merge into `main` deploys it (`deploy-to-vcr-prod.yml`). |
| **Your own instance** | You test your branch with your own Vonage account | `pnpm vcr:dev`, see [Deploy to Vonage Cloud Runtime](./DEPLOY_VCR.md#deploy-from-your-machine) |

## `vcr-gha.yml`

[`vcr-gha.yml`](../vcr-gha.yml) is only for the team's deploy workflows; don't deploy with it yourself. It sets the values inline, including the project defaults, since VCR doesn't run `env.sh`. The deploy workflow fills `<DOMAIN>` (VCR's `domains` value) from the `DOMAIN` secret, and `<APP_HOST>` in the redirect URIs with the first hostname in that secret; it fails before deploying if there isn't one. `AUTH_COOKIE_SECRET` must exist as a VCR secret (`vcr secret create`), like `SESSION_KEY_SECRET`; a GitHub secret isn't visible to the instance. To turn auth on, set `AUTH_ENABLED` to `'true'` in `vcr-gha.yml` and register the main host's redirect URIs with the provider.

## Sign-in on the team's instances

- **Per-PR instances** (`vcr:deploy` comment, or running the workflow manually) use the `vcr-gha.yml` values above, except that `OIDC_WEB_REDIRECT_URI` points at the PR instance: `https://neru-<VCR API key>-vonage-video-react-app-vera-pr-<number>.euw1.runtime.vonage.cloud/api/auth/callback/okta`. Register that pattern in Okta as a wildcard sign-in redirect URI (`…-vera-pr-*.euw1.runtime.vonage.cloud/api/auth/callback/okta`). Okta doesn't allow wildcard sign-out URIs, so logout from a PR instance returns to the main host. Per-PR instances always run with `AUTH_ENABLED=true`, and the run fails if the deployed URL doesn't match the redirect URI it built.
- **Redirect URIs** for the team's Okta app are registered by the IAM team. Ask them when a provider shows a `redirect_uri` mismatch.

## Allowed web origins on the team's instances

| Environment | `CORS_ALLOWED_ORIGINS` |
|---|---|
| VCR main deploy (`vcr-gha.yml`) | `https://<APP_HOST>`, filled by the deploy workflow |
| VCR per-PR deploy | The PR instance URL, set by the workflow |

## `libs/common` hash check

The pre-push hook also runs `pnpm nx run common:hash:check`, which fails with `video-reference-apps-common hash check failed` when you changed `libs/common`, for example when adding a language. Merge `origin/develop`, run `pnpm nx run common:hash:update` and commit `libs/common/manifest.json`.

## Problems

| You see | Fix |
|---|---|
| The `vcr:deploy` comment did nothing | It must be exactly `vcr:deploy`, on a pull request, from a branch in this repo. |
| CI: `environment secret references not found` | A secret (often `AUTH_COOKIE_SECRET`) is missing on VCR. Create it: `vcr secret create --name AUTH_COOKIE_SECRET --value '<new pnpm generate:secret value>'`. |

## Dashboard downloads (`prebuilds.json`)

The Vonage dashboard builds its downloadable copy of this repository from GitHub. While packaging, it reads [`prebuilds.json`](../prebuilds.json) and:

1. leaves out every path in `delete` (a path ending in `/` is a folder),
2. writes each `copy` entry, replacing the target (`vcr.yml.example` becomes `vcr-gha.yml`, which `vcrBuild.sh` needs),
3. removes each key in `removeJsonKeys`, rewriting the file with two-space indentation,
4. removes every line in a `.md` file that contains the `removeTaggedLines` marker, `<!-- vonage-only -->`.

It also writes the space's `app-config.json` and `theme.json`, and `SOURCE_COMMIT.txt`.
`pnpm sync:upstream` applies the `prebuilds.json` of the VERA commit it merges to a copy of that commit on the user's local `vera` branch, then merges that branch, so the removed files and lines never reach the user's copy. The download leaves out `prebuilds.json` itself.

- **Adding a file only the team uses** (a workflow, a Vonage service config, a publishing script)? List it in `delete`. This page is listed too.
- **Adding a line only the VERA repository needs** (a contributor rule, a link to a team page) to a doc that ships? End it with `<!-- vonage-only -->`, for example `- Pull requests go to develop. <!-- vonage-only -->` or `## Contributing <!-- vonage-only -->`. GitHub hides the marker. In a table row, put it inside a cell.
- **A JSON file in `removeJsonKeys`** must already be formatted the way `JSON.stringify(value, null, 2)` writes it, or the user's first `pnpm prettier . --check` fails. `package.json` is; `libs/common/project.json` isn't, which is why its publishing targets stay.
- **`pnpm validate:config`** checks the file against `specs/prebuilds.schema.json`, in CI too.
