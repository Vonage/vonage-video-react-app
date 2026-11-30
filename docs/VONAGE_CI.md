# Vonage CI and shared deployments

This page is for the Vonage Video team. It describes the deploys that run on Vonage's own VCR account, which only the team can use. To deploy your own copy of the app, see [Deploy to Vonage Cloud Runtime](./DEPLOY_VCR.md).

## Deployments

| Way | When | How |
|---|---|---|
| **Pull request preview** | You want to try a pull request | Comment exactly `vcr:deploy` on the pull request. A bot replies with the link. Comment `vcr:remove` to delete it; closing the pull request also deletes it. Only for branches in this repo. **Sign-in is on** (Okta). |
| **Shared `dev` instance** | Happens by itself | Every merge into `develop` deploys it (`deploy-to-vcr.yml`). Don't deploy there by hand. |
| **Production** | Happens by itself | Every merge into `main` deploys it (`deploy-to-vcr-prod.yml`). |
| **Your own instance** | You test your branch with your own Vonage account | `pnpm vcr:dev`, see [Deploy to Vonage Cloud Runtime](./DEPLOY_VCR.md#deploy-from-your-machine) |

## `vcr-gha.yml`

[`vcr-gha.yml`](../vcr-gha.yml) sets the values inline, including the project defaults, since VCR doesn't run `env.sh`. The deploy workflow fills `<DOMAIN>` (VCR's `domains` value) from the `DOMAIN` secret, and `<APP_HOST>` in the redirect URIs with the first hostname in that secret; it fails before deploying if there isn't one. `AUTH_COOKIE_SECRET` must exist as a VCR secret (`vcr secret create`), like `SESSION_KEY_SECRET`; a GitHub secret isn't visible to the instance. To turn auth on, set `AUTH_ENABLED` to `'true'` in `vcr-gha.yml` and register the main host's redirect URIs with the provider.

## Sign-in on the team's instances

- **Per-PR instances** (`vcr:deploy` comment, or running the workflow manually) use the same values, except that `OIDC_WEB_REDIRECT_URI` points at the PR instance: `https://neru-<VCR API key>-vonage-video-react-app-vera-pr-<number>.euw1.runtime.vonage.cloud/api/auth/callback/okta`. Register that pattern in Okta as a wildcard sign-in redirect URI (`…-vera-pr-*.euw1.runtime.vonage.cloud/api/auth/callback/okta`). Okta doesn't allow wildcard sign-out URIs, so logout from a PR instance returns to the main host. Per-PR instances always run with `AUTH_ENABLED=true`, and the run fails if the deployed URL doesn't match the redirect URI it built.
- **`pnpm vcr:dev`** (personal instances) always deploys with auth off, since a personal instance has no registered redirect URI or cookie secret.
- **Redirect URIs** for the team's Okta app are registered by the IAM team. Ask them when a provider shows a `redirect_uri` mismatch.

## Allowed web origins on the team's instances

| Environment | `CORS_ALLOWED_ORIGINS` |
|---|---|
| VCR main deploy (`vcr-gha.yml`) | `https://<APP_HOST>`, filled by the deploy workflow |
| VCR per-PR deploy | The PR instance URL, set by the workflow |

## Problems

| You see | Fix |
|---|---|
| The `vcr:deploy` comment did nothing | It must be exactly `vcr:deploy`, on a pull request, from a branch in this repo. |
| CI: `environment secret references not found` | A secret (often `AUTH_COOKIE_SECRET`) is missing on VCR. Create it: `vcr secret create --name AUTH_COOKIE_SECRET --value '<new pnpm generate:secret value>'`. |
