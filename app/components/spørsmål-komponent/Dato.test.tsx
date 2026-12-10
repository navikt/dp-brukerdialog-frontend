// @vitest-environment jsdom

import { useField, useForm } from "@rvf/react-router";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import en from "~/i18n/locales/en.json";
import nb from "~/i18n/locales/nb.json";
import nn from "~/i18n/locales/nn.json";
import App from "~/root";
import { valider } from "~/utils/validering.utils";
import { Dato } from "./Dato";
import { Periode } from "./Periode";

vi.unmock("react-i18next");
vi.mock("~/i18n", () => ({ default: { changeLanguage: vi.fn() } }));
vi.mock("~/models/dekorator.server", () => ({}));
vi.mock("~/models/hent-arbeidssøkerStatus.server", () => ({}));

type Datotype = "dato" | "periodeFra" | "periodeTil";

function DatoSkjema({ type, påkrevd = false }: { type: Datotype; påkrevd?: boolean }) {
  const form = useForm({
    submitSource: "state",
    defaultValues: { dato: "2026-03-15" },
    schema: z.object({ dato: z.string().optional() }).superRefine((data, context) => {
      if (påkrevd) {
        valider({ id: "dato", type }, data.dato, true, context);
      }
    }),
  });
  const field = useField(form.scope("dato"));
  const props = {
    id: "dato",
    label: "Dato",
    optional: true,
    fraOgMed: new Date(2026, 0, 1),
    tilOgMed: new Date(2026, 11, 31),
  };

  return (
    <>
      {type === "dato" ? (
        <Dato props={{ ...props, type }} formScope={form.scope("dato")} ref={null} />
      ) : (
        <Periode props={{ ...props, type }} formScope={form.scope("dato")} ref={null} />
      )}
      <output aria-label="Lagret dato">{field.value()}</output>
      {påkrevd && (
        <button type="button" onClick={() => form.validate()}>
          Valider
        </button>
      )}
    </>
  );
}

async function renderDato(type: Datotype, påkrevd = false) {
  const i18n = createInstance();
  await i18n.use(initReactI18next).init({
    lng: "nb",
    fallbackLng: "nb",
    defaultNS: "felles",
    resources: {
      nb: { felles: nb },
      nn: { felles: nn },
      en: { felles: en },
    },
  });
  const router = createMemoryRouter([
    {
      path: "/",
      element: <App />,
      children: [{ index: true, element: <DatoSkjema type={type} påkrevd={påkrevd} /> }],
    },
  ]);
  render(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
  return i18n;
}

describe.each<Datotype>(["dato", "periodeFra", "periodeTil"])("%s", (type) => {
  it("oversetter valideringsfeilen for manglende svar ved språkbytte", async () => {
    const user = userEvent.setup();
    const i18n = await renderDato(type, true);
    await user.clear(screen.getByRole("textbox"));
    await user.click(screen.getByRole("button", { name: "Valider" }));

    expect(await screen.findByText("Du må svare på dette spørsmålet")).toBeInTheDocument();
    await act(() => i18n.changeLanguage("nn"));
    expect(screen.getByText("Du må svare på dette spørsmålet")).toBeInTheDocument();
    await act(() => i18n.changeLanguage("en"));
    expect(screen.getByText("You must answer this question")).toBeInTheDocument();
  });

  it("følger valgt språk i kalenderen og beholder lagret ISO-dato", async () => {
    const user = userEvent.setup();
    const i18n = await renderDato(type);

    await user.click(screen.getByRole("button", { name: "Åpne datovelger" }));
    expect(screen.getByRole("combobox", { name: "Måned" })).toHaveDisplayValue("mars");

    await act(() => i18n.changeLanguage("nn"));
    expect(screen.getByRole("combobox", { name: "Månad" })).toHaveDisplayValue("mars");
    expect(screen.getByRole("button", { name: "Gå til neste månad" })).toBeInTheDocument();

    await act(() => i18n.changeLanguage("en"));
    expect(screen.getByRole("combobox", { name: "Month" })).toHaveDisplayValue("March");
    expect(screen.getByRole("button", { name: "Go to next month" })).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "DD.MM.YYYY");
    expect(screen.getByRole("status", { name: "Lagret dato" })).toHaveTextContent("2026-03-15");

    if (type !== "periodeFra") {
      expect(screen.getByRole("textbox", { name: "Dato (optional)" })).toBeInTheDocument();
    }
  });

  it("oppdaterer eksisterende valideringsfeil ved språkbytte", async () => {
    const user = userEvent.setup();
    const i18n = await renderDato(type);
    const input = screen.getByRole("textbox");

    await user.clear(input);
    await user.type(input, "01.01.2027");
    await user.tab();
    expect(
      screen.getByText("Valgt dato er etter siste gyldige dato (31.12.2026)")
    ).toBeInTheDocument();

    await act(() => i18n.changeLanguage("nn"));
    expect(
      screen.getByText("Vald dato er etter siste gyldige dato (31.12.2026)")
    ).toBeInTheDocument();

    await act(() => i18n.changeLanguage("en"));
    expect(
      screen.getByText("Selected date is after the last valid date (31.12.2026)")
    ).toBeInTheDocument();
  });
});
