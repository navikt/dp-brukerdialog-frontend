import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/utils/env.utils");

import { getEnv } from "~/utils/env.utils";
import { lagOrkestratorUrl, lagPersonoppslagUrl } from "../orkestrator-url.utils.server";

const BASE_URL = "http://dp-soknad-orkestrator";
const SØKNAD_ID = "123e4567-e89b-12d3-a456-426614174000";

function settModus(appModus: string) {
  vi.mocked(getEnv).mockImplementation((key) => {
    if (key === "DP_SOKNAD_ORKESTRATOR_URL") return BASE_URL;
    if (key === "APP_MODUS") return appModus;
    return "";
  });
}

describe("orkestrator-url.utils.server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("i innbyggermodus", () => {
    beforeEach(() => settModus(""));

    it("skal bygge URL uten prefiks", () => {
      expect(lagOrkestratorUrl(`/seksjon/${SØKNAD_ID}/personalia`)).toBe(
        `${BASE_URL}/seksjon/${SØKNAD_ID}/personalia`
      );
      expect(lagOrkestratorUrl(`/soknad/${SØKNAD_ID}/progress`)).toBe(
        `${BASE_URL}/soknad/${SØKNAD_ID}/progress`
      );
    });

    it("skal slå opp personalia og barn for innlogget bruker uansett søknadId", () => {
      expect(lagPersonoppslagUrl("personalia")).toBe(`${BASE_URL}/personalia`);
      expect(lagPersonoppslagUrl("personalia", SØKNAD_ID)).toBe(`${BASE_URL}/personalia`);
      expect(lagPersonoppslagUrl("barn", SØKNAD_ID)).toBe(`${BASE_URL}/barn`);
    });
  });

  describe("i saksbehandlermodus", () => {
    beforeEach(() => settModus("saksbehandler"));

    it("skal legge til /saksbehandler-prefiks", () => {
      expect(lagOrkestratorUrl(`/seksjon/${SØKNAD_ID}`)).toBe(
        `${BASE_URL}/saksbehandler/seksjon/${SØKNAD_ID}`
      );
      expect(lagOrkestratorUrl(`/soknad/${SØKNAD_ID}`)).toBe(
        `${BASE_URL}/saksbehandler/soknad/${SØKNAD_ID}`
      );
      expect(lagOrkestratorUrl("/soknad")).toBe(`${BASE_URL}/saksbehandler/soknad`);
    });

    it("skal slå opp personalia og barn via søknaden", () => {
      expect(lagPersonoppslagUrl("personalia", SØKNAD_ID)).toBe(
        `${BASE_URL}/saksbehandler/soknad/${SØKNAD_ID}/personalia`
      );
      expect(lagPersonoppslagUrl("barn", SØKNAD_ID)).toBe(
        `${BASE_URL}/saksbehandler/soknad/${SØKNAD_ID}/barn`
      );
    });

    it("skal kaste feil når søknadId mangler for personoppslag", () => {
      expect(() => lagPersonoppslagUrl("personalia")).toThrow(/SøknadId er påkrevd/);
      expect(() => lagPersonoppslagUrl("barn")).toThrow(/SøknadId er påkrevd/);
    });
  });
});
