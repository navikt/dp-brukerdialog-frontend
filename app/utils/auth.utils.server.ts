import {
  expiresIn,
  getToken,
  requestAzureOboToken,
  requestOboToken,
  validateAzureToken,
  validateToken,
} from "@navikt/oasis";
import { getEnv, IEnv } from "./env.utils";
import { logger } from "./logger.utils";
import { erSaksbehandlermodus } from "./modus.utils";

function håndterLocalhostToken(tokenName: keyof IEnv) {
  const token = getEnv(tokenName);
  const useMsw = getEnv("USE_MSW") === "true";

  if (!token) {
    logger.error("Lokalt token mangler! Kjør 'pnpm run token' for å generere token.");
    throw new Response("Lokalt token mangler. Kjør 'pnpm run token' for å generere token.", {
      status: 401,
      statusText: "Token mangler",
    });
  }

  if (expiresIn(token) <= 0 && !useMsw) {
    logger.error("Lokalt token utløpt! Oppdatere token på nytt!");

    throw new Response("Lokalt token er utløpt. Kjør 'pnpm run token' for å generere nytt token.", {
      status: 401,
      statusText: "Token utløpt",
    });
  }

  return token;
}

export async function hentSoknadOrkestratorOboToken(request: Request) {
  if (getEnv("IS_LOCALHOST") === "true") {
    return håndterLocalhostToken("DP_SOKNAD_ORKESTRATOR_TOKEN");
  }

  if (erSaksbehandlermodus()) {
    const azureAudience = `api://${getEnv("NAIS_CLUSTER_NAME")}.teamdagpenger.dp-soknad-orkestrator/.default`;
    return await hentAzureOnBehalfOfToken(request, azureAudience);
  }

  const audience = `${getEnv("NAIS_CLUSTER_NAME")}:teamdagpenger:dp-soknad-orkestrator`;
  return await hentOnBehalfOfToken(request, audience);
}

export async function hentMellomlagringOboToken(request: Request) {
  if (getEnv("IS_LOCALHOST") === "true") {
    return håndterLocalhostToken("DP_MELLOMLAGRING_TOKEN");
  }

  const audience = `${getEnv("NAIS_CLUSTER_NAME")}:teamdagpenger:dp-mellomlagring`;
  return await hentOnBehalfOfToken(request, audience);
}

export async function hentArbeidssøkerregisteretOboToken(request: Request) {
  if (getEnv("IS_LOCALHOST") === "true") {
    return håndterLocalhostToken("ARBEIDSSOKERREGISTERET_TOKEN");
  }

  const audience = `${getEnv("NAIS_CLUSTER_NAME")}:paw:paw-arbeidssoekerregisteret-api-oppslag-v2`;
  return await hentOnBehalfOfToken(request, audience);
}

export async function hentOnBehalfOfToken(request: Request, audience: string): Promise<string> {
  if (erSaksbehandlermodus()) {
    // Saksbehandlerappen har ikke TokenX. Feil tydelig i stedet for å forsøke en veksling som ikke kan lykkes.
    logger.error(`TokenX er ikke tilgjengelig i saksbehandlermodus (audience: ${audience})`);
    throw new Response("Tjenesten er ikke tilgjengelig i saksbehandlermodus", { status: 500 });
  }

  const token = getToken(request);
  if (!token) {
    logger.error("Mangler token");
    throw new Error("Mangler token");
  }

  const validation = await validateToken(token);
  if (!validation.ok) {
    logger.error(`Uautorisert: ${validation.error}`);
    throw new Response("Uautorisert", { status: 401 });
  }

  const onBehalfOfToken = await requestOboToken(token, audience);
  if (!onBehalfOfToken.ok) {
    logger.error(`Klarte ikke å hente OBO token: ${onBehalfOfToken.error}`);
    throw new Response("Klarte ikke å hente OBO token", { status: 500 });
  }

  return onBehalfOfToken.token;
}

// Brukes kun i saksbehandlermodus: saksbehandlerens Entra ID-token veksles til et Azure OBO-token.
export async function hentAzureOnBehalfOfToken(
  request: Request,
  audience: string
): Promise<string> {
  const token = getToken(request);
  if (!token) {
    logger.error("Mangler token");
    throw new Response("Uautorisert", { status: 401 });
  }

  const validation = await validateAzureToken(token);
  if (!validation.ok) {
    logger.error(`Uautorisert: ${validation.error}`);
    throw new Response("Uautorisert", { status: 401 });
  }

  const onBehalfOfToken = await requestAzureOboToken(token, audience);
  if (!onBehalfOfToken.ok) {
    logger.error(`Klarte ikke å hente Azure OBO token: ${onBehalfOfToken.error}`);
    throw new Response("Klarte ikke å hente OBO token", { status: 500 });
  }

  return onBehalfOfToken.token;
}
