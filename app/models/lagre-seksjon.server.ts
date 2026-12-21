import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { lagOrkestratorUrl } from "~/utils/orkestrator-url.utils.server";

export async function lagreSeksjon<T>(
  request: Request,
  soknadId: string,
  seksjonId: string,
  putSeksjonRequestBody: T
) {
  const url = lagOrkestratorUrl(`/seksjon/${soknadId}/${seksjonId}`);
  const onBehalfOfToken = await hentSoknadOrkestratorOboToken(request);

  return await fetch(url, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${onBehalfOfToken}`,
      connection: "keep-alive",
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(putSeksjonRequestBody),
  });
}
