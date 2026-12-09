// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { EttersendingView } from "./EttersendingView";
import { EttersendingProvider } from "./ettersending.context";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

it("viser knapp til generell innsending også uten gjenstående dokumentkrav", () => {
  render(
    <EttersendingProvider søknadId="soknad-123" dokumentasjonskravene={[]} ettersendingene={[]}>
      <EttersendingView />
    </EttersendingProvider>
  );

  expect(screen.getByRole("button", { name: "innhold.sendAndreDokumenter" })).not.toBeNull();
});
