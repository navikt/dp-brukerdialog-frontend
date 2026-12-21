import { RouterContextProvider, type LoaderFunctionArgs } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hentSeksjon } from "~/models/hent-seksjon.server";
import { lagreSeksjon } from "~/models/lagre-seksjon.server";
import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";
import { logger } from "~/utils/logger.utils";
import { action, loader } from "~/routes/$soknadId.arbeidsforhold";

vi.mock("~/models/hent-seksjon.server");
vi.mock("~/models/lagre-seksjon.server");
vi.mock("~/utils/auth.utils.server");
vi.mock("~/utils/env.utils");
vi.mock("~/utils/logger.utils", () => ({
  logger: { error: vi.fn() },
}));

const request = new Request("http://localhost/soknad/arbeidsforhold");
const loaderArgs: LoaderFunctionArgs = {
  request,
  url: new URL(request.url),
  pattern: "/:soknadId/arbeidsforhold",
  params: { soknadId: "soknad" },
  context: new RouterContextProvider(),
};
const arbeidsforholdFraRegister = [
  {
    id: "arbeidsforhold-1",
    arbeidsgiverIdent: "999999999",
    arbeidsgiverNavn: null,
    startdato: "2024-01-01",
    sluttdato: null,
  },
];

describe("arbeidsforhold-ruten", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(arbeidsforholdFraRegister)));
    vi.mocked(getEnv).mockImplementation((key) => {
      if (key === "APP_ENV") return "dev";
      if (key === "IS_LOCALHOST") return "";
      return "http://orkestrator";
    });
    vi.mocked(hentSoknadOrkestratorOboToken).mockResolvedValue("test-token");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("henter registerdata med OBO-token og bevarer lagrede svar", async () => {
    const lagretSeksjon = {
      seksjon: {
        seksjonId: "arbeidsforhold",
        versjon: 3,
        seksjonsvar: { registrerteArbeidsforhold: [{ "navn-på-bedriften": "Lagret bedrift" }] },
      },
      dokumentasjonskrav: [],
    };
    vi.mocked(hentSeksjon).mockResolvedValue(Response.json(lagretSeksjon));

    const resultat = await loader(loaderArgs);

    expect(resultat).toEqual({ ...lagretSeksjon, arbeidsforholdFraRegister });
    expect(hentSoknadOrkestratorOboToken).toHaveBeenCalledWith(request);
    expect(fetch).toHaveBeenCalledWith(
      "http://orkestrator/arbeidsforhold",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
      })
    );
  });

  it.each([
    { miljø: "dev", localhost: "", versjon: 4 },
    { miljø: "", localhost: "true", versjon: 4 },
    { miljø: "prod", localhost: "", versjon: 3 },
    { miljø: "prod", localhost: "true", versjon: 3 },
    { miljø: "", localhost: "", versjon: 3 },
  ])(
    "velger v$versjon for en ny seksjon med APP_ENV=$miljø og IS_LOCALHOST=$localhost",
    async ({ miljø, localhost, versjon }) => {
      vi.mocked(getEnv).mockImplementation((key) => {
        if (key === "APP_ENV") return miljø;
        if (key === "IS_LOCALHOST") return localhost;
        return "http://orkestrator";
      });
      vi.mocked(hentSeksjon).mockResolvedValue(new Response(null, { status: 404 }));
      const resultat = await loader(loaderArgs);

      expect(resultat.seksjon.versjon).toBe(versjon);
      expect(resultat.arbeidsforholdFraRegister).toEqual(arbeidsforholdFraRegister);
      expect(resultat.seksjon.seksjonsvar).toBeUndefined();
      expect(resultat.dokumentasjonskrav).toBeNull();
    }
  );

  it.each([
    {
      versjon: 3,
      seksjonsvar: {
        harDuJobbetIEtAnnetEøsLandSveitsEllerStorbritanniaILøpetAvDeSiste36Månedene: "ja",
      },
    },
    {
      versjon: 4,
      seksjonsvar: { hvorHarDuJobbet: ["norge", "eøsSveitsStorbritannia", "utenforEøs"] },
    },
  ])(
    "sender v$versjon-svar uendret til orkestrator og går til neste seksjon",
    async ({ versjon, seksjonsvar }) => {
      vi.mocked(lagreSeksjon).mockResolvedValue(new Response(null, { status: 200 }));
      const request = new Request(loaderArgs.url, {
        method: "POST",
        body: new URLSearchParams({
          versjon: String(versjon),
          seksjonsvar: JSON.stringify(seksjonsvar),
          handling: "neste",
          dokumentasjonskrav: "null",
        }),
      });

      const resultat = await action({ ...loaderArgs, request });

      expect(lagreSeksjon).toHaveBeenCalledExactlyOnceWith(
        request,
        "soknad",
        "arbeidsforhold",
        expect.objectContaining({
          seksjon: JSON.stringify({ seksjonId: "arbeidsforhold", seksjonsvar, versjon }),
        })
      );
      expect(resultat).toMatchObject({ status: 302 });
      expect(resultat instanceof Response && resultat.headers.get("Location")).toBe(
        "/soknad/annen-pengestotte"
      );
    }
  );

  it("returnerer en tom liste når brukeren ikke har arbeidsforhold", async () => {
    vi.mocked(hentSeksjon).mockResolvedValue(new Response(null, { status: 404 }));
    vi.mocked(fetch).mockResolvedValue(Response.json([]));

    expect((await loader(loaderArgs)).arbeidsforholdFraRegister).toEqual([]);
  });

  it("returnerer null og bevarer lagrede svar når registeroppslaget feiler", async () => {
    const lagretSeksjon = {
      seksjon: { seksjonId: "arbeidsforhold", versjon: 3, seksjonsvar: {} },
      dokumentasjonskrav: [],
    };
    vi.mocked(hentSeksjon).mockResolvedValue(Response.json(lagretSeksjon));
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 500 }));

    const resultat = await loader(loaderArgs);

    expect(resultat).toEqual({ ...lagretSeksjon, arbeidsforholdFraRegister: null });
    expect(logger.error).toHaveBeenCalledWith(
      { status: 500 },
      "Henting av arbeidsforhold fra orkestrator feilet"
    );
  });

  it("returnerer null når kallet mot orkestrator kaster", async () => {
    vi.mocked(hentSeksjon).mockResolvedValue(new Response(null, { status: 404 }));
    vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));

    const resultat = await loader(loaderArgs);

    expect(resultat.arbeidsforholdFraRegister).toBeNull();
    expect(logger.error).toHaveBeenCalled();
  });
});
