import { formatISO } from "date-fns";
import { z } from "zod";

// Skjema for saksbehandlers registrering av papirsøknad (kun saksbehandlermodus).

export const ident = "ident";
export const mottattDato = "mottattDato";
export const journalpostId = "journalpostId";
export const fagsakId = "fagsakId";

function tilIsoDato(dato: Date) {
  return formatISO(dato, { representation: "date" });
}

export function lagOpprettPapirsøknadSchema(iDag: Date = new Date()) {
  const iDagIso = tilIsoDato(iDag);

  return z.object({
    [ident]: z
      .string({ error: "Du må fylle inn fødselsnummer" })
      .transform((verdi) => verdi.replace(/\s/g, ""))
      .pipe(
        z
          .string()
          .min(1, { error: "Du må fylle inn fødselsnummer" })
          .regex(/^\d{11}$/, { error: "Fødselsnummer må være 11 siffer" })
      ),
    [mottattDato]: z
      .string({ error: "Du må velge mottatt dato" })
      .min(1, { error: "Du må velge mottatt dato" })
      .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Ugyldig dato" })
      .refine((dato) => dato <= iDagIso, { error: "Mottatt dato kan ikke være frem i tid" }),
    [journalpostId]: z
      .string({ error: "Du må fylle inn journalpost-ID" })
      .trim()
      .min(1, { error: "Du må fylle inn journalpost-ID" })
      .regex(/^\d+$/, { error: "Journalpost-ID kan bare inneholde siffer" }),
    // Arena-saken papirsøknaden hører til. Feltet er tekst i skjemaet, men sendes som heltall.
    [fagsakId]: z
      .string({ error: "Du må fylle inn fagsak-ID" })
      .trim()
      .min(1, { error: "Du må fylle inn fagsak-ID" })
      .regex(/^\d+$/, { error: "Fagsak-ID kan bare inneholde siffer" })
      .transform((verdi) => Number(verdi))
      .pipe(
        z
          .number()
          .int()
          .positive({ error: "Fagsak-ID må være større enn 0" })
          .max(Number.MAX_SAFE_INTEGER, { error: "Fagsak-ID er for lang" })
      ),
  });
}
