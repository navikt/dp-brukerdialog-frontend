import { RouterContextProvider, type LoaderFunctionArgs } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loader } from "~/routes/api.dokumentasjonskrav.$filsti.vis-fil";
import { hentMellomlagringOboToken } from "../auth.utils.server";
import { getEnv } from "../env.utils";

vi.mock("../auth.utils.server");
vi.mock("../env.utils");

describe("vis dokument", () => {
  const request = new Request(
    "https://example.com/api/dokumentasjonskrav/lagret%2Fdokument/vis-fil"
  );
  const args: LoaderFunctionArgs = {
    request,
    url: new URL(request.url),
    pattern: "/api/dokumentasjonskrav/:filsti/vis-fil",
    params: { filsti: "lagret/dokument" },
    context: new RouterContextProvider(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getEnv).mockReturnValue("https://mellomlagring.example.com");
    vi.mocked(hentMellomlagringOboToken).mockResolvedValue("test-token");
  });

  it("returnerer dokumentet med filstien fra ruteparameteren uten ID-er", async () => {
    const dokument = new Response("pdf-innhold", {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline" },
    });
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(dokument);

    try {
      const response = await loader(args);

      expect(hentMellomlagringOboToken).toHaveBeenCalledWith(request);
      expect(fetchMock).toHaveBeenCalledWith(
        "https://mellomlagring.example.com/vedlegg/lagret/dokument",
        { headers: { Authorization: "Bearer test-token" } }
      );
      expect(response).toBe(dokument);
      expect(await response.text()).toBe("pdf-innhold");
    } finally {
      fetchMock.mockRestore();
    }
  });

  it.each([undefined, ""])("avviser manglende eller tom filsti: %j", async (filsti) => {
    await expect(loader({ ...args, params: { filsti } })).rejects.toThrow("Filsti er påkrevd");
    expect(hentMellomlagringOboToken).not.toHaveBeenCalled();
  });

  it.each([403, 404, 502])(
    "viderefører feilstatus %i når dokumentet ikke kan hentes",
    async (status) => {
      const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response(null, { status }));

      try {
        await expect(loader(args)).rejects.toMatchObject({ status });
      } finally {
        fetchMock.mockRestore();
      }
    }
  );
});
