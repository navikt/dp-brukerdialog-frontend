import { getEnv } from "~/utils/env.utils";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

const SAKSBEHANDLER_PREFIKS = "/saksbehandler";

/**
 * Bygger URL mot dp-soknad-orkestrator.
 * I saksbehandlermodus brukes /saksbehandler-variantene av endepunktene,
 * f.eks. /seksjon/{id} -> /saksbehandler/seksjon/{id}.
 *
 * @param sti sti som starter med "/", f.eks. `/soknad/${søknadId}/progress`
 */
export function lagOrkestratorUrl(sti: string): string {
  const baseUrl = getEnv("DP_SOKNAD_ORKESTRATOR_URL");
  const prefiks = erSaksbehandlermodus() ? SAKSBEHANDLER_PREFIKS : "";

  return `${baseUrl}${prefiks}${sti}`;
}

export type Personoppslag = "personalia" | "barn";

/**
 * Personalia og barn slås opp for innlogget bruker i innbyggermodus (/personalia, /barn),
 * men for personen søknaden gjelder i saksbehandlermodus
 * (/saksbehandler/soknad/{søknadId}/personalia og /saksbehandler/soknad/{søknadId}/barn).
 */
export function lagPersonoppslagUrl(oppslag: Personoppslag, søknadId?: string): string {
  if (!erSaksbehandlermodus()) {
    return `${getEnv("DP_SOKNAD_ORKESTRATOR_URL")}/${oppslag}`;
  }

  if (!søknadId) {
    throw new Error(`SøknadId er påkrevd for oppslag av ${oppslag} i saksbehandlermodus`);
  }

  return lagOrkestratorUrl(`/soknad/${søknadId}/${oppslag}`);
}
