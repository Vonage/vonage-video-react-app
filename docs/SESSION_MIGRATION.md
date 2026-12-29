# Session Migration

This document describes how the Reference App handles server migration and how it recovers archives and live captions.

> For what session migration (server rotation) is and how it behaves at the platform level, see the [Vonage Session Migration guide](https://developer.vonage.com/en/video/guides/session-migration). This document only covers **how this Reference App implements recovery** when a rotation happens.

When Vonage rotates the media server of an active session, it stops any in-progress archive, and live captions stop transcribing. This app detects the rotation and restarts both, so recording and captions continue without any action from participants, apart from the gaps listed under [Current limitations](#current-limitations).

## Enabling it

**Frontend**: the app already enables session migration on the SDK when it creates the session (`frontend/src/utils/VonageVideoClient/vonageVideoClient.ts`). If you build your own client, pass the same option:

```ts
OT.initSession(applicationId, sessionId, { sessionMigration: true });
```

**Backend**: expose the webhook handlers (`/hooks/session`, `/hooks/archive`, `/hooks/captions`) and register their URLs in the [Vonage API Dashboard](https://dashboard.vonage.com/applications), pointing at your deployed backend (e.g. `https://your-backend.example.com/v2/hooks/session`). These webhooks drive the whole recovery flow. Captions recovery needs the captions URL in the **Captions callback URL** field of the Video capability; without it the backend never hears about captions.

## How archive recovery is implemented

Recovery relies on two webhooks arriving in sequence. The challenge is that the archive-stopped webhook carries **no reason**, so on its own it's indistinguishable from a user manually stopping the recording. The app bridges the two events with a `serverRotationPending` count in session storage:

```
/hooks/session  (sessionDestroyed, reason: serverRotation)
        │
        ▼
  set serverRotationPending = number of active archives   ← remember "these stops are a rotation"
        │
        ▼
/hooks/archive  (status: stopped)   one per archive
        │
        ▼
  serverRotationPending > 0?
        ├── yes → decrement it, call startArchive()   ← restart recording
        └── no  → treat as an intentional stop, do nothing
```

1. `/hooks/session` arrives with `event: 'sessionDestroyed'` and `reason: 'serverRotation'`. The backend sets `serverRotationPending` to the number of archives it tracks for the session and deliberately does **not** clear the archive state.
2. `/hooks/archive` arrives with `status: 'stopped'` for each archive. While the count is above 0, the backend decrements it and calls `startArchive` with the same archive type (recording or transcription, read from the archive name). At 0 it treats the stop as intentional.

The count is what makes a rotation-triggered stop distinguishable from a manual stop. Without it there would be no way to tell them apart, and the app would either never restart or restart on every manual stop.

On the frontend, participants who already accepted the recording consent are **not** prompted again after the automatic restart. When the restarted recording starts, they see the info toast **Recording** with _This meeting is being recorded_. The participant who started the recording sees neither. Only participants who join afterwards see the consent dialog.

This assumes clients receive `archiveStarted` for the new archive and no `archiveStopped` for the old one, which is what the VIDSOL-1381 test runs showed. Whether the SDK delivers `archiveStopped` for an archive stopped on the old server is not yet confirmed with the SDK team. If it does, participants who already consented see the consent dialog again.

## How captions recovery is implemented

After a rotation the running captions job does not transcribe any more, and the app replaces it with a new job. The backend marks the job to replace with a `captionsRestartFlag` in session storage: its `captionsId`, kept for 60 seconds. The backend only knows the running job's `captionsId` from the captions `started` webhook, so nothing below happens unless `/hooks/captions` is registered.

Two webhooks can set the flag:

```
/hooks/session  (sessionDestroyed, reason: serverRotation)
        │
        ▼
  captionsId stored? → set captionsRestartFlag = captionsId (60 s)


/hooks/captions  (sessionStatus, started, reason contains "session migration")
        │                                   ← Vonage restarted the same job, which never transcribes
        ▼
  store captionsId, set captionsRestartFlag = captionsId (60 s), call disableCaptions(captionsId)
```

Either way, the restart is triggered by the job's `stopped` webhook:

```
/hooks/captions  (sessionStatus, stopped, captionsId)
        │
        ▼
  captionsId matches captionsRestartFlag?
        ├── yes → clear the flag, call ensureCaptionsEnabled() for a new job, signal the clients
        └── no  → treat as an intentional stop, do nothing
```

1. On a rotation, `/hooks/session` does not stop captions itself and keeps the stored `captionsId`.
2. `disableCaptions` and `ensureCaptionsEnabled` each get up to 3 attempts, 200 ms apart. The new job uses the same options as a user-started one, including the translation settings.
3. The backend sends a `captions` signal to the session: `{ "event": "restarted" }` on success, `{ "event": "restartFailed" }` when every attempt fails. Clients ignore a `captions` signal sent by a participant.

In the VIDSOL-1381 test runs the captions webhooks arrived first, `/hooks/session` about 30 s later, and the restart ran once. If `/hooks/session` arrives first, the restart runs on Vonage's own stop and can run a second time after the self-heal.

On the frontend:

- Each client receives its own captions through a hidden, muted subscriber to its own stream. When that subscriber is destroyed, the client drops it and the "You" captions row disappears.
- On `restarted`, each client that is still publishing subscribes to its own stream again and its own captions come back.
- Then, if the user has captions on, the web client calls `publishCaptions(true)` again. The Web SDK (2.36.1) recreates the migrated stream with the captions state the publisher had when it first published, so without this call the stream is no longer transcribed.
- On `restartFailed`, clients that had captions on turn them off and show _Captions error: Captions were turned off. Turn them on again to continue._ Clients with captions off show nothing.
- Also on `restarted`, the web client sends the user's captions setting again to every subscriber of another participant's stream. The Web SDK (2.36.1) recreates each migrated subscription with the captions state that participant had when the subscriber was created, so without this a tab stops receiving the captions of anyone who turned captions on after it subscribed to them.

## Current limitations

- **Captions gap.** Each rotation left the session without captions for about 32 to 37 s in the VIDSOL-1381 test runs. Speech in that window is not captioned and is not replayed. The code adds no delay: the restart runs as soon as the matching `stopped` webhook arrives, as long as that is within 60 s of the flag being set.
- **No restart after a scheduled meeting's end.** Starting captions needs a session token, and the backend refuses to create one once a scheduled meeting has passed its end time. The restart fails and participants with captions on see the _Captions were turned off_ message. Restarting an archive runs the same end-time check.
- **Silent failures.** Captions are not restarted, and no message is shown, when no `captionsId` was stored, when the `stopped` webhook arrives more than 60 s after the flag was set, when Vonage sends `failed` instead of `stopped`, or when `disableCaptions` still fails after its retries. The captions button stays on and no text arrives.
- **Own captions after a missed signal.** A client that does not receive `restarted` (for example after a silent failure) gets its own captions back only after rejoining.
- **Unsigned webhooks.** The webhook endpoints are excluded from sign-in and the backend does not verify Vonage's signed callbacks, so a forged webhook can stop or restart captions.
- **In-memory storage.** Without VCR storage all session state, including the flag, lives in the backend's memory. It is lost when the backend restarts and is not shared between instances, and a captions webhook for a session the process doesn't know fails. Run a single backend instance, as [Deploy with Docker](./DEPLOY_DOCKER.md) already advises.

## Testing the recovery flow locally

Because Vonage calls the webhooks from the public internet, it can't reach a backend on `localhost`. Use **ngrok** (or an equivalent tunneling service) to expose your local backend and register that URL as the webhook target.

1. Start the app locally (`pnpm dev`) — backend on port `3345`, frontend on `5173`.

2. Tunnel the backend with [ngrok](https://dashboard.ngrok.com/get-started/setup/). If you haven't set it up yet, see [Getting Started › Open your local app on other devices](./GETTING_STARTED.md#open-your-local-app-on-other-devices).

    ``` bash
    ngrok http 3345
    ```

3. In the [Vonage API Dashboard](https://dashboard.vonage.com/applications), edit your application and point the webhook URLs of the Video capability at the tunnel:

    | Webhook  | Dashboard field        | URL                                                      |
    | -------- | ---------------------- | -------------------------------------------------------- |
    | Session  | Session Monitoring     | `https://your-backend-domain.ngrok.io/v2/hooks/session`  |
    | Archive  | Archive                | `https://your-backend-domain.ngrok.io/v2/hooks/archive`  |
    | Captions | Captions callback URL  | `https://your-backend-domain.ngrok.io/v2/hooks/captions` |

    ngrok assigns a new domain each restart on the free tier, so update these URLs whenever it changes.

4. Join a meeting, start a recording, turn captions on and speak until captions show.

5. Trigger a rotation from the [Vonage Video Playground](https://tools.vonage.com/video/playground). The Playground must be signed in with an account that can create tokens for your application, in the same environment as your `VONAGE_VIDEO_HOST` (the default Video API host when it is not set). **Error creating token** means it can't. Connect with your application ID and session ID: both are in any `/v2/hooks/session` request body in the ngrok inspector (`projectId` is the application ID). Then click **"Migrate Session Now"**.

6. Confirm recovery in the ngrok inspector at [http://localhost:4040](http://localhost:4040) and in the backend logs:
    - **Archive:** `startArchive` is called after the archive-stopped event, and a new archive `started` event follows.
    - **Captions:** a captions `stopped` webhook with the flagged `captionsId` arrives, then a `started` webhook for the new job, and captions reappear in the meeting (after about 32 to 37 s in the VIDSOL-1381 runs). A failed restart logs `Failed to restart captions after server rotation`. A failed stop of Vonage's restarted job logs `Failed to disable the self-healed captions session`.
