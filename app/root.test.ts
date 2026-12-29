import { RouterContextProvider } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DecoratorLocale, getDekoratorHTML, getDekoratorLanguage } from "./models/dekorator.server";
import { hentArbeidssøkerStatus } from "./models/hent-arbeidssøkerStatus.server";
import { loader } from "./root";
import { erSaksbehandlermodus } from "./utils/modus.utils";

vi.mock("./models/dekorator.server");
vi.mock("./models/hent-arbeidssøkerStatus.server");
vi.mock("./utils/modus.utils");

describe("root loader", () => {
  const request = new Request("https://www.nav.no/");
  const loaderArgs = {
    request,
    params: {},
    context: new RouterContextProvider(),
    url: new URL(request.url),
    pattern: "/",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("hopper over dekoratøren og arbeidssøkerstatus i saksbehandlermodus", async () => {
    vi.mocked(erSaksbehandlermodus).mockReturnValue(true);

    const resultat = await loader(loaderArgs);

    expect(getDekoratorLanguage).not.toHaveBeenCalled();
    expect(getDekoratorHTML).not.toHaveBeenCalled();
    expect(hentArbeidssøkerStatus).not.toHaveBeenCalled();
    expect(resultat.data.arbeidssøkerStatus).toBeNull();
  });

  it("bruker dekoratørspråket og henter arbeidssøkerstatus i innbyggermodus", async () => {
    vi.mocked(erSaksbehandlermodus).mockReturnValue(false);
    vi.mocked(getDekoratorLanguage).mockResolvedValue(DecoratorLocale.NN);
    vi.mocked(getDekoratorHTML).mockResolvedValue({
      DECORATOR_HEAD_ASSETS: "",
      DECORATOR_SCRIPTS: "",
      DECORATOR_HEADER: "",
      DECORATOR_FOOTER: "",
    });
    vi.mocked(hentArbeidssøkerStatus).mockResolvedValue("REGISTRERT");

    const resultat = await loader(loaderArgs);

    expect(getDekoratorLanguage).toHaveBeenCalledWith(request);
    expect(getDekoratorHTML).toHaveBeenCalledWith(DecoratorLocale.NN);
    expect(hentArbeidssøkerStatus).toHaveBeenCalledWith(request);
    expect(resultat.data).toMatchObject({
      language: DecoratorLocale.NN,
      arbeidssøkerStatus: "REGISTRERT",
    });
  });
});
