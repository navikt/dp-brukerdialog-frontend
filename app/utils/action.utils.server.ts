import { redirect } from "react-router";
import { Seksjonshandling } from "./Seksjonshandling";

export function navigerEtterLagring(
  soknadId: string,
  handling: Seksjonshandling,
  nesteSeksjon: string,
  forrigeSeksjon: string
) {
  if (handling === Seksjonshandling.fortsettSenere) {
    return null;
  }

  if (handling === Seksjonshandling.tilbakenavigering) {
    return redirect(`/${soknadId}/${forrigeSeksjon}`);
  }

  return redirect(`/${soknadId}/${nesteSeksjon}`);
}

export function filtrerSeksjonsvar(formData: FormData): Record<string, FormDataEntryValue> {
  const IKKE_SEKSJONSSVAR = ["versjon", "pdfGrunnlag", "handling", "språk"];
  const entries = Array.from(formData.entries());
  const filtrert = entries.filter(
    ([key, value]) => value !== "undefined" && !IKKE_SEKSJONSSVAR.includes(key)
  );

  return Object.fromEntries(filtrert);
}

export function hentSeksjonsspråk(formData: FormData) {
  const språk = formData.get("språk");

  if (typeof språk === "string") {
    return språk;
  }
}

// Dette er funksjon som samler opp flervalg-svar fra formdata som kommer inn fra action-funksjoner i react-router
// F.eks. spørsmål med checkbokser som kan ha flere svar
// Input: { 'flervalg[0]': 'svar1', 'flervalg[1]': 'svar2', 'annetSpørsmål': 'svar3' }
// Output: { flervalg: ['svar1', 'svar2'], annetSpørsmål: 'svar3' }

export function normaliserFormData(data: Record<string, unknown>) {
  const formDataEntries = Object.entries(data);
  const seksjonSvar: Record<string, unknown> = {};

  formDataEntries.forEach(([navn, verdi]) => {
    const flervalgMatch = navn.match(/^(.*)\[(\d+)\]$/);
    if (flervalgMatch) {
      // Henter ut navnet på flervalg-spørsmålet uten indeks, f.eks. "flervalg" fra "flervalg[0]"
      // flervalgMatch[0] er hele strengen som matchet (f.eks. "flervalg[0]")
      // flervalgMatch[1] er første gruppe i regexen, altså teksten før [0] (f.eks. "flervalg")
      // flervalgMatch[2] er andre gruppe, altså tallet inni klammeparentesene (f.eks. "0")
      const flervalgNavn = flervalgMatch[1];

      if (!Array.isArray(seksjonSvar[flervalgNavn])) {
        seksjonSvar[flervalgNavn] = [];
      }

      const svarArray = seksjonSvar[flervalgNavn] as unknown[];
      svarArray.push(verdi);
    } else {
      seksjonSvar[navn] = verdi;
    }
  });

  return seksjonSvar;
}
