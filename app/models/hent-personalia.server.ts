import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { lagPersonoppslagUrl } from "~/utils/orkestrator-url.utils.server";

// søknadId er påkrevd i saksbehandlermodus (personen søknaden gjelder), ignoreres i innbyggermodus.
export async function hentPersonalia(request: Request, søknadId?: string) {
  const url = lagPersonoppslagUrl("personalia", søknadId);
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
