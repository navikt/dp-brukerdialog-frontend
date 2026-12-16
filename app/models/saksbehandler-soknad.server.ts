import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { erSaksbehandlermodus } from "~/utils/modus.utils";
import { lagOrkestratorUrl } from "~/utils/orkestrator-url.utils.server";

// Modeller som bare finnes i saksbehandlermodus (registrering av papirsøknad).
// NB: ident er fødselsnummer. Skal aldri logges eller legges i URL-er.

export type OpprettPapirsøknadBody = {
  ident: string;
  mottattDato: string; // YYYY-MM-DD
  journalpostId: string;
};

export type Papirsøknad = {
  søknadId: string;
  ident: string;
  mottattDato: string;
  journalpostId: string;
  tilstand: string;
};

function sjekkSaksbehandlermodus() {
  if (!erSaksbehandlermodus()) {
    throw new Response("Ikke funnet", { status: 404 });
  }
}

export async function opprettPapirsøknad(request: Request, body: OpprettPapirsøknadBody) {
  sjekkSaksbehandlermodus();
  const onBehalfOfToken = await hentSoknadOrkestratorOboToken(request);

  return await fetch(lagOrkestratorUrl("/soknad"), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${onBehalfOfToken}`,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(body),
  });
}

export async function hentPapirsøknad(request: Request, søknadId: string) {
  sjekkSaksbehandlermodus();
  const onBehalfOfToken = await hentSoknadOrkestratorOboToken(request);

  return await fetch(lagOrkestratorUrl(`/soknad/${søknadId}`), {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${onBehalfOfToken}`,
    },
  });
}
