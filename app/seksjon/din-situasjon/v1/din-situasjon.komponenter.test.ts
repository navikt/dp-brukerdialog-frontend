import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { DatoSpørsmål } from "~/components/Komponent.types";
import {
  hvilkenDatoSøkerDuDagpengerFra,
  hvilkenDatoSøkerDuGjenopptakFra,
  lagDinSituasjonKomponenter,
} from "./din-situasjon.komponenter";

const t = ((nøkkel: string) => nøkkel) as unknown as TFunction;

function finnDatoSpørsmål(referansedato?: Date) {
  const komponenter = lagDinSituasjonKomponenter(t, referansedato);

  return [hvilkenDatoSøkerDuDagpengerFra, hvilkenDatoSøkerDuGjenopptakFra].map(
    (id) => komponenter.find((komponent) => komponent.id === id) as DatoSpørsmål
  );
}

describe("lagDinSituasjonKomponenter", () => {
  it("skal regne gyldige datoer fra referansedatoen", () => {
    const mottattDato = new Date(2025, 4, 15);

    finnDatoSpørsmål(mottattDato).forEach((spørsmål) => {
      expect(spørsmål.fraOgMed).toEqual(new Date(2024, 10, 15, 0, 0, 0, 0));
      expect(spørsmål.tilOgMed).toEqual(new Date(2025, 7, 15, 23, 59, 59, 999));
    });
  });

  it("skal bruke dagens dato når referansedato ikke er oppgitt", () => {
    const iDag = new Date();

    finnDatoSpørsmål().forEach((spørsmål) => {
      expect(spørsmål.fraOgMed!.getTime()).toBeLessThan(iDag.getTime());
      expect(spørsmål.tilOgMed!.getTime()).toBeGreaterThan(iDag.getTime());
      expect(spørsmål.tilOgMed!.getMonth()).toBe((iDag.getMonth() + 3) % 12);
    });
  });
});
