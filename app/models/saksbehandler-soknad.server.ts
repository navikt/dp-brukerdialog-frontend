import { hentSoknadOrkestratorOboToken } from "~/utils/auth.utils.server";
import { erSaksbehandlermodus } from "~/utils/modus.utils";
import { lagOrkestratorUrl } from "~/utils/orkestrator-url.utils.server";

// Modeller som bare finnes i saksbehandlermodus (registrering av papirsøknad).
// NB: ident er fødselsnummer. Skal aldri logges eller legges i URL-er.

export type OpprettPapirsøknadBody = {
  ident: string;
  mottattDato: string; // YYYY-MM-DD
  journalpostId: string;
  fagsakId: string; // Saksnummer fra Arena (heltall > 0) eller sak-ID fra dp-sak (UUID)
};

export type Papirsøknad = {
  søknadId: string;
  ident: string;
  mottattDato: string; // YYYY-MM-DD
  journalpostId: string;
  fagsakId: string;
  tilstand: string;
};

// Body ved 409 fra POST /saksbehandler/soknad (journalposten er allerede registrert).
export type PapirsøknadKonflikt = {
  soknadId: string | null;
  melding: string;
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

// Saksbehandlerens egne påbegynte papirsøknader, nyeste først.
export async function hentEgnePapirsøknader(request: Request) {
  sjekkSaksbehandlermodus();
  const onBehalfOfToken = await hentSoknadOrkestratorOboToken(request);

  return await fetch(lagOrkestratorUrl("/soknad"), {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${onBehalfOfToken}`,
    },
  });
}
