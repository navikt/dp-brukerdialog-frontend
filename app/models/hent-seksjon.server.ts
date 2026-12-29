import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { lagOrkestratorUrl } from "~/utils/orkestrator-url.utils.server";

export async function hentSeksjon(request: Request, soknadId: string, seksjonId: string) {
  const url = lagOrkestratorUrl(`/seksjon/${soknadId}/${seksjonId}`);
  const onBehalfOfToken = await hentSoknadOrkestratorOboToken(request);

  return await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${onBehalfOfToken}`,
      connection: "keep-alive",
      "Content-Type": "application/json",
    },
  });
}
