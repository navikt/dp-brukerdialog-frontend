import { createInstance } from "i18next";
import { beforeAll, describe, expect, it } from "vitest";
import { Dokumentasjonskrav, DokumentasjonskravType } from "./dokumentasjon.types";
import { hentDokumentasjonskravVisningstittel } from "./dokumentasjonskrav.utils";
import en from "./locales/en.json";
import nb from "./locales/nb.json";
import nn from "./locales/nn.json";

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: "en",
    fallbackLng: "nb",
    resources: {
      nb: { dokumentasjon: nb },
      nn: { dokumentasjon: nn },
      en: { dokumentasjon: en },
    },
  });
});

function lagKrav(type: DokumentasjonskravType, tittel?: string): Dokumentasjonskrav {
  return {
    id: "krav",
    spørsmålId: "spørsmål",
    skjemakode: "T3",
    seksjonId: "seksjon",
    type,
    tittel,
  };
}

describe("hentDokumentasjonskravVisningstittel", () => {
  it.each<[DokumentasjonskravType, string]>([
    [DokumentasjonskravType.Tjenestebevis, "Certificate of military service"],
    [DokumentasjonskravType.Utdanning, "Documentation of end date for education"],
    [
      DokumentasjonskravType.ReellArbeidssøkerKanIkkeJobbeHeltidOgDeltid,
      "Confirmation from relevant personnel that you can only work part-time",
    ],
    [
      DokumentasjonskravType.ReellArbeidssøkerKanIkkeJobbeHeleNorge,
      "Confirmation from relevant personnel that you cannot work anywhere in Norway",
    ],
    [
      DokumentasjonskravType.ReellArbeidssøkerKanIkkeTaAlleTyperArbeid,
      "Confirmation from a doctor or other practitioner that you are unable to accept all kinds of work",
    ],
  ])("oversetter statisk tittel for %s", (type, forventetTittel) => {
    const krav = lagKrav(type, "Lagret tittel");
    expect(hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT("en"))).toBe(forventetTittel);
    expect(krav.tittel).toBe("Lagret tittel");
  });

  it.each<[DokumentasjonskravType, string]>([
    [DokumentasjonskravType.Barn, "Fødselsattest/bostedsbevis for Test Testesen"],
    [DokumentasjonskravType.ArbeidsforholdArbeidsavtale, "Arbeidsavtale - Testbedrift"],
    [DokumentasjonskravType.AnnenPengestøtteFraAndreEøsLand, "Pengestøtte - Sykepenger - SVERIGE"],
  ])("beholder dynamisk tittel for %s når interpolasjonsverdiene mangler", (type, tittel) => {
    const krav = lagKrav(type, tittel);
    expect(hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT("en"))).toBe(tittel);
  });

  it("beholder manglende tittel for dynamiske krav", () => {
    const krav = lagKrav(DokumentasjonskravType.Barn);
    expect(hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT("en"))).toBeUndefined();
  });
});
