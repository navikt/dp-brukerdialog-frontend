import { describe, expect, it } from "vitest";
import { fallbackT } from "~/i18n";
import { lagSeksjonPayload } from "~/utils/seksjon.utils";
import {
  fastArbeidstidIMindreEnn6Måneder,
  harIkkeJobbetDeSiste36Månedene,
  hvordanHarDuJobbet,
  hvorHarDuJobbet,
  lagArbeidsforholdKomponenter,
} from "./arbeidsforhold.komponenter";
import { arbeidsforholdSchema } from "./arbeidsforhold.schema";

describe("Hvor har du jobbet i arbeidsforhold v4", () => {
  it("bevarer flere valg i svar og PDF-grunnlag", () => {
    const arbeidssteder = ["norge", "eøsSveitsStorbritannia", "utenforEøs"];
    const svar = arbeidsforholdSchema.parse({
      [hvordanHarDuJobbet]: fastArbeidstidIMindreEnn6Måneder,
      [hvorHarDuJobbet]: arbeidssteder,
    });

    expect(svar[hvorHarDuJobbet]).toEqual(arbeidssteder);
    expect(lagSeksjonPayload(lagArbeidsforholdKomponenter(fallbackT), svar)).toContainEqual(
      expect.objectContaining({ id: hvorHarDuJobbet, type: "flervalg", svar: arbeidssteder })
    );
  });

  it.each([{ svar: undefined }, { svar: [] }, { svar: ["ja"] }])(
    "avviser arbeidssteder $svar når spørsmålet vises",
    ({ svar }) => {
      const resultat = arbeidsforholdSchema.safeParse({
        [hvordanHarDuJobbet]: fastArbeidstidIMindreEnn6Måneder,
        [hvorHarDuJobbet]: svar,
      });

      expect(resultat.error?.issues[0]?.path[0]).toBe(hvorHarDuJobbet);
    }
  );

  it("krever ikke arbeidssteder når brukeren ikke har jobbet", () => {
    const resultat = arbeidsforholdSchema.safeParse({
      [hvordanHarDuJobbet]: harIkkeJobbetDeSiste36Månedene,
    });

    expect(resultat.success).toBe(true);
  });
});
