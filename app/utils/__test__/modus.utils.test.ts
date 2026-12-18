import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/utils/env.utils");

import { getEnv } from "~/utils/env.utils";
import { erSaksbehandlermodus } from "../modus.utils";

function settAppModus(verdi: string) {
  vi.mocked(getEnv).mockImplementation((key) => (key === "APP_MODUS" ? verdi : ""));
}

describe("modus.utils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("skal være saksbehandlermodus når APP_MODUS er saksbehandler", () => {
    settAppModus("saksbehandler");

    expect(erSaksbehandlermodus()).toBe(true);
    expect(getEnv).toHaveBeenCalledWith("APP_MODUS");
  });

  it.each(["", "Saksbehandler "])(
    "skal falle tilbake til innbyggermodus når APP_MODUS er tom eller ukjent (%j)",
    (verdi) => {
      settAppModus(verdi);

      expect(erSaksbehandlermodus()).toBe(false);
    }
  );
});
