import { RouterContextProvider, type LoaderFunctionArgs } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hentSeksjon } from "~/models/hent-seksjon.server";
import { unleash } from "~/unleash";
import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";
import { logger } from "~/utils/logger.utils";
import { loader } from "~/routes/$soknadId.arbeidsforhold";

vi.mock("~/models/hent-seksjon.server");
vi.mock("~/models/lagre-seksjon.server");
vi.mock("~/unleash", () => ({ unleash: { isEnabled: vi.fn() } }));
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

describe("arbeidsforhold loader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(arbeidsforholdFraRegister)));
    vi.mocked(getEnv).mockReturnValue("http://orkestrator");
    vi.mocked(unleash.isEnabled).mockReturnValue(false);
    vi.mocked(hentSoknadOrkestratorOboToken).mockResolvedValue("test-token");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("henter registerdata med OBO-token og bevarer lagrede svar", async () => {
    vi.mocked(unleash.isEnabled).mockReturnValue(true);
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
    expect(unleash.isEnabled).not.toHaveBeenCalled();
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
    { preutfylling: false, versjon: 3 },
    { preutfylling: true, versjon: 4 },
  ])(
    "velger v$versjon for en ny seksjon når Unleash-flagget er $preutfylling",
    async ({ preutfylling, versjon }) => {
      vi.mocked(unleash.isEnabled).mockReturnValue(preutfylling);
      vi.mocked(hentSeksjon).mockResolvedValue(new Response(null, { status: 404 }));

      const resultat = await loader(loaderArgs);

      expect(unleash.isEnabled).toHaveBeenCalledWith(
        "dp-brukerdialog-frontend.preutfylle-arbeidsforhold"
      );
      expect(resultat.seksjon.versjon).toBe(versjon);
      expect(resultat.arbeidsforholdFraRegister).toEqual(arbeidsforholdFraRegister);
      expect(resultat.seksjon.seksjonsvar).toBeUndefined();
      expect(resultat.dokumentasjonskrav).toBeNull();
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
