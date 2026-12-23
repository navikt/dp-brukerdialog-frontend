export type SeksjonKonfig = {
  seksjonId: seksjonId;
  nyesteVersjon: number;
  forrigeSeksjonId: seksjonId | null;
  nesteSeksjonId: seksjonId | null;
};

type SeksjonGrunnlag = Pick<SeksjonKonfig, "seksjonId" | "nyesteVersjon">;

type seksjonId =
  | "personalia"
  | "din-situasjon"
  | "arbeidsforhold"
  | "annen-pengestotte"
  | "egen-naring"
  | "verneplikt"
  | "utdanning"
  | "barnetillegg"
  | "reell-arbeidssoker"
  | "tilleggsopplysninger"
  | "dokumentasjon"
  | "oppsummering"
  | "kvittering";

export const seksjonKonfig = [
  { seksjonId: "personalia", nyesteVersjon: 1 },
  { seksjonId: "din-situasjon", nyesteVersjon: 1 },
  { seksjonId: "arbeidsforhold", nyesteVersjon: 4 },
  { seksjonId: "annen-pengestotte", nyesteVersjon: 2 },
  { seksjonId: "egen-naring", nyesteVersjon: 1 },
  { seksjonId: "verneplikt", nyesteVersjon: 1 },
  { seksjonId: "utdanning", nyesteVersjon: 1 },
  { seksjonId: "barnetillegg", nyesteVersjon: 1 },
  { seksjonId: "reell-arbeidssoker", nyesteVersjon: 1 },
  { seksjonId: "tilleggsopplysninger", nyesteVersjon: 1 },
  { seksjonId: "dokumentasjon", nyesteVersjon: 1 },
  { seksjonId: "oppsummering", nyesteVersjon: 1 },
  { seksjonId: "kvittering", nyesteVersjon: 1 },
] as const satisfies readonly SeksjonGrunnlag[];

type KonfigurertSeksjon = (typeof seksjonKonfig)[number];

export function hentSeksjonKonfig<Id extends seksjonId>(
  seksjonId: Id
): Extract<KonfigurertSeksjon, { seksjonId: Id }> &
  Pick<SeksjonKonfig, "forrigeSeksjonId" | "nesteSeksjonId"> {
  const grunnlag = seksjonKonfig.find(
    (seksjon): seksjon is Extract<KonfigurertSeksjon, { seksjonId: Id }> =>
      seksjon.seksjonId === seksjonId
  );

  if (!grunnlag) {
    throw new Error(`Ukjent seksjon: ${seksjonId}`);
  }

  const indeks = seksjonKonfig.indexOf(grunnlag);

  return {
    ...grunnlag,
    forrigeSeksjonId: seksjonKonfig[indeks - 1]?.seksjonId ?? null,
    nesteSeksjonId: seksjonKonfig[indeks + 1]?.seksjonId ?? null,
  };
}
