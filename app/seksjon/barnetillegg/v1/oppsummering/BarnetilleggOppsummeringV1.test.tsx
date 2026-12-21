// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SeksjonSvar } from "~/routes/$soknadId.barnetillegg";
import { BarnetilleggOppsummeringV1 } from "./BarnetilleggOppsummeringV1";

const barnLagtManuelt = {
  id: "manuelt-1",
  fornavnOgMellomnavn: "Manuelt",
  etternavn: "Barn",
  fødselsdato: "2020-05-01",
  bostedsland: "NOR",
};

const barnFraPdl = {
  id: "pdl-1",
  fornavnOgMellomnavn: "Pdl",
  etternavn: "Barn",
  fødselsdato: "2020-05-01",
  bostedsland: "NOR",
  forsørgerDuBarnet: "nei" as const,
};

function renderOppsummering(svar: SeksjonSvar) {
  // seksjonSvarene er typet som string, men er det parsede seksjonsvaret.
  render(
    <BarnetilleggOppsummeringV1
      seksjonSvarene={svar as unknown as string}
      seksjonsUrl="/soknad/barnetillegg"
      redigerbar={false}
    />
  );
}

describe("BarnetilleggOppsummeringV1", () => {
  it("skal vise manuelt lagte barn når PDL ikke har barn", () => {
    renderOppsummering({
      barnFraPdl: null,
      forsørgerDuBarnSomIkkeVisesHer: "ja",
      barnLagtManuelt: [barnLagtManuelt],
    });

    expect(screen.getByText("Manuelt")).toBeInTheDocument();
    expect(screen.getByText("Ja")).toBeInTheDocument();
  });

  it("skal vise barn fra PDL og manuelt lagte barn med riktig forsørgersvar", () => {
    renderOppsummering({
      barnFraPdl: [barnFraPdl],
      forsørgerDuBarnSomIkkeVisesHer: "ja",
      barnLagtManuelt: [barnLagtManuelt],
    });

    expect(screen.getByText("Pdl")).toBeInTheDocument();
    expect(screen.getByText("Manuelt")).toBeInTheDocument();
    // Barnet fra PDL har samme fødselsdato som det manuelle, men forsørges ikke.
    expect(screen.getByText("Nei")).toBeInTheDocument();
    expect(screen.getByText("Ja")).toBeInTheDocument();
  });
});
