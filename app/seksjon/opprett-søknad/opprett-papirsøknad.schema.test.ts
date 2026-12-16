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

  it("skal avvise manglende eller ikke-numerisk journalpost-ID", () => {
    expect(feilFor({ ...gyldig, [journalpostId]: "" }, journalpostId).length).toBeGreaterThan(0);
    expect(feilFor({ ...gyldig, [journalpostId]: "abc" }, journalpostId)).toHaveLength(1);
  });

  it("skal gjøre om fagsak-ID til heltall", () => {
    const resultat = schema.safeParse({ ...gyldig, [fagsakId]: " 14523789 " });

    expect(resultat.success).toBe(true);
    expect(resultat.data?.[fagsakId]).toBe(14523789);
  });

  it("skal avvise manglende fagsak-ID", () => {
    const feil = feilFor({ ...gyldig, [fagsakId]: "" }, fagsakId);

    expect(feil[0]?.message).toBe("Du må fylle inn fagsak-ID");
  });

  it("skal avvise fagsak-ID som ikke er et positivt heltall", () => {
    expect(feilFor({ ...gyldig, [fagsakId]: "abc" }, fagsakId)).toHaveLength(1);
    expect(feilFor({ ...gyldig, [fagsakId]: "12.5" }, fagsakId)).toHaveLength(1);
    expect(feilFor({ ...gyldig, [fagsakId]: "-3" }, fagsakId)).toHaveLength(1);
    expect(feilFor({ ...gyldig, [fagsakId]: "0" }, fagsakId)[0]?.message).toBe(
      "Fagsak-ID må være større enn 0"
    );
    expect(feilFor({ ...gyldig, [fagsakId]: "0000" }, fagsakId)).toHaveLength(1);
  });
});
