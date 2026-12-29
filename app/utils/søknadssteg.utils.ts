type Steg = {
  tittel: string;
  path: string;
};

export type FremgangSteg = Steg & {
  fullført?: boolean;
};

export const stegISøknaden: Steg[] = [
  { tittel: "stegISøknaden.personalia", path: "personalia" },
  { tittel: "stegISøknaden.din-situasjon", path: "din-situasjon" },
  { tittel: "stegISøknaden.arbeidsforhold", path: "arbeidsforhold" },
  { tittel: "stegISøknaden.annen-pengestotte", path: "annen-pengestotte" },
  { tittel: "stegISøknaden.egen-naring", path: "egen-naring" },
  { tittel: "stegISøknaden.verneplikt", path: "verneplikt" },
  { tittel: "stegISøknaden.utdanning", path: "utdanning" },
  { tittel: "stegISøknaden.barnetillegg", path: "barnetillegg" },
  { tittel: "stegISøknaden.reell-arbeidssoker", path: "reell-arbeidssoker" },
  { tittel: "stegISøknaden.tilleggsopplysninger", path: "tilleggsopplysninger" },
  { tittel: "stegISøknaden.dokumentasjon", path: "dokumentasjon" },
  { tittel: "stegISøknaden.oppsummering", path: "oppsummering" },
  { tittel: "stegISøknaden.kvittering", path: "kvittering" },
];

export function fyllTommeSteger(steg: Steg[]): FremgangSteg[] {
  return steg.map((step) => {
    return { ...step, fullført: false };
  });
}

// I saksbehandlermodus registreres ikke dokumentasjon, så det steget er skjult.
export function hentStegForModus(saksbehandlermodus: boolean): Steg[] {
  return saksbehandlermodus
    ? stegISøknaden.filter((steg) => steg.path !== "dokumentasjon")
    : stegISøknaden;
}

export function erFullført(status?: string) {
  return status === "INNSENDT" || status === "JOURNALFØRT";
}

export function finnAktivSteg(seksjoner: FremgangSteg[], urlPath: string) {
  const url = new URL(urlPath);
  const pathParts = url.pathname.split("/");
  const seksjonsIdFraUrl = pathParts[pathParts.length - 1];

  const seksjonIndeks = seksjoner.findIndex((seksjon) => seksjon.path === seksjonsIdFraUrl);

  if (seksjonIndeks === -1) {
    return seksjoner.findIndex((data) => data.fullført === false);
  }
  return seksjonIndeks;
}
