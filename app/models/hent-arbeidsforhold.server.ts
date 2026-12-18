import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";
import { logger } from "~/utils/logger.utils";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

export type ArbeidsforholdFraRegister = {
  id: string;
  arbeidsgiverIdent: string;
  arbeidsgiverNavn: string | null;
  startdato: string;
  sluttdato: string | null;
};

export async function hentArbeidsforhold(
  request: Request
): Promise<ArbeidsforholdFraRegister[] | null> {
  // Innbyggerruten /arbeidsforhold krever TokenX og finnes ikke for saksbehandler.
  if (erSaksbehandlermodus()) {
    return [];
  }

  try {
    const url = `${getEnv("DP_SOKNAD_ORKESTRATOR_URL")}/arbeidsforhold`;
    const onBehalfOfToken = await hentSoknadOrkestratorOboToken(request);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${onBehalfOfToken}`,
        connection: "keep-alive",
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      logger.error({ status: response.status }, "Henting av arbeidsforhold fra orkestrator feilet");
      return null;
    }

    return await response.json();
  } catch {
    logger.error("Henting av arbeidsforhold fra orkestrator feilet");
    return null;
  }
}
