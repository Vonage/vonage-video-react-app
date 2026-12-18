# Deploy to Vonage Cloud Runtime

[Vonage Cloud Runtime](https://developer.vonage.com/en/vonage-cloud-runtime/overview) (VCR) hosts VERA in production: one instance serves the backend and the built frontend over HTTPS, and is the backend for the iOS and Android apps. Outside VCR the backend keeps room sessions in memory. To host elsewhere, implement `SessionStorage` (`backend/storage/sessionStorage.ts`) for your datastore and return it from `backend/sessionStorageService.ts`.

This guide shows two ways to deploy: [from your machine](#deploy-from-your-machine) with `pnpm vcr:dev`, or [from GitHub Actions](#deploy-from-github-actions) on every merge into `main`. Sign-in follows `AUTH_ENABLED` ([Authentication › Quick start](./AUTHENTICATION.md#quick-start)), except that `pnpm vcr:dev` always turns it off.

> Back to the [README](../README.md).

## Before you start

A deployed VERA uses two Vonage applications:

- **The video application** creates the video sessions. It's the one from [Getting Started › Create a Vonage application](./GETTING_STARTED.md#2-create-a-vonage-application), set in `backend/.env` as `VONAGE_APP_ID` and `VONAGE_PRIVATE_KEY`.
- **The VCR application** links your VCR instance (the running app) to the Vonage platform. Its ID goes in `application-id` in `vcr-dev.yml`. VCR keeps its private key, so you never download it.

1. **Install the VCR CLI.** Follow the [installation instructions](https://developer.vonage.com/en/vonage-cloud-runtime/getting-started/working-locally#cli-installation).
2. **Configure it** with your Vonage API key and secret, from the [Vonage dashboard](https://dashboard.vonage.com), and a region:

   ```bash
   vcr configure
   ```

3. **Create the VCR application:**

   ```bash
   vcr app create --name vera-vcr
   ```

   Note the `id` it prints for `vcr-dev.yml`. If you create the application in the dashboard instead, run `vcr app generate-keys --app-id <id>` on it so VCR can use it.

   > ⚠️ Never run `vcr app generate-keys` on the video application: it replaces its keys, and the private key in `backend/.env` stops working.

## Deploy from your machine

1. **Create your config file** (it is not committed):

   ```bash
   cp vcr.yml.example vcr-dev.yml
   ```

   In `vcr-dev.yml`, replace `${DEV_VCR_APP_ID}` with the VCR application ID, and set `project.name` and `instance.name` to your own names. A project groups instances, and `vcr deploy` creates both if needed. Using someone else's names on the same Vonage account replaces their instance.

2. **Deploy:**

   ```bash
   pnpm vcr:dev
   ```

   It checks the VCR CLI, a real `application-id` (not the `${DEV_VCR_APP_ID}` placeholder) and the `backend/.env` values below, and lists every problem before building. Then it builds the app, writes `env.defaults.sh` and then your `backend/.env` into the build, uploads it and prints the link.

Good to know:

- `backend/.env` needs `VIDEO_SERVICE_PROVIDER`, its credentials (`VONAGE_APP_ID` and `VONAGE_PRIVATE_KEY`, or `OT_API_KEY` and `OT_API_SECRET`) and a `SESSION_KEY_SECRET`, and must **not** contain `VCR_PORT`, which VCR sets.
- If `application-id` is the video application from `backend/.env`, `pnpm vcr:dev` warns and deploys anyway. Use a separate VCR application ([Before you start](#before-you-start)).
- `frontend/.env` goes into the build too: clear what you don't want deployed, and leave `API_URL` empty.

**Remove it:** `pnpm vcr:dev rm` for the default names (`vonage-video-react-app` / `vera-dev`), otherwise `vcr instance rm --project-name <yours> --instance-name <yours>`.

## Deploy from GitHub Actions

This workflow deploys every push to `main` with the same build as `pnpm vcr:dev`. Its settings come from GitHub secrets, written into `backend/.env` before the build.

1. **Add these repository secrets** (Settings › Secrets and variables › Actions):

   | Secret | Value |
   |---|---|
   | `VONAGE_APP_ID` | The video application's ID, as in `backend/.env` |
   | `VONAGE_PRIVATE_KEY` | The video application's private key, the whole file |
   | `SESSION_KEY_SECRET` | A new `pnpm generate:secret` value |
   | `VCR_APP_ID` | The VCR application's ID, from [Before you start](#before-you-start) |
   | `VCR_API_KEY` | Your Vonage API key |
   | `VCR_API_SECRET` | Your Vonage API secret |

2. **Add `.github/workflows/deploy-vcr.yml`:**

   ```yaml
   name: Deploy to VCR
   on:
     push:
       branches: [main]
     workflow_dispatch:
   permissions:
     contents: read
   jobs:
     deploy:
       runs-on: ubuntu-22.04
       steps:
         - uses: actions/checkout@v5
         - uses: pnpm/action-setup@v6
           with:
             version: 12.11.2
         - uses: actions/setup-node@v5
           with:
             node-version-file: .nvmrc
             cache: pnpm
         - name: Install the VCR CLI
           run: |
             curl --proto =https --max-redirs 0 -fsSL https://raw.githubusercontent.com/Vonage/cloud-runtime-cli/main/script/install.sh -o install.sh
             sudo bash install.sh
         - name: Write the backend settings and the VCR config
           env:
             VONAGE_APP_ID: ${{ secrets.VONAGE_APP_ID }}
             VONAGE_PRIVATE_KEY: ${{ secrets.VONAGE_PRIVATE_KEY }}
             SESSION_KEY_SECRET: ${{ secrets.SESSION_KEY_SECRET }}
             VCR_APP_ID: ${{ secrets.VCR_APP_ID }}
           run: |
             cp backend/.env.example backend/.env
             printf "VONAGE_APP_ID='%s'\nVONAGE_PRIVATE_KEY='%s'\nSESSION_KEY_SECRET='%s'\n" \
               "$VONAGE_APP_ID" "$VONAGE_PRIVATE_KEY" "$SESSION_KEY_SECRET" >> backend/.env
             sed -e "s/\${DEV_VCR_APP_ID}/$VCR_APP_ID/" -e "s/name: vera-dev/name: vera/" \
               vcr.yml.example > vcr-dev.yml
         - name: Build
           env:
             AUTH_ENABLED: 'false'
           run: bash vcrBuild.dev.sh
         - name: Deploy
           working-directory: backend/dist
           env:
             VCR_API_KEY: ${{ secrets.VCR_API_KEY }}
             VCR_API_SECRET: ${{ secrets.VCR_API_SECRET }}
           run: |
             set -o pipefail
             vcr deploy --filename vcr-dev.yml \
               --api-key "$VCR_API_KEY" \
               --api-secret "$VCR_API_SECRET" \
               --region aws.euw1 \
               --graphql-endpoint https://graphql.euw1.runtime.vonage.cloud/v1/graphql \
               --timeout 15m 2>&1 | tee deploy.log
             grep -Fxq '| Instance has been deployed!' deploy.log
   ```

3. **Push to `main`**, or run the workflow from the Actions tab. The link is in the Deploy step's log.

Good to know:

- It deploys to project `vonage-video-react-app`, instance `vera`, region `aws.euw1`. Change them in the `sed` line and the `--region` and `--graphql-endpoint` values.
- The other backend values come from `backend/.env.example` and `env.defaults.sh`. To change one, add it to the `printf` line, with sensitive values in GitHub secrets.
- Add `CORS_ALLOWED_ORIGINS='https://<your instance host>'` to the `printf` line. The example's `*` is for local development, and with sign-in on the backend refuses to start with it.
- To turn on sign-in, add `AUTH_ENABLED='true'` and the provider values from [Authentication › With a real provider](./AUTHENTICATION.md#with-a-real-provider) to the `printf` line, and set `AUTH_ENABLED: 'true'` in the Build step to show the Log out button.

## Use it from the mobile apps

Use the instance link without a slash at the end: Android `BASE_API_URL` in `local.properties`, iOS in its config.

## Problems

| You see | Fix |
|---|---|
| `Not deploying. Fix these first:` | Fix each item listed. They come from the checks in [Deploy from your machine](#deploy-from-your-machine). |
| `./backend/.env file not found` or `./vcr-dev.yml not found` | Do the steps in [Deploy from your machine](#deploy-from-your-machine). |
| The app opens but rooms fail | Check the instance logs for `Missing config values for Vonage`: the backend settings are missing credentials. |
| Local setup broke right after VCR setup | You ran `vcr app generate-keys` on the video application. Generate a new private key in the dashboard, put it in `backend/.env`, and use another application as the VCR application. |
| Build fails with `--frozen-lockfile` | `pnpm-lock.yaml` is out of date. Run `pnpm install` and commit it. |
