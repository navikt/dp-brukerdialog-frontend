// @vitest-environment jsdom

import { act, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { matchRoutes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import dokumentasjonEn from "../dokumentasjon/locales/en.json";
import dokumentasjonNb from "../dokumentasjon/locales/nb.json";
import dokumentasjonNn from "../dokumentasjon/locales/nn.json";
import nb from "./locales/nb.json";
import { Dokumentasjonskrav, DokumentasjonskravType } from "../dokumentasjon/dokumentasjon.types";
import { DokumentasjonskravSomErSendtAvDeg } from "./DokumentasjonSomErSendtAvDeg";

vi.mock("~/utils/env.utils", () => ({
  getEnv: () => "/soknad",
}));

vi.unmock("react-i18next");

let i18n: ReturnType<typeof createInstance>;

beforeEach(async () => {
  i18n = createInstance();
  await i18n.use(initReactI18next).init({
    lng: "nb",
    fallbackLng: "nb",
    resources: {
      nb: { kvittering: nb, dokumentasjon: dokumentasjonNb },
      nn: { kvittering: nb, dokumentasjon: dokumentasjonNn },
      en: { kvittering: nb, dokumentasjon: dokumentasjonEn },
    },
  });
});

function renderKrav(krav: Dokumentasjonskrav) {
  render(
    <I18nextProvider i18n={i18n}>
      <DokumentasjonskravSomErSendtAvDeg dokumentasjonskrav={krav} />
    </I18nextProvider>
  );
}

const dokumentasjonskrav: Dokumentasjonskrav = {
  id: "krav-1",
  spørsmålId: "sporsmal-1",
  tittel: "Arbeidsavtale",
  skjemakode: "skjema",
  seksjonId: "arbeidsforhold",
  type: DokumentasjonskravType.ArbeidsforholdArbeidsavtale,
  bundle: {
    filnavn: "arbeidsavtale.pdf",
    urn: "urn:dokument",
    filsti: "dokumenter/avtale med & tegn.pdf",
    storrelse: 100,
    tidspunkt: "2026-11-26T12:00:00Z",
  },
};

describe("DokumentasjonskravSomErSendtAvDeg", () => {
  it("lenker til dokumentet i en ny fane og viser innsendingsdato", () => {
    renderKrav(dokumentasjonskrav);

    const lenke = screen.getByRole("link", { name: "Arbeidsavtale" });
    const url = new URL(lenke.getAttribute("href")!, "https://example.com");

    const matches = matchRoutes(
      [{ path: "/api/dokumentasjonskrav/:filsti/vis-fil" }],
      url.pathname,
      "/soknad"
    );

    expect(matches?.[0].params.filsti).toBe(dokumentasjonskrav.bundle?.filsti);
    expect(url.search).toBe("");
    expect(lenke).toHaveAttribute("target", "_blank");
    expect(lenke).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("Sendt av deg 26. november 2026")).toBeInTheDocument();
  });

  it("viser tittelen uten lenke eller dato når bundle mangler", () => {
    renderKrav({ ...dokumentasjonskrav, bundle: null });

    expect(screen.getByText("Arbeidsavtale")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByText(/Sendt av deg/)).not.toBeInTheDocument();
  });

  it("oppdaterer visningstittelen ved språkbytte uten å endre lagret dokumentasjonskrav", async () => {
    const krav = Object.freeze({
      ...dokumentasjonskrav,
      type: DokumentasjonskravType.Tjenestebevis,
      tittel: "Certificate of military service",
    });
    renderKrav(krav);

    const lenke = screen.getByRole("link", { name: "Tjenestebevis" });
    const href = lenke.getAttribute("href");
    await act(() => i18n.changeLanguage("nn"));
    expect(screen.getByRole("link", { name: "Tenestebevis" })).toHaveAttribute("href", href);
    await act(() => i18n.changeLanguage("en"));
    expect(screen.getByRole("link", { name: "Certificate of military service" })).toHaveAttribute(
      "href",
      href
    );
    expect(krav.tittel).toBe("Certificate of military service");
  });

  it("oversetter dynamiske titler uten å oversette barnets navn", async () => {
    const krav = {
      ...dokumentasjonskrav,
      type: DokumentasjonskravType.Barn,
      tittel: "Birth certificate / documentation of residency for Test Testesen",
      tittelParametre: { navn: "Test Testesen" },
    };
    renderKrav(krav);

    expect(
      screen.getByRole("link", { name: "Fødselsattest/bostedsbevis for Test Testesen" })
    ).toBeInTheDocument();
    await act(() => i18n.changeLanguage("nn"));
    expect(
      screen.getByRole("link", { name: "Fødselsattest/bustadbevis for Test Testesen" })
    ).toBeInTheDocument();
    await act(() => i18n.changeLanguage("en"));
    expect(
      screen.getByRole("link", {
        name: "Birth certificate / documentation of residency for Test Testesen",
      })
    ).toBeInTheDocument();
    expect(krav.tittelParametre.navn).toBe("Test Testesen");
    expect(krav.tittel).toBe("Birth certificate / documentation of residency for Test Testesen");
  });
});
