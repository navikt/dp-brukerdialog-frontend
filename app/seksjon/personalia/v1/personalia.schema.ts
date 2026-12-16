import { z } from "zod";
import {
  adresselinje1FraPdl,
  adresselinje2FraPdl,
  adresselinje3FraPdl,
  alderFraPdl,
  avreiseDatoFra,
  avreiseDatoTil,
  bostedsland,
  etternavnFraPdl,
  folkeregistrertAdresseErNorgeStemmerDet,
  fornavnFraPdl,
  fødselsnummerFraPdl,
  handling,
  hvorforReistDuFraNorge,
  kontonummerFraKontoregister,
  landFraPdl,
  landkodeFraPdl,
  mellomnavnFraPdl,
  pdfGrunnlag,
  lagPersonaliaBostedslandKomponenter,
  lagPersonaliaKomponenter,
  PersonaliaSvar,
  postnummerFraPdl,
  poststedFraPdl,
  reisteDuHjemTilLandetDuBorI,
  reisteDuITaktMedRotasjon,
  reistTilbakeTilBostedslandet,
  seksjonsvar,
} from "./personalia.komponenter";
import { fallbackT } from "~/i18n";
import { valider } from "~/utils/validering.utils";

export const personaliaSchema = z
  .object({
    [seksjonsvar]: z.string().optional(),
    [pdfGrunnlag]: z.string().optional(),
    [fornavnFraPdl]: z.string().optional(),
    [mellomnavnFraPdl]: z.string().optional(),
    [etternavnFraPdl]: z.string().optional(),
    [fødselsnummerFraPdl]: z.string().optional(),
    [alderFraPdl]: z.string().optional(),
    [adresselinje1FraPdl]: z.string().optional(),
    [adresselinje2FraPdl]: z.string().optional(),
    [adresselinje3FraPdl]: z.string().optional(),
    [postnummerFraPdl]: z.string().optional(),
    [poststedFraPdl]: z.string().optional(),
    [landkodeFraPdl]: z.string().optional(),
    [landFraPdl]: z.string().optional(),
    [kontonummerFraKontoregister]: z.string().optional(),
    [folkeregistrertAdresseErNorgeStemmerDet]: z.string().optional(),
    [bostedsland]: z.string().optional(),
    [reistTilbakeTilBostedslandet]: z.enum(["ja", "nei"]).optional(),
    [reisteDuHjemTilLandetDuBorI]: z.enum(["ja", "nei"]).optional(),
    [reisteDuITaktMedRotasjon]: z.enum(["ja", "nei"]).optional(),
    [avreiseDatoFra]: z.string().optional(),
    [avreiseDatoTil]: z.string().optional(),
    [hvorforReistDuFraNorge]: z.string().optional(),
    [handling]: z.string().optional(),
    versjon: z.number().optional(),
  })
  .superRefine((data, context) => {
    if (data.handling === "tilbakenavigering" || data.handling === "fortsettSenere") {
      return;
    }

    lagPersonaliaKomponenter(fallbackT)
      .concat(lagPersonaliaBostedslandKomponenter(fallbackT))
      .forEach((spørsmål) => {
        const synlig = !spørsmål.visHvis || spørsmål.visHvis(data);
        const svar = data[spørsmål.id as keyof PersonaliaSvar];
        valider(spørsmål, svar, synlig, context);
      });
  });

export function normaliserKontonummer(kontonummer: string) {
  return kontonummer.replace(/[\s.]/g, "");
}

// Brukes kun i saksbehandlermodus når kontonummer mangler i kontoregisteret og saksbehandler
// fyller det inn fra papirsøknaden. Kontonummer er valgfritt, men må være 11 siffer hvis det er fylt ut.
export const personaliaMedRedigerbartKontonummerSchema = personaliaSchema.superRefine(
  (data, context) => {
    if (data.handling === "tilbakenavigering" || data.handling === "fortsettSenere") {
      return;
    }

    const kontonummer = data[kontonummerFraKontoregister];
    if (kontonummer && !/^\d{11}$/.test(normaliserKontonummer(kontonummer))) {
      context.addIssue({
        code: "custom",
        path: [kontonummerFraKontoregister],
        message: "Kontonummer må være 11 siffer",
      });
    }
  }
);
