// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider, type ActionFunctionArgs } from "react-router";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import ArbeidsforholdSeksjon, {
  type ArbeidsforholdSeksjon as LoaderData,
  type ArbeidsforholdSeksjonV4,
} from "~/routes/$soknadId.arbeidsforhold";
import { SoknadProvider } from "~/seksjon/soknad.context";
import {
  fastArbeidstidIMindreEnn6Måneder,
  harIkkeJobbetDeSiste36Månedene,
  hvilketLandJobbetDuI,
  hvordanHarDuJobbet,
  hvorHarDuJobbet,
  navnetPåBedriften,
} from "./arbeidsforhold.komponenter";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { resolvedLanguage: "nb" } }),
}));
vi.mock("~/components/SistOppdatert", () => ({ SistOppdatert: () => null }));
vi.mock("~/components/SøknadFooter", () => ({ SøknadFooter: () => null }));

afterEach(cleanup);

const registeroppføring = {
  id: "arbeidsforhold-1",
  arbeidsgiverIdent: "999999999",
  arbeidsgiverNavn: "Eksempelbedrift AS",
  startdato: "2025-01-01",
  sluttdato: null,
};

function visArbeidsforhold(
  seksjonsvar: ArbeidsforholdSeksjonV4["seksjonsvar"],
  arbeidsforholdFraRegister: LoaderData["arbeidsforholdFraRegister"] = []
) {
  const action = vi.fn<(args: ActionFunctionArgs) => null>(() => null);
  const loaderData: LoaderData = {
    seksjon: { seksjonId: "arbeidsforhold", versjon: 4, seksjonsvar },
    dokumentasjonskrav: null,
    arbeidsforholdFraRegister,
  };
  const router = createMemoryRouter(
    [
      {
        id: "arbeidsforhold",
        path: "/",
        action,
        loader: () => loaderData,
        element: (
          <SoknadProvider>
            <ArbeidsforholdSeksjon />
          </SoknadProvider>
        ),
      },
    ],
    { hydrationData: { loaderData: { arbeidsforhold: loaderData } } }
  );
  render(<RouterProvider router={router} />);
  return action;
}

