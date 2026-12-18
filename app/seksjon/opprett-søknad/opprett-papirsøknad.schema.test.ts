import { describe, expect, it } from "vitest";
import {
  fagsakId,
  ident,
  journalpostId,
  lagOpprettPapirsøknadSchema,
  mottattDato,
} from "./opprett-papirsøknad.schema";

const I_DAG = new Date(2026, 11, 9);
const schema = lagOpprettPapirsøknadSchema(I_DAG);

const gyldig = {
  [ident]: "12345678901",
  [mottattDato]: "2026-12-01",
  [journalpostId]: "598116231",
  [fagsakId]: "14523789",
};

function feilFor(data: Record<string, string>, felt: string) {
  const resultat = schema.safeParse(data);
  expect(resultat.success).toBe(false);
  return resultat.error?.issues.filter((issue) => issue.path[0] === felt) ?? [];
}

describe("opprett-papirsøknad.schema", () => {
  it("skal godta gyldige verdier", () => {
    expect(schema.safeParse(gyldig).success).toBe(true);
  });

  it("skal fjerne mellomrom i fødselsnummer", () => {
    const resultat = schema.safeParse({ ...gyldig, [ident]: "123456 78901" });

    expect(resultat.success).toBe(true);
    expect(resultat.data?.[ident]).toBe("12345678901");
  });

  it("skal avvise fødselsnummer som ikke er 11 siffer", () => {
    expect(feilFor({ ...gyldig, [ident]: "1234567890" }, ident)).toHaveLength(1);
    expect(feilFor({ ...gyldig, [ident]: "1234567890a" }, ident)).toHaveLength(1);
    expect(feilFor({ ...gyldig, [ident]: "" }, ident).length).toBeGreaterThan(0);
  });

  it("skal godta mottatt dato i dag", () => {
    expect(schema.safeParse({ ...gyldig, [mottattDato]: "2026-12-09" }).success).toBe(true);
  });

  it("skal avvise mottatt dato frem i tid", () => {
    const feil = feilFor({ ...gyldig, [mottattDato]: "2026-12-10" }, mottattDato);

    expect(feil[0]?.message).toBe("Mottatt dato kan ikke være frem i tid");
  });

  it("skal avvise manglende eller ugyldig mottatt dato", () => {
    expect(feilFor({ ...gyldig, [mottattDato]: "" }, mottattDato).length).toBeGreaterThan(0);
    expect(feilFor({ ...gyldig, [mottattDato]: "09.12.2026" }, mottattDato).length).toBeGreaterThan(
      0
    );
  });

  it("skal avvise mottatt dato som ikke finnes i kalenderen", () => {
    for (const verdi of ["2026-02-31", "2026-00-00", "2025-13-01", "2025-02-29"]) {
      const feil = feilFor({ ...gyldig, [mottattDato]: verdi }, mottattDato);

      expect(feil).toHaveLength(1);
      expect(feil[0]?.message).toBe("Ugyldig dato");
    }
  });

  it("skal godta 29. februar i skuddår", () => {
    expect(schema.safeParse({ ...gyldig, [mottattDato]: "2024-02-29" }).success).toBe(true);
  });

  it("skal avvise manglende eller ikke-numerisk journalpost-ID", () => {
    expect(feilFor({ ...gyldig, [journalpostId]: "" }, journalpostId).length).toBeGreaterThan(0);
    expect(feilFor({ ...gyldig, [journalpostId]: "abc" }, journalpostId)).toHaveLength(1);
  });

  it("skal beholde fagsak-ID fra Arena som tekst uten mellomrom", () => {
    const resultat = schema.safeParse({ ...gyldig, [fagsakId]: " 14523789 " });

    expect(resultat.success).toBe(true);
    expect(resultat.data?.[fagsakId]).toBe("14523789");
  });

  it("skal godta største gyldige fagsak-ID fra Arena", () => {
    const resultat = schema.safeParse({ ...gyldig, [fagsakId]: "2147483647" });

    expect(resultat.success).toBe(true);
    expect(resultat.data?.[fagsakId]).toBe("2147483647");
  });

  it("skal godta sak-ID fra dp-sak og gjøre den om til små bokstaver", () => {
    const resultat = schema.safeParse({
      ...gyldig,
      [fagsakId]: " 0196A1B2-C3D4-7E5F-8A9B-0C1D2E3F4A5B ",
    });

    expect(resultat.success).toBe(true);
    expect(resultat.data?.[fagsakId]).toBe("0196a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b");
  });

  it("skal avvise manglende fagsak-ID", () => {
    const feil = feilFor({ ...gyldig, [fagsakId]: "" }, fagsakId);

    expect(feil).toHaveLength(1);
    expect(feil[0]?.message).toBe("Du må fylle inn fagsak-ID");
  });

  it("skal avvise fagsak-ID som verken er saksnummer fra Arena eller sak-ID fra dp-sak", () => {
    const formatfeil = "Fagsak-ID må være et saksnummer fra Arena eller en sak-ID fra dp-sak";

    for (const verdi of ["abc", "12.5", "-3", "0", "0000", "0196a1b2-c3d4-7e5f-8a9b"]) {
      const feil = feilFor({ ...gyldig, [fagsakId]: verdi }, fagsakId);

      expect(feil).toHaveLength(1);
      expect(feil[0]?.message).toBe(formatfeil);
    }
  });

  it("skal avvise fagsak-ID fra Arena som er større enn backend godtar", () => {
    const feil = feilFor({ ...gyldig, [fagsakId]: "2147483648" }, fagsakId);

    expect(feil).toHaveLength(1);
    expect(feil[0]?.message).toBe("Fagsak-ID er for lang");
  });
});
