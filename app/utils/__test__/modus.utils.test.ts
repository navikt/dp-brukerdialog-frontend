import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/utils/env.utils");

import { getEnv } from "~/utils/env.utils";
import { erSaksbehandlermodus, hentAppModus } from "../modus.utils";

function settAppModus(verdi: string) {
  vi.mocked(getEnv).mockImplementation((key) => (key === "APP_MODUS" ? verdi : ""));
}

describe("modus.utils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("skal være innbyggermodus når APP_MODUS mangler", () => {
    settAppModus("");

    expect(hentAppModus()).toBe("innbygger");
    expect(erSaksbehandlermodus()).toBe(false);
    expect(getEnv).toHaveBeenCalledWith("APP_MODUS");
  });

  it("skal være saksbehandlermodus når APP_MODUS er saksbehandler", () => {
    settAppModus("saksbehandler");

    expect(hentAppModus()).toBe("saksbehandler");
    expect(erSaksbehandlermodus()).toBe(true);
  });

  it("skal falle tilbake til innbyggermodus ved ukjent verdi", () => {
    settAppModus("Saksbehandler ");

    expect(hentAppModus()).toBe("innbygger");
    expect(erSaksbehandlermodus()).toBe(false);
  });
});
