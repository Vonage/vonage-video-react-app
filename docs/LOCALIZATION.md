# Localization

The web app uses [i18next](https://www.i18next.com/) with [react-i18next](https://react.i18next.com/). Every user-facing string lives in one JSON file per language in `frontend/src/locales/`, and components read it through `useTranslation()`.

> Back to the [README](../README.md).

## Shipped languages

| Code | Language | File |
|---|---|---|
| `en` | English | `en.json` |
| `en-US` | English (US) | `en.json` |
| `de` | Deutsch (also `de-DE`, `de-AT`, `de-CH`) | `de.json` |
| `it` | Italiano | `it.json` |
| `es` | Español | `es.json` |
| `es-MX` | Español (México) | `es-MX.json` |
| `ja` | 日本語 | `ja.json` |
| `fr` | Français | `fr.json` |

The iOS app ships the same languages except French, and its translations come from these files.

## Choosing which languages the app offers

Set `localizationSettings.supportedLanguages` and `localizationSettings.fallbackLanguage` in [`app-config.json`](../app-config.json), then run `pnpm sync:env` and restart `pnpm dev`. See [Configuration › Internationalisation](./CONFIGURATION.md#internationalisation). Both values must be one of the codes above; any other value is rejected when the app starts.

## How the language is picked

1. **On load**, `frontend/src/locales/detectLanguage` matches the browser's language against the supported languages: first the exact tag (`es-MX`), then its base language (`es-AR` → `es`), then each language in the browser's preference list in the same way. If nothing matches, it uses the fallback language.
2. **The language selector** in the banner lists the supported languages and switches immediately. The choice isn't stored, so a reload goes back to the detected language.
3. **A key missing in the current language** shows the fallback language's text.

## Adding a string

1. Add the key to `en.json`. Keys are flat and dotted, scoped by feature, for example `archiveList.download`. Values can take parameters: `"Recording {{index}}"`.
2. Add the same key to **every** other locale file, translated into that language. Copying the English text is not a placeholder. Product names that aren't translated in that language (for example "WebRTC") may stay as they are.
3. Use it in a component:

   ```tsx
   const { t } = useTranslation();

   return <span>{t('archiveList.archive.index', { index: 2 })}</span>;
   ```

`frontend/src/locales/localeParity.spec.ts` fails when a locale is missing a key from `en.json` or has one that `en.json` doesn't. It can't tell when a value is still in English.

## Adding a language

1. Add the code to the `Lang` enum in `libs/common/src/schemas/Lang.schema.ts`.
2. Create `frontend/src/locales/<code>.json` with every key from `en.json`, translated.
3. Register it in `frontend/src/locales/index.ts`. Add regional codes that should share the file, the way `de-AT` uses `de.json`.
4. Add it to `locales` in `frontend/src/locales/localeParity.spec.ts`.
5. Add an option (name in its own language, and a [Vivid](https://vivid.vonage.com/icons/icons-gallery/) flag icon) to `languageOptions` in `frontend/src/components/LanguageSelector/LanguageSelector.tsx`.
6. Add the code to `localizationSettings.supportedLanguages` in `app-config.json` and run `pnpm sync:env`.
7. Add it to the accepted values in [Configuration › Internationalisation](./CONFIGURATION.md#internationalisation) and to the table above.
8. Run `pnpm test:frontend localeParity.spec` and `pnpm test:frontend detectLanguage.spec`.

Changing `libs/common` also changes its package hash. See [Contributing › Git hooks](./CONTRIBUTING.md#git-hooks).
