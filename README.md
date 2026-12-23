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

Nye arbeidsforhold-seksjoner bruker v4 i dev (`APP_ENV=dev`) og lokalt med
`IS_LOCALHOST=true`. I prod (`APP_ENV=prod`) bruker nye seksjoner v3.
Lagrede seksjoner beholder versjonen de ble opprettet med.

I v4 vises hentede arbeidsforhold etter at søkeren har svart på spørsmålene
om arbeidstid og arbeidssted. De må fylles ut eller fjernes før søkeren kan
gå videre. Hvis søkeren ikke har jobbet de siste 36 månedene, blir ingen
arbeidsforhold med i søknaden.

## Kjøre localhost med dev-backend

1. På `.env`, sett `USE_MSW` til false
2. Kjør `pnpm run token` for å generere en token
3. Kjør `pnpm run dev` for å starte appen

Token-scriptet bruker Playwright for token med ID-porten som issuer. Installer Chromium med
`pnpm exec playwright install chromium` første gang. Scriptet velger «TestID på nivå høyt»,
fyller inn valgt ident og autentiserer automatisk uten synlig nettleservindu. Tokenet lagres i `.env`.
Andre token hentes som før uten nettleser.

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
