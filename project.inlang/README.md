# Oversetting av søknaden med Fink

Dagpengesøknaden i `dp-brukerdialog-frontend` bruker i18next til språkvalg og
oversettelser. Tekstene er lagret som nøkkel–verdi-par i JSON-filer i kodebasen.
Inlang kobler filene til [Fink-editoren](https://fink.inlang.com/?repo=https%3A%2F%2Fgithub.com%2Fnavikt%2Fdp-brukerdialog-frontend%2F&branch=main&project=project.inlang),
slik at de kan redigeres uten å endre kode.

Tekstene kan oppdateres direkte i JSON-filene eller via Fink. Endringer i Fink må
pushes til GitHub før de er lagret i repositoriet.

## i18n-oppsett

Oppsettet ligger i [app/i18n/index.ts](../app/i18n/index.ts). Her defineres blant
annet standardspråk (`defaultLanguage`), støttede språk (`supportedLanguages`) og
etterbehandling av tekst (`postProcess`).

Vi støtter bokmål (`nb`), nynorsk (`nn`) og engelsk (`en`), med bokmål som
standardspråk og reservespråk når en oversettelse mangler.

Namespaces grupperer tekster etter seksjon. I tillegg har vi namespacet `felles`
for tekster som brukes på tvers av søknaden:

- Felles tekster ligger i [app/i18n/locales](../app/i18n/locales).
- Seksjonstekster ligger i seksjonens `locales`-mappe under
  [app/seksjon](../app/seksjon), eventuelt under en versjonsmappe.
- Hver `locales`-mappe har én fil per språk: `nb.json`, `nn.json` og `en.json`.

### Finn oversettelsesnøkkelen i søknaden

`postProcess` lar oss etterbehandle oversatte tekster med egne plugins. Pluginen
`visTNøkkel` brukes til å identifisere nøkkelen til teksten som vises i søknaden.

I dev-miljøet kan du trykke på **Vis oversettelsesnøkler**. Da vises T-merker ved
tekstene. Hold pekeren over et merke for å se nøkkelen, eller klikk på det for å
kopiere den. Nøkkelen inkluderer seksjonens visningsnavn, slik at teksten er
lettere å finne i Fink.

## Versjonering

Når vi legger til eller fjerner spørsmål i søknaden, må den aktuelle seksjonen
versjoneres. Hver versjon har sin egen `locales`-mappe, slik at vi kan vise riktig
tekst basert på hvilken versjon av seksjonen brukeren er på.

Eksempel fra Arbeidsforhold v1:

```tsx
export function ArbeidsforholdViewV1() {
  const { t } = useTranslation("arbeidsforhold/v1");
}
```

`useTranslation` tar inn namespace og versjon, her `arbeidsforhold/v1`.

## Inlang-oppsett

Konfigurasjonen for Inlang og Fink ligger i [settings.json](./settings.json).
`baseLocale` angir kildespråket, og `locales` angir språkene som kan redigeres.
Pluginen `plugin.inlang.i18next` kobler visningsnavn i Fink til JSON-filene gjennom
`pathPattern`.

Når vi oppretter en ny seksjon eller en ny versjon, må konfigurasjonen oppdateres
slik at Fink peker til riktig mappe. Arbeidsforhold v3 og v4 har hver sin oppføring:

```json
{
  "#Arbeidsforhold": "./app/seksjon/arbeidsforhold/v3/locales/{locale}.json",
  "#ArbeidsforholdV4": "./app/seksjon/arbeidsforhold/v4/locales/{locale}.json"
}
```

`{locale}` erstattes med `nb`, `nn` eller `en`. Tekstendringer under
`#Arbeidsforhold` gjelder bare v3, og tekstendringer under `#ArbeidsforholdV4`
gjelder bare v4.

Visningsnavnene i Fink bestemmer ikke hvilken versjon søkeren ser. Appen henter
tekstene fra `arbeidsforhold/v3` eller `arbeidsforhold/v4` ut fra seksjonens versjon.

## Tilgang

Redaktører trenger en GitHub-bruker tilknyttet Nav-organisasjonen og skrivetilgang
til repositoriet. Hvis du ikke har en GitHub-bruker tilknyttet Nav, kan du opprette
en via MyApps.

En administrator kan gi tilgang i repositoriet under **Settings → Collaborators
and teams → Add people**.

## Slik oversetter du søknaden

Utviklere kan endre tekst direkte i kodebasen. Designere og andre redaktører kan
følge disse stegene:

1. Åpne [GitHub-repositoriet](https://github.com/navikt/dp-brukerdialog-frontend),
   og klikk på **Branches**.
2. Klikk på **New branch**. Velg `main` som **Source**, og gi branchen et navn som
   starter med `oversetting-`, for eksempel `oversetting-tekster-03-12-26`.
3. Åpne [Fink-editoren](https://fink.inlang.com/?repo=https%3A%2F%2Fgithub.com%2Fnavikt%2Fdp-brukerdialog-frontend%2F&branch=main&project=project.inlang),
   og logg inn med GitHub.
4. Velg branchen du opprettet, øverst på siden. Lenken åpner `main`, så sjekk
   branchvalget før du begynner å redigere.
5. Finn seksjonen og teksten du vil endre, og oppdater de aktuelle språkene.
   Bevar oversettelsesnøkler, variabler som `{{navn}}` og eventuell HTML-markering.
   Be en utvikler om hjelp hvis disse må endres.
6. Klikk på **Push** nederst på siden for å lagre endringene i GitHub. Du kan pushe
   så mange ganger du ønsker underveis.
7. Når du er ferdig, åpner du [Pull requests](https://github.com/navikt/dp-brukerdialog-frontend/pulls)
   i GitHub.
8. Klikk på **Compare & pull request** hvis GitHub foreslår branchen din. Hvis
   forslaget ikke vises, klikker du på **New pull request**.
9. Kontroller at **base** er `main`, og at **compare** er branchen din.
10. Klikk på **Create pull request**, legg inn en beskrivelse av endringene, og
    bekreft med **Create pull request**.
11. Gi beskjed til en utvikler når tekstene er klare til gjennomgang og testing.

### Test tekstene i dev

Push til en branch som starter med `oversetting` starter bygg og tester, og
deployer til dev hvis disse lykkes. Du kan følge statusen under
[Actions](https://github.com/navikt/dp-brukerdialog-frontend/actions).

Dev er et delt miljø: en annen deploy kan overskrive versjonen du tester. Avtal
derfor testing med en utvikler. Tekstene blir ikke publisert til produksjon før
endringene er merget til `main` og produksjonsdeployen har lykkes.
