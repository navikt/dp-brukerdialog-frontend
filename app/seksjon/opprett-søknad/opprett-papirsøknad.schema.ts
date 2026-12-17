import { formatISO } from "date-fns";
import { z } from "zod";

// Skjema for saksbehandlers registrering av papirsøknad (kun saksbehandlermodus).

export const ident = "ident";
export const mottattDato = "mottattDato";
export const journalpostId = "journalpostId";
export const fagsakId = "fagsakId";

// Arena: bare siffer uten ledende null, maks Int.MAX_VALUE (samme grense som backend).
const ARENA_SAKSNUMMER = /^[1-9][0-9]*$/;
const MAKS_ARENA_SAKSNUMMER = 2147483647;
// dp-sak: UUID på standardformat.
const DP_SAK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
    // Saken papirsøknaden hører til: saksnummer fra Arena (heltall) eller sak-ID fra dp-sak (UUID).
    // Sendes som tekst. UUID normaliseres til små bokstaver.
    [fagsakId]: z
      .string({ error: "Du må fylle inn fagsak-ID" })
      .trim()
      .min(1, { error: "Du må fylle inn fagsak-ID" })
      .superRefine((verdi, ctx) => {
        if (verdi.length === 0) return;

        if (ARENA_SAKSNUMMER.test(verdi)) {
          if (Number(verdi) > MAKS_ARENA_SAKSNUMMER) {
            ctx.addIssue({ code: "custom", message: "Fagsak-ID er for lang" });
          }
          return;
        }

        if (!DP_SAK_ID.test(verdi)) {
          ctx.addIssue({
            code: "custom",
            message: "Fagsak-ID må være et saksnummer fra Arena eller en sak-ID fra dp-sak",
          });
        }
      })
      .transform((verdi) => verdi.toLowerCase()),
  });
}
