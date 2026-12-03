# Configuration

This document covers the environment variables, feature flags and theming for the Vonage Video API Reference App.

For initial setup instructions (creating `.env` files, obtaining credentials), see [Getting Started](./GETTING_STARTED.md).

## Common changes

Frontend settings (chat, captions, recording, …) live in `app-config.json`, and `pnpm sync:env` generates the `env.sh` the app reads. Change them there for everyone, or in `frontend/.env` for your machine. To add one, follow [`.agents/skills/feature-flag/SKILL.md`](../.agents/skills/feature-flag/SKILL.md), a step-by-step guide AI assistants also use.

| I want to… | Do this |
|---|---|
| Turn a feature on or off for everyone | Edit [`app-config.json`](../app-config.json), run `pnpm sync:env`, restart `pnpm dev` ([Frontend](#frontend-app-configjson--envsh)) |
| Try a setting only on my machine | `cp frontend/.env.example frontend/.env` (not committed) and uncomment what you need; it wins over `env.sh` |
| Change the languages offered | Set `localizationSettings.supportedLanguages` in `app-config.json`, then `pnpm sync:env` ([Internationalisation](#internationalisation)) |
| Change colours and fonts | Edit `theme.json`, run `pnpm sync:theme-tokens`, restart `pnpm dev` ([UI Customization](#ui-customization)) |
| Change credentials, allowed origins or sign-in | Edit `backend/.env` and restart the backend ([Backend](#backend-backendenv)) |
| Check my `app-config.json` and `theme.json` | `pnpm validate:config`, against the schemas in `specs/` that iOS and Android share |

After `pnpm sync:env`, `git diff env.sh` should show only your change. Never edit `env.sh` by hand; the next sync overwrites it.

### My change does nothing

1. Run `pnpm sync:env` after editing `app-config.json`.
2. Restart `pnpm dev`, or rebuild for `pnpm start`; values are read at startup.
3. Check that `frontend/.env` doesn't set the same name; it wins.
4. Check it isn't a [mobile-only key](#things-to-know-about-the-mapping).
5. Layout and "camera/mic on when joining" apply on join: leave and rejoin.
6. Theme changes need `pnpm sync:theme-tokens`, not `sync:env`.
7. A deployed app uses the files from its build.

Unit tests always use the defaults in `frontend/src/env.ts`.

## Environment Configuration

The app has two parts — a **backend** server and a **frontend** UI. The backend is configured through `backend/.env`. Frontend settings are defined in [`app-config.json`](../app-config.json) and compiled into [`env.sh`](../env.sh) via `pnpm sync:env`. Project defaults that are not in `app-config.json` (web-only frontend values and backend auth settings) live in the hand-maintained [`env.defaults.sh`](../env.defaults.sh), which `env.sh` sources. It holds public defaults only, never secrets.

---

### Backend (`backend/.env`)

Open `backend/.env` and configure the following variables.

#### Video service provider

Exactly one provider block must be configured.

**Vonage Video API (default)**

| Variable | Required | Description |
|----------|----------|-------------|
| `VIDEO_SERVICE_PROVIDER` | ✅ | Must be `vonage` |
| `VONAGE_APP_ID` | ✅ | Your Vonage application ID from the [dashboard](https://dashboard.vonage.com/applications) |
| `VONAGE_PRIVATE_KEY` | ✅ | Contents of the private key file downloaded when creating the application |

```ini
VIDEO_SERVICE_PROVIDER='vonage'
VONAGE_APP_ID='xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
VONAGE_PRIVATE_KEY='-----BEGIN PRIVATE KEY-----
...
-----END PRIVATE KEY-----'
```

**OpenTok (TokBox) SDK**

| Variable | Required | Description |
|----------|----------|-------------|
| `VIDEO_SERVICE_PROVIDER` | ✅ | Must be `opentok` |
| `OT_API_KEY` | ✅ | Your OpenTok API key |
| `OT_API_SECRET` | ✅ | Your OpenTok API secret |

```ini
VIDEO_SERVICE_PROVIDER='opentok'
OT_API_KEY='your-api-key'
OT_API_SECRET='your-api-secret'
```

#### Session keys

| Variable | Default | Description |
|----------|---------|-------------|
| `SESSION_KEY_SECRET` | required | Signs the session key in each room link. The backend refuses to start without it. Generate one with `pnpm generate:secret` |

#### Allowed web origins (CORS)

`CORS_ALLOWED_ORIGINS` (required) lists the web origins allowed to call the backend from a browser with credentials, set per environment. Entries are comma-separated exact origins (`https://app.example.com`), optionally with one `*` in the first host label (`https://app-*.example.com`). `*` alone allows any origin and is meant for local development only: with `AUTH_ENABLED='true'` and an `https` `OIDC_WEB_REDIRECT_URI`, the server refuses to start with `*`.

| Environment | Value |
|---|---|
| Local (`backend/.env.example`) | `*` |
| CI (`run-tests.yml`) and backend unit tests | `*` |
| Your own deployment ([Deploy to VCR](./DEPLOY_VCR.md)) | The `https` origins your app is served from |

Include the origin the app is served from when it differs from the backend's, and every site that embeds `<vera-room>`. Native mobile apps don't send an `Origin` header and aren't affected. With auth on, requests from an origin outside this list are also rejected with `403`.

#### Live Captions Translation (optional, private beta)

[Live Captions Translation](https://developer.vonage.com/en/opentok/guides/live-caption-translation) must be enabled for your Vonage project. Both variables are unset by default, so the Start Captions request is unchanged.

| Variable | Accepted values | Description |
|----------|-----------------|-------------|
| `CAPTIONS_TRANSLATION_LEVEL` | `FINALS_ONLY` \| `CONFIDENT_PARTIALS` \| `WINDOWED_PARTIALS` \| `ALL_PARTIALS` | How often captions are translated. Higher levels translate more partial captions and cost more. |
| `CAPTIONS_TARGET_LANGUAGE_CODE` | BCP-47 code, e.g. `es-ES` | Session-level translation language for every participant. A language picked in the Captions settings tab overrides it, and choosing "Original" there reverts to this language instead of the spoken one. |

#### Vonage Cloud Runtime (VCR)

| Variable | Required | Description |
|----------|----------|-------------|
| `VCR_PORT` | ⚠️ VCR only | Port exposed by VCR (typically `3345`). **Do not set this locally** — its presence switches the app to VCR storage. |

#### Jira feedback integration (optional)

Enables the in-call issue reporting tool to file tickets directly into Jira.

| Variable | Description |
|----------|-------------|
| `JIRA_URL` | Base URL of your Jira instance |
| `JIRA_API_URL` | Jira REST API base URL |
| `JIRA_TOKEN` | API token for authentication |
| `JIRA_PROJECT_KEY` | Target project key |
| `JIRA_COMPONENT_ID` | Default component ID for filed issues |
| `JIRA_iOS_COMPONENT_ID` | Component ID for iOS issues |
| `JIRA_ANDROID_COMPONENT_ID` | Component ID for Android issues |
| `JIRA_EPIC_LINK` | Epic link field value |
| `JIRA_EPIC_URL` | URL to the target epic |

#### rtcstats WebRTC monitoring (optional)

Streams a trace of every peer connection to your own [rtcstats-server](https://github.com/rtcstats/rtcstats), so you can inspect calls the way you would in `webrtc-internals` and optionally analyze dumps on [rtcstats.com](https://rtcstats.com). It is off by default. To turn it on, set these two backend variables and `ENABLE_RTCSTATS=true` on the frontend (see [Monitoring](#monitoring)):

| Variable | Description |
|----------|-------------|
| `RTCSTATS_ENDPOINT` | rtcstats-server WebSocket URL, e.g. `ws://localhost:3000` |
| `RTCSTATS_JWT_SECRET` | Secret used to sign the rtcstats token. Must match the rtcstats-server secret, otherwise the server closes the socket with code `1008` and no dump is written |

When both are set, the `joinSession` response also carries a signed `rtcStatsUrl`, valid for 10 minutes, whose token holds the room name (`conference`) and the Vonage session id (`session`) taken from the decoded session. The frontend opens the trace when the call connects and closes it when the call ends, so you get one dump per call.

#### OIDC token authentication (optional)

See [Authentication](./AUTHENTICATION.md) for the full authentication guide including all env var details.

### Frontend (`app-config.json` → `env.sh`)

Frontend settings control the browser application. They define which features are visible, which defaults are applied when a participant joins, and how the app connects to the backend.

The source of truth is [`app-config.json`](../app-config.json), a unified, platform-agnostic config shared across the Vonage Video web, iOS, and Android apps. The build tooling (dev/build/test) reads [`env.sh`](../env.sh), which is **generated** from `app-config.json`. Do not edit `env.sh` by hand — it is overwritten on every sync.

To change a setting, see [Common changes](#common-changes).

How a setting gets to the app:

1. **`app-config.json`**, the same shape as on Android and iOS.
2. **`pnpm sync:env`** writes **`env.sh`**, which also loads **`env.defaults.sh`**.
3. The frontend reads them **at startup**, with `frontend/.env` on top.
4. Only names in `appEnvKeys` (`frontend/vite.config.ts`) reach the browser.
5. `frontend/src/env.ts` validates them and fills in defaults; components read `env.ALLOW_CHAT` and so on.

`app-config.json` uses grouped, nested keys instead of flat variable names. For example:

```json
{
  "meetingRoomSettings": {
    "allowChat": false,
    "defaultLayoutMode": "activeSpeaker"
  },
  "localizationSettings": {
    "supportedLanguages": ["en", "es"]
  }
}
```

The generator maps each key that has an `x-envVar` in [`specs/app-config.schema.json`](../specs/app-config.schema.json) to that `env.sh` variable, joins lists with `|`, and serializes types into shell format. An optional key missing from `app-config.json` is left out of `env.sh`, so the app uses its default. The tables below use the `env.sh` variable names.

| `app-config.json` | Name in `env.sh` |
|---|---|
| `appSettings.enableReportIssue` / `showVideoStats` | `ENABLE_REPORT_ISSUE` / `SHOW_VIDEO_STATS` |
| `localizationSettings.fallbackLanguage` / `supportedLanguages` | `I18N_FALLBACK_LANGUAGE` / `I18N_SUPPORTED_LANGUAGES` |
| `videoSettings.allowBackgroundEffects` / `allowCameraControl` / `allowVideoOnJoin` / `defaultResolution` | `ALLOW_BACKGROUND_EFFECTS` / `ALLOW_CAMERA_CONTROL` / `ALLOW_VIDEO_ON_JOIN` / `DEFAULT_RESOLUTION` |
| `audioSettings.allowAdvancedNoiseSuppression` / `allowAudioOnJoin` / `allowMicrophoneControl` | `ALLOW_ADVANCED_NOISE_SUPPRESSION` / `ALLOW_AUDIO_ON_JOIN` / `ALLOW_MICROPHONE_CONTROL` |
| `waitingRoomSettings.allowDeviceSelection` / `allowSettings` / `bypassWaitingRoom` | `WAITING_ROOM_ALLOW_DEVICE_SELECTION` / `WAITING_ROOM_ALLOW_ADVANCED_SETTINGS` / `BYPASS_WAITING_ROOM` |
| `meetingRoomSettings.allowArchiving` / `allowCaptions` / `allowChat` / `allowEmojis` / `allowScreenShare` / `showParticipantList` | `ALLOW_ARCHIVING` / `ALLOW_CAPTIONS` / `ALLOW_CHAT` / `ALLOW_EMOJIS` / `ALLOW_SCREEN_SHARE` / `SHOW_PARTICIPANT_LIST` |
| `meetingRoomSettings.allowDeviceSelection` | `MEETING_ROOM_ALLOW_DEVICE_SELECTION` |
| `meetingRoomSettings.allowSettings` | `MEETING_ROOM_ALLOW_ADVANCED_SETTINGS` |
| `meetingRoomSettings.allowPostCallTranscription` (the Transcribe button) | `ALLOW_POST_CALL_TRANSCRIPTION` |
| `meetingRoomSettings.allowCaptionTranslation` | `ALLOW_CAPTION_TRANSLATION` |
| `meetingRoomSettings.allowPictureInPicture` (Mini Mode) | `ALLOW_MINI_MODE` |
| `meetingRoomSettings.defaultLayoutMode` = `activeSpeaker` or `grid` | `DEFAULT_LAYOUT_MODE` = `active-speaker` or `grid` |

#### Things to know about the mapping

- **Layout mode value.** The shared schema uses `activeSpeaker` for `meetingRoomSettings.defaultLayoutMode`; the generator translates it to the web app's `active-speaker` in `env.sh`. Set `activeSpeaker` or `grid` in `app-config.json`.
- **Mobile-only keys.** These keys are only used by the mobile apps and do nothing on web: `audioSettings.allowAudioDiagnostics`, `meetingRoomSettings.allowFeedback`, `baseApiUrl`, `connectionSettings.*`.
- **Web-only settings.** A few frontend variables are not part of the shared cross-platform schema (the schema only allows boolean feature toggles as extra keys), so they do not live in `app-config.json`. They live in the hand-maintained [`env.defaults.sh`](../env.defaults.sh), which `env.sh` sources: `PUBLISHER_MAX_RESOLUTION`, `NOTIFICATION_DURATION_MS`, `MIN_CUSTOM_VIDEO_BITRATE_BPS`, `MAX_CUSTOM_VIDEO_BITRATE_BPS`, and `SUPPORTED_FRAME_RATES`. Override any of them for your machine in [`frontend/.env`](../frontend/.env.example).
- **Auth defaults.** The auth settings in `env.defaults.sh` (`AUTH_SESSION_COOKIE_NAME`, `OIDC_SCOPES`, …) reach every command that runs the backend: `pnpm dev`, `pnpm start`, the tests and the VCR build. Set one in `backend/.env` to override it.
- **Network settings.** `API_URL`, `TUNNEL_DOMAIN` and `VONAGE_VIDEO_HOST` (only for a non-default Video API host) aren't generated by `pnpm sync:env`. Set them in [`frontend/.env`](../frontend/.env.example) or your shell ([Network](#network)).
- **Log out button.** Set `AUTH_ENABLED=true` in `frontend/.env` to show it. The backend's own `AUTH_ENABLED` in `backend/.env` doesn't reach the frontend.

#### Value types

| Type | Description | Example |
|------|-------------|---------|
| `boolean` | Enables or disables a feature or behavior. | `true`, `false` |
| `number` | Numeric value. The description explains the expected unit. | `5000`, `10000000` |
| `string` | Single text value, usually selected from a fixed set. | `grid` |
| `string-list` | Pipe-separated list of values. | `en\|es\|it` |

---

#### Network

These are runtime/environment values and are **not** generated from `app-config.json`. Set them in [`frontend/.env`](../frontend/.env.example) or export them in your shell before running the app.

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `API_URL` | `string` | `http://localhost:3345` locally, `window.location.origin` in production | Valid URL | URL of the backend API server |
| `TUNNEL_DOMAIN` | `string` | Not set | Domain name | Public tunnel domain used when testing across devices. See [Getting Started](./GETTING_STARTED.md) |

---

#### Internationalisation

To add a string or a new language, see [Localization](./LOCALIZATION.md).

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `I18N_FALLBACK_LANGUAGE` | `string` | `en` | `en` \| `en-US` \| `es` \| `es-MX` \| `it` \| `de` \| `ja` \| `fr` | Language used when the user's locale is not supported |
| `I18N_SUPPORTED_LANGUAGES` | `string-list` | `en` | Pipe-separated list, for example `en\|es\|it` | Languages offered in the UI |

---

#### Join experience

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `BYPASS_WAITING_ROOM` | `boolean` | `false` | `true` \| `false` | Skip the waiting room and join directly |
| `ALLOW_AUDIO_ON_JOIN` | `boolean` | `true` | `true` \| `false` | Start with microphone enabled when joining |
| `ALLOW_VIDEO_ON_JOIN` | `boolean` | `true` | `true` \| `false` | Start with camera enabled when joining |
| `DEFAULT_LAYOUT_MODE` | `string` | `active-speaker` | `active-speaker` \| `grid` | Default in-room layout when a participant joins |

> **Note:** `DEFAULT_LAYOUT_MODE`, `ALLOW_AUDIO_ON_JOIN`, and `ALLOW_VIDEO_ON_JOIN` require the participant to rejoin the room to apply updated values.

---

#### Audio and video controls

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `ALLOW_CAMERA_CONTROL` | `boolean` | `true` | `true` \| `false` | Show the camera on/off toggle |
| `ALLOW_MICROPHONE_CONTROL` | `boolean` | `true` | `true` \| `false` | Show the microphone on/off toggle |
| `ALLOW_BACKGROUND_EFFECTS` | `boolean` | `true` | `true` \| `false` | Enable virtual background and blur effects |
| `ALLOW_ADVANCED_NOISE_SUPPRESSION` | `boolean` | `true` | `true` \| `false` | Enable the advanced noise-suppression toggle |
| `WAITING_ROOM_ALLOW_ADVANCED_SETTINGS` | `boolean` | `true` | `true` \| `false` | Show the Advanced Settings panel in the waiting room |

---

#### Device selection

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `WAITING_ROOM_ALLOW_DEVICE_SELECTION` | `boolean` | `true` | `true` \| `false` | Show device selectors in the waiting room |
| `MEETING_ROOM_ALLOW_DEVICE_SELECTION` | `boolean` | `true` | `true` \| `false` | Show device selectors inside the meeting room |

---

#### In-call collaboration

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `ALLOW_CAPTIONS` | `boolean` | `true` | `true` \| `false` | Enable live captions |
| `ALLOW_CAPTION_TRANSLATION` | `boolean` | `false` | `true` \| `false` | Show the Captions settings tab to translate received captions (requires `ALLOW_CAPTIONS`) |
| `ALLOW_CHAT` | `boolean` | `true` | `true` \| `false` | Enable the in-call group chat |
| `ALLOW_EMOJIS` | `boolean` | `true` | `true` \| `false` | Enable emoji reactions |
| `ALLOW_MINI_MODE` | `boolean` | `true` | `true` \| `false` | Enable Meet-style Mini Mode (Document Picture-in-Picture, desktop Chromium 116+ and Firefox 151+). Opening it automatically on tab switch needs HTTPS, so it does not happen on `http://localhost` |
| `ALLOW_SCREEN_SHARE` | `boolean` | `true` | `true` \| `false` | Enable screen sharing |

---

#### Archiving

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `ALLOW_ARCHIVING` | `boolean` | `true` | `true` \| `false` | Enable meeting recording |
| `ALLOW_POST_CALL_TRANSCRIPTION` | `boolean` | `true` | `true` \| `false` | Show the Transcribe button |
| `ARCHIVES_REFRESH_INTERVAL_MS` | `number` | `5000` | Positive integer, in milliseconds | Interval for refreshing archived meeting recordings |

---

#### Meeting room UI

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `SHOW_PARTICIPANT_LIST` | `boolean` | `true` | `true` \| `false` | Show the participant list panel |
| `ENABLE_REPORT_ISSUE` | `boolean` | `false` | `true` \| `false` | Show the in-call issue reporting tool |
| `MEETING_ROOM_ALLOW_ADVANCED_SETTINGS` | `boolean` | `true` | `true` \| `false` | Show the Advanced Settings panel inside the meeting room |
| `SHOW_VIDEO_STATS` | `boolean` | `false` | `true` \| `false` | Show overlay video stats on the waiting room |
| `NOTIFICATION_DURATION_MS` | `number` | `4000` | Positive integer, in milliseconds | Duration in-app notifications are displayed before auto-dismissing |
| `AVOID_FETCHING_APP_CONFIG` | `boolean` | `true` | `true` \| `false` | Skip fetching remote app configuration on startup |

---

#### Monitoring

A web-only setting that is not generated from `app-config.json`. Set it in [`frontend/.env`](../frontend/.env.example) or export it in your shell before building, because the value is read at build time.

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `ENABLE_RTCSTATS` | `boolean` | `false` | `true` \| `false` | Wrap the WebRTC APIs with [rtcstats-js](https://github.com/rtcstats/rtcstats) and stream a trace to rtcstats-server. Needs the backend [rtcstats settings](#rtcstats-webrtc-monitoring-optional) too |

---

#### Video quality defaults

| Variable | Type | Default | Accepted values | Description |
|----------|------|---------|-----------------|-------------|
| `DEFAULT_RESOLUTION` | `string` | `1280x720` | `1920x1080` \| `1280x960` \| `1280x720` \| `640x480` \| `640x360` \| `320x240` \| `320x180` | Format: `widthxheight` in pixels |
| `PUBLISHER_MAX_RESOLUTION` | `string` | `1920x1080` | `1920x1080` \| `1280x960` \| `1280x720` \| `640x480` \| `640x360` \| `320x240` \| `320x180` | Maximum resolution the publisher is allowed to use |
| `MIN_CUSTOM_VIDEO_BITRATE_BPS` | `number` | `5000` | Positive integer, in bps | Minimum selectable custom video bitrate in the Advanced Settings dialog |
| `MAX_CUSTOM_VIDEO_BITRATE_BPS` | `number` | `10000000` | Positive integer, in bps | Maximum selectable custom video bitrate in the Advanced Settings dialog |
| `SUPPORTED_FRAME_RATES` | `string-list` | `30\|15\|7\|1` | Pipe-separated positive integers, in fps | Frame rate options shown in the Advanced Settings video tab |

---

## UI Customization

The app theme is configured through the root `theme.json` file.

### Customize your theme

1. Edit `theme.json` at the project root with your palette/theme values.
2. Sync theme artifacts:

```bash
pnpm sync:theme-tokens
```

This command always regenerates `theme.example.json`, syncs `libs/ui/src/theme/helpers/designTokens/designTokens.json` from root `theme.json` when present, creates root `theme.json` from defaults when missing, rebuilds the Tailwind plugin, and formats the generated plugin file.

Edit both the light and the dark parts of `theme.json`. Commit `theme.json` together with the files the command updates (`theme.example.json`, `designTokens.json` and `libs/ui/src/theme/helpers/tailwind/veraUI.cjs`), and restart `pnpm dev`. Screenshot tests change too; see [Testing › Screenshot tests](./TESTING.md#screenshot-tests).
