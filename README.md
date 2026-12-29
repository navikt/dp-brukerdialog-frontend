# dp-brukerdialog-frontend

Brukerdialog er et frontend-applikasjon for dagpengersøknad.

## Kom i gang

0. Kjør `npm install -g pnpm@latest-10` for å installere pnpm.
1. Kjør `nvm install` for å installere riktig node versjon.
2. Kjør `nvm use` for å bruke node versjon du har installert.
3. Kjør `pnpm install` for å installere avhengigheter.
4. Kjør `pnpm run copy-env` for å kopiere `.env.example` til `.env`.

## Starte dev server:

For å starte utviklingsserveren, kjør `pnpm run dev`

## Kjøre localhost med dev-backend

1. På `.env`, sett `USE_MSW` til false
2. Kjør `pnpm run token` for å generere en token
3. Kjør `pnpm run dev` for å starte appen

Installer Chromium med `pnpm exec playwright install chromium` før du kjører `pnpm run token`
første gang. Scriptet henter `DP_SOKNAD_ORKESTRATOR_TOKEN` via ID-porten med Chromium i
bakgrunnen. De andre tokenene hentes fra TokenX uten nettleser. Scriptet lagrer tokenene i `.env`.

For å kjøre som saksbehandler, bruk `pnpm run token:saksbehandler`. Scriptet åpner Chromium med en
egen lokal nettleserprofil. Logg inn selv hvis du blir bedt om det. Når tokenet er hentet, setter
scriptet `APP_MODUS=saksbehandler` i `.env`.
`pnpm run token` tømmer `APP_MODUS` når innbyggertokenene er hentet. Start utviklingsserveren på
nytt hvis den allerede kjører.

## IntelliJ Prettier and Eslint configuration

1. Set Prettier as the default formatter:
   1. Preferences > Settings > Languages & Frameworks > JavaScript / TypeScript > Prettier
   2. Select Automatic ESLint Configuration
   3. Select Run on save
2. Enable “On Save” Formatting:
   1. Go to: Preferences / Settings > Tools > Actions on Save
   2. Enable: Run Prettier, Reformat code and Optimize imports
3. In Settings > Languages & Frameworks > JavaScript > Code Quality Tools > ESLint
   1. Select Automatic ESLint Configuration
   2. Select Run eslint --fix on save

## Testing

1. Unit testing `pnpm run test`
2. Test coverage `pnpm run coverage`
3. Vitest ui `npx vitest --ui`
