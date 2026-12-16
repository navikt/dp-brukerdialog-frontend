import { describe, expect, it } from "vitest";
import {
  normaliserKontonummer,
  personaliaMedRedigerbartKontonummerSchema,
} from "./personalia.schema";
import { kontonummerFraKontoregister } from "./personalia.komponenter";

function kontonummerFeil(kontonummer: string, handling?: string) {
  const resultat = personaliaMedRedigerbartKontonummerSchema.safeParse({
    [kontonummerFraKontoregister]: kontonummer,
    handling,
  });

  return (
    resultat.error?.issues.filter((issue) => issue.path[0] === kontonummerFraKontoregister) ?? []
  );
}

describe("personalia.schema med redigerbart kontonummer", () => {
  it("skal godta kontonummer med 11 siffer, også med mellomrom og punktum", () => {
    expect(kontonummerFeil("12345678901")).toHaveLength(0);
    expect(kontonummerFeil("1234 56 78901")).toHaveLength(0);
    expect(kontonummerFeil("1234.56.78901")).toHaveLength(0);
  });

  it("skal godta tomt kontonummer fordi det er valgfritt", () => {
    expect(kontonummerFeil("")).toHaveLength(0);
  });

  it("skal avvise kontonummer som ikke er 11 siffer", () => {
    expect(kontonummerFeil("1234567890")[0]?.message).toBe("Kontonummer må være 11 siffer");
    expect(kontonummerFeil("1234567890a")).toHaveLength(1);
  });

  it("skal ikke validere kontonummer ved fortsett senere", () => {
    expect(kontonummerFeil("123", "fortsettSenere")).toHaveLength(0);
  });

  it("skal fjerne mellomrom og punktum ved normalisering", () => {
    expect(normaliserKontonummer("1234 56.78901")).toBe("12345678901");
  });
});
