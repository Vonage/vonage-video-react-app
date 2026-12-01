# Getting Started

From a fresh copy of the code to a video call on your machine. Run every command from the project root.

> Back to the [README](../README.md). Every setting: [Configuration](./CONFIGURATION.md). Code layout: [Architecture](./ARCHITECTURE.md).

## 1. Install the tools

- **Node.js 22.13+ or 24+.** With [nvm](https://github.com/creationix/nvm): `nvm install && nvm use` (reads `.nvmrc`).
- **pnpm 12+:** `npm i -g pnpm@12.11.2`. Not `corepack enable`, which installs pnpm 11 ([why](#package-manager)).

Check with `node -v` and `pnpm -v`.

## 2. Create a Vonage application

You need a Vonage account. You can create one at the [Vonage API Dashboard](https://dashboard.vonage.com/applications).

Once logged in, navigate to the [Applications page](https://dashboard.vonage.com/applications) via the main dashboard menu:

<details close>
<summary>Applications dashboard view</summary>
<img src="./assets/readme/1-dashboard-applications.png" alt="Applications dashboard" style="max-width: 100%; height: auto;" />
</details>

If you don't already have an application, create a new one:

<details close>
<summary>Create new app</summary>
<img src="./assets/readme/2-create-app.png" alt="Create app button" style="max-width: 100%; height: auto;" />
</details>

During the setup process, make sure to:

- Provide a name for your application.
- Generate and download the public and private keys.
- Enable **Video** capabilities.

Refer to the following image for visual guidance:

<details close>
<summary>Configuring a new app</summary>
<img src="./assets/readme/3-create-app-form.png" alt="Create app form" style="max-width: 100%; height: auto;" />
</details>

You need two things from it in step 4: the **Application ID** and the **private key** file.

## 3. Install the project

```bash
pnpm install
```

Only pnpm can install; `yarn install` and `npm install` stop with an error. The first install also downloads the end-to-end test browsers, so it takes a few minutes. If `node_modules` came from yarn or npm, any `pnpm` script offers to reinstall it.

## 4. Create `backend/.env`

```bash
cp backend/.env.example backend/.env
pnpm generate:secret     # prints a random secret on the last line
```

Fill in three values in `backend/.env`:

```ini
VONAGE_APP_ID='<your application id>'
VONAGE_PRIVATE_KEY='-----BEGIN PRIVATE KEY-----
...paste the whole key file here...
-----END PRIVATE KEY-----'
SESSION_KEY_SECRET='<the secret from pnpm generate:secret>'
```

- **`VONAGE_APP_ID`**: from the [Applications page](https://dashboard.vonage.com/applications).
- **`VONAGE_PRIVATE_KEY`**: the key file's content (not its path), in single quotes.
- **`SESSION_KEY_SECRET`**: signs the session key in each room link. Use a different secret per machine and deployment.

The rest already works locally: `VIDEO_SERVICE_PROVIDER='vonage'`, `AUTH_ENABLED='false'` ([turn on sign-in](./AUTHENTICATION.md#quick-start)) and `CORS_ALLOWED_ORIGINS='*'` (empty stops the backend). Never set `VCR_PORT` locally; it's only for Vonage Cloud Runtime. Never commit `backend/.env`. Other backend settings: [Configuration › Backend](./CONFIGURATION.md#backend-backendenv).

## 5. Run

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173), create a room, allow camera and microphone, and open the room link in a second tab. Both tabs showing both videos means it works.

The backend runs on **3345**, and [`apps/local-oidc`](./AUTHENTICATION.md#on-your-machine), the local sign-in server used when sign-in is on, on **3346**. `pnpm dev frontend` or `pnpm dev backend` runs one part, without local-oidc; `pnpm dev debug` opens a debugger port on 9229.

## Something went wrong?

| You see | Fix |
|---|---|
| `Dependencies cannot be installed with yarn` / `npm` | Use `pnpm install`. |
| `pnpm … is too old` or `Permission denied` | `npm i -g pnpm@12.11.2`, then `pnpm install`. |
| `Missing config values for Vonage` | Fill `VONAGE_APP_ID` and `VONAGE_PRIVATE_KEY` in `backend/.env`. |
| `ZodError`, `authCookieSecret` or `SESSION_KEY_SECRET` error at startup | [Authentication › Troubleshooting](./AUTHENTICATION.md#5-troubleshooting) |
| The page can't reach `localhost:3346` | Sign-in is on but `apps/local-oidc` isn't running. Use plain `pnpm dev`, or turn sign-in off. |
| `EADDRINUSE` on 3345 or 3346, or Vite uses 5174 | An old run is still going: `lsof -iTCP:3345 -sTCP:LISTEN`. |
| A setting change does nothing | [Configuration › My change does nothing](./CONFIGURATION.md#my-change-does-nothing) |

**Next:** [configure features and theme](./CONFIGURATION.md), [deploy](./DEPLOY_VCR.md), [require sign-in](./AUTHENTICATION.md#quick-start), [run the tests](./TESTING.md).

---

## More ways to run

### Production-style run

```bash
pnpm start
```

Builds everything and serves it on port 3345, with a copy of `backend/.env`; run it again after changing `.env`.

### Open your local app on other devices

To join calls from phones and other computers while you develop, expose your local frontend and backend with **ngrok**. Phones need HTTPS for the camera, and ngrok provides it.

1. Create an account at [ngrok](https://dashboard.ngrok.com/signup) if you haven't already.

2. Follow the [Setup and Installation instructions](https://dashboard.ngrok.com/get-started/setup/) for your operating system to install and configure ngrok.

3. **Start the application locally first:**

    ```bash
    pnpm dev
    ```

    Make sure both the backend server (port 3345) and frontend dev server (port 5173) are running before proceeding to the next step.

4. **Create secure tunnels for both frontend and backend:**

    **Set up ngrok configuration:**

    First, find your ngrok config file location:
    ```bash
    ngrok config check
    ```

    Create or edit the ngrok configuration file (typically located at `~/Library/Application Support/ngrok/ngrok.yml` on macOS; `~/.config/ngrok/ngrok.yml` on Linux and `%HOMEPATH%\AppData\Local\ngrok\ngrok.yml` on Windows) with the following content:

    ```yaml
    version: "2"
    tunnels:
      frontend:
        addr: 5173
        proto: http
      backend:
        addr: 3345
        proto: http
    ```

    **Start both tunnels:**
    ```bash
    ngrok start backend frontend
    ```

    This command will create publicly accessible HTTPS URLs for both your frontend and backend. The output will appear in your terminal, similar to the image below:

    <details close>
    <summary>ngrok output example</summary>
    <img src="./assets/readme/4-forwarding.png" alt="ngrok tunnel example" style="max-width: 100%; height: auto;" />
    </details>

5. **Copy the domains** from both outputs and set them in [`frontend/.env`](../frontend/.env.example) (create it from `.env.example` if it doesn't exist). `API_URL` and `TUNNEL_DOMAIN` are runtime/environment values and are not part of `app-config.json`, so they are configured here rather than via `pnpm sync:env`:

    ```bash
    API_URL=https://your-backend-domain.ngrok.io
    TUNNEL_DOMAIN=your-frontend-domain.ngrok.io
    ```

    **Note:** ngrok assigns temporary domains. You'll need to update these values each time the domains change. No `pnpm sync:env` is required — restart the dev server to pick them up.

6. **Open the provided frontend Forwarding URL** in your browser. This exposes your entire application publicly, allowing devices on any network to access it.


### Backend for the Android or iOS app

Run only the backend, with sign-in off (`AUTH_ENABLED='false'` in `backend/.env`):

```bash
pnpm dev backend
```

The Android emulator reaches it at `http://10.0.2.2:3345`.

### Storybook

Storybook is available for developing and testing UI components in isolation.

To run Storybook for the frontend:

```bash
pnpm storybook frontend
```

This will start the Storybook dev server at [http://localhost:6006](http://localhost:6006).

To run Storybook for the UI library:

```bash
pnpm storybook ui
```

This will start the Storybook dev server at [http://localhost:6007](http://localhost:6007).

## Package manager

pnpm installs the dependencies, and `pnpm-lock.yaml` is the only lockfile ([setup](#1-install-the-tools)). pnpm 12+ is required: earlier versions don't set the executable bit on package binaries, so scripts fail with "Permission denied". Don't use `corepack enable`, which ships pnpm 11.

### Still want to use yarn?

Once pnpm has installed the dependencies, yarn can run the scripts (`yarn dev`, `yarn test:frontend`, `yarn nx run-many -t build`); `yarn run` doesn't read the lockfile. `yarn install` and `npm install` stop with a message pointing here. If a [corepack](https://nodejs.org/api/corepack.html)-managed yarn refuses because `packageManager` is pnpm, use pnpm or a global yarn.

### Upgrading an existing checkout

If `node_modules` was installed with yarn or npm, any script offers to run `pnpm install` for you.

### Going back to yarn entirely

`yarn migrate:yarn` prints the plan, and `yarn migrate:yarn --yes` applies it: it restores `resolutions` from the pnpm overrides, resets `packageManager`, removes the install guard, deletes `pnpm-lock.yaml` and `pnpm-workspace.yaml`, and runs `yarn install`. The new `yarn.lock` can differ from the pnpm versions in transitive dependencies. The script doesn't change the files that call pnpm (CI workflows, git hooks, test scripts); it lists them so you can restore their yarn versions from git history.
