import { describe, expect, it } from "vitest";
import { finnOmråderUtenArbeidsforhold, hvilketLandJobbetDuI } from "./arbeidsforhold.komponenter";

describe("finnOmråderUtenArbeidsforhold", () => {
  it("krever et arbeidsforhold i hvert valgt område, ikke bare ett totalt", () => {
    expect(
      finnOmråderUtenArbeidsforhold(
        ["norge", "eøsSveitsStorbritannia", "utenforEøs"],
        [{ [hvilketLandJobbetDuI]: "NOR" }]
      )
    ).toEqual(["eøsSveitsStorbritannia", "utenforEøs"]);
  });

  it.each(["SWE", "CHE", "GBR"])("regner %s i samme område som EØS", (land) => {
    expect(
      finnOmråderUtenArbeidsforhold(
        ["eøsSveitsStorbritannia", "utenforEøs"],
        [{ [hvilketLandJobbetDuI]: land }, { [hvilketLandJobbetDuI]: "USA" }]
      )
    ).toEqual([]);
  });

  it("regner ikke et arbeidsforhold uten land som registrert utenfor EØS", () => {
    expect(finnOmråderUtenArbeidsforhold(["utenforEøs"], [{}])).toEqual(["utenforEøs"]);
  });
});
