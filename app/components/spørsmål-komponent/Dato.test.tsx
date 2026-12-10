// @vitest-environment jsdom

import { useField, useForm } from "@rvf/react-router";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInstance } from "i18next";
import { ReactNode } from "react";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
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
function PeriodeSkjema() {
  const form = useForm({
    defaultValues: { fraDato: "", tilDato: "" },
    schema: z.object({ fraDato: z.string().optional(), tilDato: z.string().optional() }),
  });
  const tilDato = useField(form.scope("tilDato"));

  return (
    <>
      <Periode
        props={{
          id: "fraDato",
          type: "periodeFra",
          label: "Fra dato",
          referanseId: "tilDato",
          fraOgMed: new Date(1900, 0, 1),
        }}
        formScope={form.scope("fraDato")}
        formValues={form.value()}
        ref={null}
      />
      <Periode
        props={{
          id: "tilDato",
          type: "periodeTil",
          label: "Til dato",
          referanseId: "fraDato",
        }}
        formScope={form.scope("tilDato")}
        formValues={form.value()}
        ref={null}
      />
      <output aria-label="Lagret til-dato">{tilDato.value()}</output>
    </>
  );
}

async function renderSkjema(element: ReactNode) {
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
      children: [{ index: true, element }],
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
    const i18n = await renderSkjema(<DatoSkjema type={type} />);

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
    const i18n = await renderSkjema(<DatoSkjema type={type} />);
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

describe("periode uten øvre datogrense", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("kan velge til-dato i neste år etter å ha valgt fra-dato i desember", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 10));
    const user = userEvent.setup();
    await renderSkjema(<PeriodeSkjema />);

    await user.click(screen.getAllByRole("button", { name: "Åpne datovelger" })[0]);
    await user.click(screen.getByRole("button", { name: "torsdag 10" }));
    expect(screen.getByRole("textbox", { name: "Fra dato" })).toHaveValue("10.12.2026");

    await user.click(screen.getAllByRole("button", { name: "Åpne datovelger" })[1]);
    expect(screen.getByRole("combobox", { name: "Måned" })).toHaveDisplayValue("desember");
    expect(screen.getByRole("combobox", { name: "År" })).toHaveDisplayValue("2026");
    const nesteMåned = screen.getByRole("button", { name: "Gå til neste måned" });
    expect(nesteMåned).toBeEnabled();
    await user.click(nesteMåned);
    await user.click(screen.getByRole("button", { name: "søndag 10" }));

    expect(screen.getByRole("textbox", { name: "Til dato" })).toHaveValue("10.01.2027");
    expect(screen.getByRole("status", { name: "Lagret til-dato" })).toHaveTextContent("2027-01-10");

    const input = screen.getByRole("textbox", { name: "Til dato" });
    await user.clear(input);
    await user.type(input, "09.12.2026");
    await user.tab();
    expect(
      screen.getByText("Valgt dato er før første gyldige dato (10.12.2026)")
    ).toBeInTheDocument();
  });
});
