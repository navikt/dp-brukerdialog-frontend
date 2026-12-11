import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";

export type ArbeidsforholdFraRegister = {
  id: string;
  arbeidsgiverIdent: string;
  arbeidsgiverNavn: string | null;
  startdato: string;
  sluttdato: string | null;
};

export async function hentArbeidsforhold(request: Request) {
  const url = `${getEnv("DP_SOKNAD_ORKESTRATOR_URL")}/arbeidsforhold`;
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
