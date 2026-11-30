# Vonage Video API Reference App for React

<img src="https://developer.nexmo.com/assets/images/Vonage_Nexmo.svg" height="48px" alt="Nexmo is now known as Vonage" />

The Vonage Video API Reference App for React (VERA) is an open-source video conferencing app built with the [Vonage Video API](https://developer.vonage.com/en/video/client-sdks/web/overview) and React, maintained by the Vonage Video team. Deploy it as it is, turn its features on or off, apply your brand's theme, and extend it for your use case. It ships with OIDC sign-in, security headers, rate limiting and end-to-end tests on every change. See [Features › Why build on it](./docs/FEATURES.md#why-build-on-it).

Also available for [iOS](https://github.com/Vonage/vonage-video-ios-app) and [Android](https://github.com/Vonage/vonage-video-android-app). All three apps share the backend in this repository. New to Vonage? [Sign up for a Vonage API account](https://dashboard.vonage.com/?utm_source=DEV_REL&utm_medium=github&utm_campaign=vonage-video-react-app) and get some free credit to get you started.

<img src="docs/assets/Welcome.png" alt="Screenshot of the VERA landing page" width="720" />

## Requirements

| Requirement | Version |
|---|---|
| Node.js | 22 |
| Package manager | [pnpm](https://pnpm.io) 12 or newer, see [Getting Started](./docs/GETTING_STARTED.md#1-install-the-tools) |
| Version manager (optional) | [nvm](https://github.com/creationix/nvm) |
| Vonage Video SDK | `@vonage/client-sdk-video` 2.36.0 |
| ![Chrome icon](/docs/assets/chrome.svg) Chrome, ![Firefox icon](/docs/assets/ff.svg) Firefox, ![Edge icon](/docs/assets/edge.svg) Edge, ![Opera icon](/docs/assets/opera.svg) Opera, ![Safari icon](/docs/assets/safari.svg) Safari | Latest release |
| Minimum device width | 360px |
| Media Processors | Chromium-based browsers only (see [OT.hasMediaProcessorSupport](https://vonage.github.io/video-docs/video-js-reference/latest/OT.html#hasMediaProcessorSupport)) |

## Running locally

You need a Vonage application with Video turned on, and its private key. [Getting Started](./docs/GETTING_STARTED.md#2-create-a-vonage-application) shows how to create one.

```bash
pnpm install
cp backend/.env.example backend/.env   # add your application ID, private key and a secret
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173), create a room, allow your camera and microphone, then open the room link in a second tab. When both tabs show both videos, the app is running.

[Getting Started](./docs/GETTING_STARTED.md) walks through every step, including exactly what goes in `backend/.env`.

**Building the iOS or Android app?** They need this backend. Run it on your machine ([Backend for the Android or iOS app](./docs/GETTING_STARTED.md#backend-for-the-android-or-ios-app)) or put it online ([Deploy to Vonage Cloud Runtime](./docs/DEPLOY_VCR.md)), then use its URL as the app's base API URL.

## Features

Vonage Video SDK capabilities this app demonstrates, grouped the same way as the cross-platform [VERA feature matrix](https://api.support.vonage.com/hc/en-us/articles/25623618204444-What-is-the-Vonage-Video-Reference-App). Every feature can be turned on or off in [Configuration](./docs/CONFIGURATION.md). [Features](./docs/FEATURES.md) has larger screenshots and more detail.

| Category | Feature | Description | Screenshot |
|---|---|---|---|
| Core | Basic Audio/Video | Calls of around 100 participants, with active speaker detection. | — |
| Core | Mute/Unmute | Toggle the local microphone and camera during a call. | — |
| Core | Screen Sharing | Share your screen; viewers can zoom in and out where media processors are supported. | — |
| Core | Text Chat | Exchange text messages with other participants during a session. | — |
| Core | Layouts | Switch between active speaker, screen share and grid; the display adapts as participants join, leave and speak. | — |
| Core | Mini Mode | Keep the call in a floating window (Document Picture-in-Picture, desktop Chromium 116+ and Firefox 151+). | — |
| Pre-Call | Landing Page | Create a new meeting room or join an existing one. | <img src="docs/assets/Welcome.png" width="80" alt="Landing page"> |
| Pre-Call | Waiting Room | Preview your camera and microphone, choose devices, and set your name before joining. | <img src="docs/assets/WaitingRoom.png" width="80" alt="Waiting room"> |
| Participant Management | Participant List | View everyone in the call with an audio on/off indicator. | <img src="docs/assets/ParticipantList.png" width="80" alt="Participant list"> |
| Participant Management | Mute Participants | Mute other participants during the meeting. | <img src="docs/assets/MutingParticipant.png" width="80" alt="Muting a participant"> |
| Reactions | Reactions (emoji) | Send and receive emoji reactions during a session. | <img src="docs/assets/Emojis.png" width="80" alt="Emoji reactions"> |
| Background & Effects | Background Blur | Blur the background behind the local participant in real time. | <img src="docs/assets/BGEffects.png" width="80" alt="Video effects"> |
| Background & Effects | Background Replacement | Replace the background with a predefined or uploaded image in real time. | <img src="docs/assets/BGEffects.png" width="80" alt="Video effects"> |
| Captions & Accessibility | Live Captions | Real-time speech-to-text captions during the call, with optional translation (private beta). | — |
| Captions & Accessibility | Post-call Transcription | Transcribe the meeting with individual archiving; download the transcript after the call. | <img src="docs/assets/Transcribing.png" width="80" alt="Transcription"> |
| Recording | Archiving (Cloud Recording) | Start, stop, and download composed recordings of the meeting. | <img src="docs/assets/Archiving.png" width="80" alt="Recording"> |
| Audio | Noise Suppression | Reduce background noise from the local microphone during a call. | <img src="docs/assets/NoiseSupression.png" width="80" alt="Noise suppression"> |
| Audio | Device Selection | Choose the camera, microphone and speakers in the waiting room and during the call. | <img src="docs/assets/DeviceSelector.png" width="80" alt="Device selector"> |
| Settings | Advanced Settings | Fine-grained control over video, audio and metrics in the waiting room and the meeting room. | <img src="docs/assets/Settings.png" width="80" alt="Advanced settings"> |
| Support | Report Issue | Let participants file in-call issues. | <img src="docs/assets/ReportIssue.png" width="80" alt="Report issue"> |
| Post-Call | Goodbye Page | Return to the landing page, rejoin the room, and download recordings. | <img src="docs/assets/Goodbye.png" width="80" alt="Goodbye page"> |

## Next steps

| I want to… | Read |
|---|---|
| Set up and run the app step by step | [Getting Started](./docs/GETTING_STARTED.md) |
| Turn features on or off, change the theme or the languages | [Configuration](./docs/CONFIGURATION.md) |
| Deploy to production | [Deploy to Vonage Cloud Runtime](./docs/DEPLOY_VCR.md) |
| Require users to sign in | [Authentication](./docs/AUTHENTICATION.md) |
| Run the tests | [Testing](./docs/TESTING.md) |
| Understand how the code is organised | [Architecture](./docs/ARCHITECTURE.md) |

## Documentation

| Guide | Description |
|---|---|
| [Getting Started](./docs/GETTING_STARTED.md) | Install, configure and run the app on your machine, then test it on other devices |
| [Features](./docs/FEATURES.md) | Every feature with a screenshot, and why to build on VERA |
| [Configuration](./docs/CONFIGURATION.md) | Feature flags, languages, theme, and every backend and frontend setting |
| [Deploy to Vonage Cloud Runtime](./docs/DEPLOY_VCR.md) | Deploy to production from GitHub Actions or from your machine |
| [Authentication](./docs/AUTHENTICATION.md) | Turn sign-in on, and how the OIDC/BFF sign-in works |
| [Testing](./docs/TESTING.md) | Unit tests, end-to-end tests and screenshot tests |
| [Architecture](./docs/ARCHITECTURE.md) | Nx workspace structure, projects, libraries and their boundaries |
| [Localization](./docs/LOCALIZATION.md) | Shipped languages, adding strings and adding a language |
| [Session Migration](./docs/SESSION_MIGRATION.md) | Server rotation support and archive recovery |
| [Code Style](./docs/CODE_STYLE.md) | Linting, formatting, file names and doc generation |
| [Known Issues](./docs/KNOWN_ISSUES.md) | Known issues and workarounds |
| [Dependencies](./docs/DEPENDENCIES.md) | Third-party dependency information |

## Getting Help

- Open an issue on this repository: [GitHub issues](https://github.com/Vonage/vonage-video-react-app/issues)
- Tweet at us: [@VonageDev on Twitter](https://twitter.com/VonageDev)
- [Join the Vonage Developer Community Slack](https://developer.vonage.com/community/slack)
- Email support: [support@api.vonage.com](mailto:support@api.vonage.com)

## Contributing

We welcome contributions from the community. Read the [Contributing guide](https://github.com/Vonage/vonage-video-react-app/blob/main/docs/CONTRIBUTING.md) and our [Code of Conduct](https://github.com/Vonage/vonage-video-react-app/blob/main/CODE_OF_CONDUCT.md) before you start.

This repository is maintained by the Vonage Video team. See [MAINTAINERS.md](https://github.com/Vonage/vonage-video-react-app/blob/main/MAINTAINERS.md). The team's CI and shared deployments are described in [Vonage CI](https://github.com/Vonage/vonage-video-react-app/blob/main/docs/VONAGE_CI.md).

## Further Reading

- Developer documentation: <https://developer.vonage.com>
