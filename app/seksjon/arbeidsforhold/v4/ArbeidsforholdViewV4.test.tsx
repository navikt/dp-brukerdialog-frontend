// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ArbeidsforholdSeksjonV4 } from "~/routes/$soknadId.arbeidsforhold";
import { SoknadProvider } from "~/seksjon/soknad.context";
import { ArbeidsforholdProviderV4 } from "./arbeidsforhold.context";
import {
  fastArbeidstidIMindreEnn6Måneder,
  harIkkeJobbetDeSiste36Månedene,
  hvordanHarDuJobbet,
} from "./arbeidsforhold.komponenter";
import { ArbeidsforholdViewV4 } from "./ArbeidsforholdViewV4";

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("~/components/SistOppdatert", () => ({ SistOppdatert: () => null }));
vi.mock("~/components/SøknadFooter", () => ({ SøknadFooter: () => null }));

afterEach(cleanup);

function visArbeidsforhold(seksjonsvar: ArbeidsforholdSeksjonV4["seksjonsvar"]) {
  const action = vi.fn(() => null);
  const router = createMemoryRouter([
    {
      path: "/",
      action,
      element: (
        <SoknadProvider>
          <ArbeidsforholdProviderV4 registrerteArbeidsforhold={[]} dokumentasjonskrav={[]}>
            <ArbeidsforholdViewV4
              seksjon={{ seksjonId: "arbeidsforhold", versjon: 4, seksjonsvar }}
            />
          </ArbeidsforholdProviderV4>
        </SoknadProvider>
      ),
    },
  ]);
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

  it("hopper over stedsvalget og lar brukeren gå videre uten arbeidsforhold", async () => {
    const user = userEvent.setup();
    const action = visArbeidsforhold({
      [hvordanHarDuJobbet]: harIkkeJobbetDeSiste36Månedene,
    });

    expect(screen.queryByRole("group", { name: /^hvorHarDuJobbet\.label/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "navigasjon.nesteSteg" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
  });
});
