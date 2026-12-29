import { getEnv } from "~/utils/env.utils";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

export type Personoppslag = "personalia" | "barn";

export function lagOrkestratorUrl(sti: string): string {
  const baseUrl = getEnv("DP_SOKNAD_ORKESTRATOR_URL");
  const prefiks = erSaksbehandlermodus() ? "/saksbehandler" : "";

  return `${baseUrl}${prefiks}${sti}`;
}

export function lagPersonoppslagUrl(oppslag: Personoppslag, søknadId?: string): string {
  if (!erSaksbehandlermodus()) {
    return `${getEnv("DP_SOKNAD_ORKESTRATOR_URL")}/${oppslag}`;
  }

  if (!søknadId) {
    throw new Error(`SøknadId er påkrevd for oppslag av ${oppslag} i saksbehandlermodus`);
  }

  return lagOrkestratorUrl(`/soknad/${søknadId}/${oppslag}`);
}
