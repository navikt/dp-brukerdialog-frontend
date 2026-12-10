import { createInstance } from "i18next";
import { beforeAll, describe, expect, it } from "vitest";
import { lagDokumentasjonskrav } from "../arbeidsforhold/v3/arbeidsforhold.dokumentasjonskrav.utils";
import {
  arbeidsgiverenMinHarSagtMegOpp,
  rotasjon,
} from "../arbeidsforhold/v3/arbeidsforhold.komponenter";
import {
  Dokumentasjonskrav,
  DokumentasjonskravTittelParametre,
  DokumentasjonskravType,
} from "./dokumentasjon.types";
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
  it.each(Object.values(DokumentasjonskravType))(
    "oversetter %s til alle språk uten å endre lagrede data",
    (type) => {
      const krav = {
        ...lagKrav(type, "Lagret tittel"),
        tittelParametre: {
          navn: "Test Testesen",
          bedrift: "Testbedrift",
          landkode: "SWE",
          støtteType: "sykepenger",
          hvem: "Testutbetaler",
        } satisfies DokumentasjonskravTittelParametre,
      };
      const lagret = JSON.stringify(krav);

      for (const språk of ["nb", "nn", "en"]) {
        const tittel = hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT(språk), språk);
        expect(tittel).not.toBe("Lagret tittel");
        expect(tittel).not.toMatch(/^(titler|støttetyper)\./);
        expect(tittel).not.toContain("{{");
      }
      expect(JSON.stringify(krav)).toBe(lagret);
    }
  );

  it.each<[DokumentasjonskravType, DokumentasjonskravTittelParametre, string, string, string]>([
    [
      DokumentasjonskravType.Barn,
      { navn: "Test Testesen" },
      "Fødselsattest/bostedsbevis for Test Testesen",
      "Fødselsattest/bustadbevis for Test Testesen",
      "Birth certificate / documentation of residency for Test Testesen",
    ],
    [
      DokumentasjonskravType.Barn,
      { navn: "Test Testesen", redigertBarn: true },
      "Dokumentasjon for Test Testesen",
      "Dokumentasjon for Test Testesen",
      "Documentation for Test Testesen",
    ],
    [
      DokumentasjonskravType.ArbeidsforholdArbeidsavtale,
      { bedrift: "Testbedrift" },
      "Arbeidsavtale - Testbedrift",
      "Arbeidsavtale - Testbedrift",
      "Employment contract - Testbedrift",
    ],
    [
      DokumentasjonskravType.ArbeidsforholdAnnetEØSLand,
      { landkode: "SWE" },
      "Arbeidsinntekt og arbeidstimer fra et annet EØS-land - Sverige",
      "Arbeidsinntekt og arbeidstimar frå eit anna EØS-land - Sverige",
      "Employment income and working hours from another EEA country - Sweden",
    ],
    [
      DokumentasjonskravType.AnnenPengestøtteFraAndreEøsLand,
      { støtteType: "sykepenger", landkode: "SWE" },
      "Pengestøtte fra andre EØS-land - Sykepenger (SVERIGE)",
      "Pengestøtte frå andre EØS-land - Sjukepengar (SVERIGE)",
      "Financial support from other EEA countries - Sickness benefit (SWEDEN)",
    ],
    [
      DokumentasjonskravType.AnnenPengestøtteFraNorgePensjonFraAndre,
      { støtteType: "pensjonFraAndreEnnNav", hvem: "Testutbetaler" },
      "Pengestøtte fra Norge - Pensjon fra andre enn Nav (Testutbetaler)",
      "Pengestøtte frå Noreg - Pensjon frå andre enn Nav (Testutbetaler)",
      "Financial support from Norway - Pension from someone other than Nav (Testutbetaler)",
    ],
    [
      DokumentasjonskravType.AnnenPengestøtteFraNorgePengestøtteFraGff,
      { støtteType: "dagpengerUnderArbeidsledighetEllerGarantiLottForFiskere" },
      "Pengestøtte fra Norge - Dagpenger under arbeidsledighet eller garanti-lott for fiskere",
      "Pengestøtte frå Noreg - Dagpengar under arbeidsløyse eller garanti-lott for fiskarar",
      "Financial support from Norway - Unemployment benefit or guaranteed minimum income for fishers",
    ],
  ])(
    "bevarer interpolasjonsverdier for %s ved språkbytte",
    (type, tittelParametre, bokmål, nynorsk, engelsk) => {
      const krav = { ...lagKrav(type, "Lagret tittel"), tittelParametre };
      expect(hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT("nb"), "nb")).toBe(bokmål);
      expect(hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT("nn"), "nn")).toBe(nynorsk);
      expect(hentDokumentasjonskravVisningstittel(krav, i18n.getFixedT("en"), "en")).toBe(engelsk);
      expect(krav.tittel).toBe("Lagret tittel");
    }
  );

  it("bevarer arbeidsforholdets tittelparametre gjennom serialisering", () => {
    const krav = lagDokumentasjonskrav(
      i18n.getFixedT("en"),
      rotasjon,
      arbeidsgiverenMinHarSagtMegOpp,
      "Testbedrift",
      "SWE"
    );
    const lagredeKrav: Dokumentasjonskrav[] = JSON.parse(JSON.stringify(krav));
    expect(lagredeKrav).toHaveLength(4);

    for (const dokumentasjonskrav of lagredeKrav) {
      const erEøsKrav =
        dokumentasjonskrav.type === DokumentasjonskravType.ArbeidsforholdAnnetEØSLand;
      expect(dokumentasjonskrav.tittelParametre).toEqual(
        erEøsKrav ? { landkode: "SWE" } : { bedrift: "Testbedrift" }
      );
      const tittel = hentDokumentasjonskravVisningstittel(
        dokumentasjonskrav,
        i18n.getFixedT("nn"),
        "nn"
      );
      expect(tittel).toContain(erEøsKrav ? "Sverige" : "Testbedrift");
    }
  });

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
