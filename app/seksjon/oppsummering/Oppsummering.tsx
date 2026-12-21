import { useTypedRouteLoaderData } from "~/hooks/useTypedRouteLoaderData";
import { AnnenPengestøtteOppsummeringV1 } from "~/seksjon/annen-pengestøtte/v1/oppsummering/AnnenPengestøtteOppsummeringV1";
import { ArbeidsforholdOppsummeringV1 } from "~/seksjon/arbeidsforhold/v1/oppsummering/ArbeidsforholdOppsummeringV1";
import { ArbeidsforholdOppsummeringV2 } from "~/seksjon/arbeidsforhold/v2/oppsummering/ArbeidsforholdOppsummeringV2";
import { BarnetilleggOppsummeringV1 } from "~/seksjon/barnetillegg/v1/oppsummering/BarnetilleggOppsummeringV1";
import { DinSituasjonOppsummeringV1 } from "~/seksjon/din-situasjon/v1/oppsummering/DinSituasjonOppsummeringV1";
import { EgenNæringOppsummeringV1 } from "~/seksjon/egen-næring/v1/oppsummering/EgenNæringOppsummeringV1";
import { PersonaliaOppsummeringV1 } from "~/seksjon/personalia/v1/oppsummering/PersonaliaOppsummeringV1";
import { ReellArbeidssøkerOppsummeringV1 } from "~/seksjon/reell-arbeidssøker/v1/oppsummering/ReellArbeidssøkerOppsummeringV1";
import { TilleggsopplysningerOppsummeringV1 } from "~/seksjon/tilleggsopplysninger/v1/oppsummering/TilleggsopplysningerOppsummeringV1";
import { UtdanningOppsummeringV1 } from "~/seksjon/utdanning/v1/oppsummering/UtdanningOppsummeringV1";
import { VernepliktOppsummeringV1 } from "~/seksjon/verneplikt/v1/oppsummering/VernepliktOppsummeringV1";
import { ArbeidsforholdOppsummeringV3 } from "../arbeidsforhold/v3/oppsummering/ArbeidsforholdOppsummeringV3";
import { ArbeidsforholdOppsummeringV4 } from "../arbeidsforhold/v4/oppsummering/ArbeidsforholdOppsummeringV4";
import { AnnenPengestøtteOppsummeringV2 } from "../annen-pengestøtte/v2/oppsummering/AnnenPengestøtteOppsummeringV2";

type OppsummeringProps = {
  seksjonsId: string;
  seksjonsUrl: string;
  seksjonsData: string;
  redigerbar?: boolean;
};

export function Oppsummering({
  seksjonsId,
  seksjonsUrl,
  seksjonsData,
  redigerbar = true,
}: OppsummeringProps) {
  const seksjonSvarene = JSON.parse(seksjonsData);
  const { søknadId } = useTypedRouteLoaderData("routes/$soknadId");

  switch (seksjonsId) {
    case "din-situasjon":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <DinSituasjonOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon din-situasjon: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <DinSituasjonOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }
    case "personalia":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <PersonaliaOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon personalia: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <PersonaliaOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }
    case "arbeidsforhold":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <ArbeidsforholdOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        case 2:
          return (
            <ArbeidsforholdOppsummeringV2
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        case 3:
          return (
            <ArbeidsforholdOppsummeringV3
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        case 4:
          return (
            <ArbeidsforholdOppsummeringV4
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon arbeidsforhold: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <ArbeidsforholdOppsummeringV3
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }

    case "annen-pengestotte":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <AnnenPengestøtteOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        case 2:
          return (
            <AnnenPengestøtteOppsummeringV2
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon annen-pengestotte: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <AnnenPengestøtteOppsummeringV2
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }
    case "egen-naring":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <EgenNæringOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon egen-naring: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <EgenNæringOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }
    case "verneplikt":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <VernepliktOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon verneplikt: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <VernepliktOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }

    case "utdanning":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <UtdanningOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon utdanning: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <UtdanningOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }

    case "barnetillegg":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <BarnetilleggOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon barnetillegg: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <BarnetilleggOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }

    case "reell-arbeidssoker":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <ReellArbeidssøkerOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
        default:
          console.error(
            `Ukjent versjon for seksjon reell-arbeidssoker: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <ReellArbeidssøkerOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }

    case "tilleggsopplysninger":
      switch (seksjonSvarene.versjon) {
        case 1:
          return (
            <TilleggsopplysningerOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );

        default:
          console.error(
            `Ukjent versjon for seksjon tilleggsopplysninger: ${seksjonSvarene.versjon} for søknadId: ${søknadId}`
          );
          return (
            <TilleggsopplysningerOppsummeringV1
              seksjonSvarene={seksjonSvarene.seksjonsvar}
              seksjonsUrl={seksjonsUrl}
              redigerbar={redigerbar}
            />
          );
      }

    case "startside":
    case "dokumentasjon":
      return null;

    default:
      console.error(`Ukjent seksjon for: ${seksjonsUrl}`);
      return null;
  }
}