describe("Neste i arbeidsforhold v4", () => {
  it("flytter fokus til feilmeldingen hver gang et valgt område mangler", async () => {
    const user = userEvent.setup();
    const action = visArbeidsforhold({
      [hvordanHarDuJobbet]: fastArbeidstidIMindreEnn6Måneder,
    });
    const neste = screen.getByRole("button", { name: "navigasjon.nesteSteg" });

    await user.click(screen.getByRole("checkbox", { name: "hvorHarDuJobbet.svar.norge" }));
    await user.click(neste);
    const feilmelding = await screen.findByText("varsel.manglerArbeidsforhold");
    const fokusmål = feilmelding.closest("[tabindex='-1']");
    expect(fokusmål).not.toBeNull();
    expect(document.activeElement).toBe(fokusmål);

    await user.click(neste);
    expect(document.activeElement).toBe(fokusmål);
    expect(action).not.toHaveBeenCalled();
  });

  it("viser registeroppføringen først etter begge svar og krever at den fylles ut eller fjernes", async () => {
    const user = userEvent.setup();
    const action = visArbeidsforhold(undefined, [registeroppføring]);
    const harJobbet = screen.getByRole<HTMLInputElement>("radio", {
      name: `hvordanHarDuJobbet.svar.${fastArbeidstidIMindreEnn6Måneder}`,
    });

    expect(harJobbet.checked).toBe(false);
    expect(screen.queryByText("Eksempelbedrift AS")).toBeNull();
    await user.click(harJobbet);
    const norge = screen.getByRole<HTMLInputElement>("checkbox", {
      name: "hvorHarDuJobbet.svar.norge",
    });
    expect(norge.checked).toBe(false);
    expect(screen.queryByText("Eksempelbedrift AS")).toBeNull();

    await user.click(norge);
    expect(screen.getByText("Eksempelbedrift AS")).toBeDefined();
    expect(screen.getByText("arbeidsforhold.delvisUtfylt")).toBeDefined();
    expect(screen.getByText("arbeidsforhold.hentetFraAaRegisteret")).toBeDefined();
    expect(screen.queryByText("arbeidsforhold.påminnelse.norge")).toBeNull();
    await user.click(screen.getByRole("checkbox", { name: "hvorHarDuJobbet.svar.utenforEøs" }));
    expect(screen.getByText("arbeidsforhold.påminnelse.utenforEøs")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "navigasjon.nesteSteg" }));
    const feilmelding = await screen.findByText("varsel.arbeidsforholdTilUtfylling");
    const fokusmål = feilmelding.closest("[tabindex='-1']");
    expect(fokusmål).not.toBeNull();
    expect(document.activeElement).toBe(fokusmål);
    expect(action).not.toHaveBeenCalled();

    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    });
    await user.click(
      screen.getByRole("button", {
        name: `arbeidsforhold.fyllUt: ${registeroppføring.arbeidsgiverNavn}`,
      })
    );
    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "navnetPåBedriften.label" }).value
    ).toBe(registeroppføring.arbeidsgiverNavn);
    expect(
      screen.getByRole<HTMLSelectElement>("combobox", { name: "hvilketLandJobbetDuI.label" }).value
    ).toBe("NOR");
  });

  it("viser bare kildemerket på ferdig utfylte arbeidsforhold fra Aa-registeret", () => {
    visArbeidsforhold({
      [hvordanHarDuJobbet]: fastArbeidstidIMindreEnn6Måneder,
      [hvorHarDuJobbet]: ["norge"],
      registrerteArbeidsforhold: [
        {
          id: "manuelt-arbeidsforhold",
          [navnetPåBedriften]: "Manuelt AS",
          [hvilketLandJobbetDuI]: "NOR",
        },
        {
          id: registeroppføring.id,
          [navnetPåBedriften]: "Eksempelbedrift AS",
          [hvilketLandJobbetDuI]: "NOR",
          kilde: "aa-registeret",
        },
      ],
    });

    expect(screen.getByRole("heading", { name: "Manuelt AS" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Eksempelbedrift AS" })).toBeDefined();
    expect(screen.getAllByText("arbeidsforhold.hentetFraAaRegisteret")).toHaveLength(1);
    expect(screen.queryByText("arbeidsforhold.delvisUtfylt")).toBeNull();
    for (const arbeidsgiver of ["Manuelt AS", "Eksempelbedrift AS"]) {
      expect(
        screen.getByRole("button", { name: `arbeidsforhold.endreSvar: ${arbeidsgiver}` })
      ).toBeDefined();
      expect(
        screen.getByRole("button", { name: `arbeidsforhold.fjern: ${arbeidsgiver}` })
      ).toBeDefined();
    }
  });

  it("mellomlagrer uferdige registeroppføringer separat fra utfylte arbeidsforhold", async () => {
    const user = userEvent.setup();
    const action = visArbeidsforhold(undefined, [registeroppføring]);

    await user.click(screen.getByRole("button", { name: "navigasjon.forrigeSteg" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const data = await action.mock.calls[0][0].request.formData();

    expect(JSON.parse(String(data.get("seksjonsvar")))).toEqual({
      registrerteArbeidsforhold: [],
      arbeidsforholdTilUtfylling: [
        {
          id: registeroppføring.id,
          [navnetPåBedriften]: registeroppføring.arbeidsgiverNavn,
          registerperiodeTilUtfylling: {
            startdato: registeroppføring.startdato,
            sluttdato: null,
          },
        },
      ],
    });
    expect(data.get("pdfGrunnlag")).not.toContain("Eksempelbedrift AS");
  });

  it("hopper over stedsvalget og utelater hentede arbeidsforhold når søkeren ikke har jobbet", async () => {
    const user = userEvent.setup();
    const action = visArbeidsforhold(undefined, [registeroppføring]);

    await user.click(
      screen.getByRole("radio", {
        name: `hvordanHarDuJobbet.svar.${harIkkeJobbetDeSiste36Månedene}`,
      })
    );
    expect(screen.queryByRole("group", { name: /^hvorHarDuJobbet\.label/ })).toBeNull();
    expect(screen.queryByText("Eksempelbedrift AS")).toBeNull();
    await user.click(screen.getByRole("button", { name: "navigasjon.nesteSteg" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const data = await action.mock.calls[0][0].request.formData();

    expect(JSON.parse(String(data.get("seksjonsvar")))).toEqual({
      [hvordanHarDuJobbet]: harIkkeJobbetDeSiste36Månedene,
      registrerteArbeidsforhold: [],
    });
    expect(data.get("pdfGrunnlag")).not.toContain("Eksempelbedrift AS");
    expect(data.get("dokumentasjonskrav")).toBe("null");
  });
});
