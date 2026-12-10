import type { TFunction } from "i18next";
import { finnLandnavnMedLocale } from "~/utils/land.utils";
import { Dokumentasjonskrav, DokumentasjonskravType } from "./dokumentasjon.types";

const visningstittelNøkler: Record<DokumentasjonskravType, string> = {
  [DokumentasjonskravType.Barn]: "titler.barn",
  [DokumentasjonskravType.ArbeidsforholdArbeidsavtale]: "titler.arbeidsavtale",
  [DokumentasjonskravType.ArbeidsforholdArbeidsgiverenMinHarSagtMegOpp]: "titler.oppsigelse",
  [DokumentasjonskravType.ArbeidsforholdJegHarSagtOppSelv]: "titler.oppsigelse",
  [DokumentasjonskravType.ArbeidsforholdAvskjedigelse]: "titler.avskjedigelse",
  [DokumentasjonskravType.ArbeidsforholdRedusertArbeidstid]: "titler.redusertArbeidstid",
  [DokumentasjonskravType.ArbeidsforholdOppsigelseFraBostyrerEllerKonkursforvalter]:
    "titler.oppsigelseFraBostyrer",
  [DokumentasjonskravType.ArbeidsforholdPermitteringsvarsel]: "titler.permitteringsvarsel",
  [DokumentasjonskravType.ArbeidsforholdRotasjon]: "titler.rotasjonsordning",
  [DokumentasjonskravType.ArbeidsforholdAnnetEØSLand]: "titler.arbeidsinntektAnnetEøsLand",
  [DokumentasjonskravType.Tjenestebevis]: "titler.tjenestebevis",
  [DokumentasjonskravType.Utdanning]: "titler.utdanning",
  [DokumentasjonskravType.ReellArbeidssøkerKanIkkeJobbeHeltidOgDeltid]:
    "titler.kanIkkeJobbeHeltidOgDeltid",
  [DokumentasjonskravType.ReellArbeidssøkerKanIkkeJobbeHeleNorge]: "titler.kanIkkeJobbeHeleNorge",
  [DokumentasjonskravType.ReellArbeidssøkerKanIkkeTaAlleTyperArbeid]:
    "titler.kanIkkeTaAlleTyperArbeid",
  [DokumentasjonskravType.AnnenPengestøtteFraAndreEøsLand]: "titler.pengestøtteEøs",
  [DokumentasjonskravType.AnnenPengestøtteFraNorgePensjonFraAndre]: "titler.pengestøtteNorge",
  [DokumentasjonskravType.AnnenPengestøtteFraNorgePengestøtteFraGff]: "titler.pengestøtteNorge",
  [DokumentasjonskravType.AndreUtbetalingerEllerGoderFraTidligereArbeidsgiver]:
    "titler.utbetalingerFraArbeidsgiver",
};

export function hentDokumentasjonskravVisningstittel(
  dokumentasjonskrav: Dokumentasjonskrav,
  t: TFunction,
  språk?: string
) {
  const nøkkel = visningstittelNøkler[dokumentasjonskrav.type];
  const parametre = dokumentasjonskrav.tittelParametre;

  switch (dokumentasjonskrav.type) {
    case DokumentasjonskravType.Barn:
      return parametre?.navn !== undefined
        ? t(parametre.redigertBarn ? "titler.redigertBarn" : nøkkel, {
            ns: "dokumentasjon",
            navn: parametre.navn,
          })
        : dokumentasjonskrav.tittel;

    case DokumentasjonskravType.ArbeidsforholdArbeidsavtale:
    case DokumentasjonskravType.ArbeidsforholdArbeidsgiverenMinHarSagtMegOpp:
    case DokumentasjonskravType.ArbeidsforholdJegHarSagtOppSelv:
    case DokumentasjonskravType.ArbeidsforholdAvskjedigelse:
    case DokumentasjonskravType.ArbeidsforholdRedusertArbeidstid:
    case DokumentasjonskravType.ArbeidsforholdOppsigelseFraBostyrerEllerKonkursforvalter:
    case DokumentasjonskravType.ArbeidsforholdPermitteringsvarsel:
    case DokumentasjonskravType.ArbeidsforholdRotasjon:
      return parametre?.bedrift !== undefined
        ? t(nøkkel, { ns: "dokumentasjon", bedrift: parametre.bedrift })
        : dokumentasjonskrav.tittel;

    case DokumentasjonskravType.ArbeidsforholdAnnetEØSLand:
      return parametre?.landkode
        ? t(nøkkel, {
            ns: "dokumentasjon",
            land: finnLandnavnMedLocale(parametre.landkode, språk),
          })
        : dokumentasjonskrav.tittel;

    case DokumentasjonskravType.AnnenPengestøtteFraAndreEøsLand:
      return parametre?.støtteType && parametre.landkode
        ? t(nøkkel, {
            ns: "dokumentasjon",
            støtteType: t(`støttetyper.${parametre.støtteType}`, { ns: "dokumentasjon" }),
            land: finnLandnavnMedLocale(parametre.landkode, språk).toUpperCase(),
          })
        : dokumentasjonskrav.tittel;

    case DokumentasjonskravType.AnnenPengestøtteFraNorgePensjonFraAndre:
    case DokumentasjonskravType.AnnenPengestøtteFraNorgePengestøtteFraGff:
      return parametre?.støtteType
        ? t(nøkkel, {
            ns: "dokumentasjon",
            støtteType: t(`støttetyper.${parametre.støtteType}`, { ns: "dokumentasjon" }),
            hvem: parametre.hvem !== undefined ? ` (${parametre.hvem})` : "",
          })
        : dokumentasjonskrav.tittel;

    case DokumentasjonskravType.AndreUtbetalingerEllerGoderFraTidligereArbeidsgiver:
      return parametre?.navn !== undefined
        ? t(nøkkel, { ns: "dokumentasjon", navn: parametre.navn })
        : dokumentasjonskrav.tittel;

    default:
      return nøkkel ? t(nøkkel, { ns: "dokumentasjon" }) : dokumentasjonskrav.tittel;
  }
}
