// @vitest-environment jsdom

import { useForm } from "@rvf/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import en from "~/i18n/locales/en.json";
import nb from "~/i18n/locales/nb.json";
import nn from "~/i18n/locales/nn.json";
import { Land } from "./Land";

vi.unmock("react-i18next");

function LandSkjema({ erEøsLand = false }: { erEøsLand?: boolean }) {
  const form = useForm({
    defaultValues: { land: "NOR" },
    schema: z.object({ land: z.string() }),
  });

  return (
    <Land
      props={{ id: "land", type: "land", label: "Land", erEøsLand }}
      formScope={form.scope("land")}
      ref={null}
    />
  );
}

async function renderLand(språk: string, erEøsLand = false) {
  const i18n = createInstance();
  await i18n.use(initReactI18next).init({
    lng: språk,
    fallbackLng: "nb",
    defaultNS: "felles",
    resources: {
      nb: { felles: nb },
      nn: { felles: nn },
      en: { felles: en },
    },
  });
  const router = createMemoryRouter([{ path: "/", element: <LandSkjema erEøsLand={erEøsLand} /> }]);
  render(
    <I18nextProvider i18n={i18n}>
      <RouterProvider router={router} />
    </I18nextProvider>
  );
  return i18n;
}

describe("Land", () => {
  it("oppdaterer landnavn og tekster ved språkbytte uten å endre valgt landkode", async () => {
    const i18n = await renderLand("nb");

    expect(screen.getByRole("option", { name: "Norge" })).toBeInTheDocument();

    await act(() => i18n.changeLanguage("nn"));

    expect(screen.getByRole("option", { name: "Noreg" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Vel eit land" })).toHaveValue("");
    expect(screen.getByRole("group", { name: "Ofte valde land" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Fleire land" })).toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveValue("NOR");

    await act(() => i18n.changeLanguage("en"));

    expect(screen.getByRole("option", { name: "Norway" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Select a country" })).toHaveValue("");
    expect(
      screen.getByRole("group", { name: "Frequently selected countries" })
    ).toBeInTheDocument();
    const flereLand = screen.getByRole("group", { name: "More countries" });
    const landnavn = within(flereLand)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(landnavn).toEqual(
      [...landnavn].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))
    );
    expect(screen.getByRole("combobox")).toHaveValue("NOR");
  });

  it("oversetter også EØS-landlisten", async () => {
    await renderLand("nn", true);

    expect(screen.getByRole("option", { name: "Austerrike" })).toHaveValue("AUT");
    expect(screen.getByRole("option", { name: "Vel eit land" })).toHaveValue("");
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});
