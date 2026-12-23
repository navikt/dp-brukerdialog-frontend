import { ActionFunctionArgs, LoaderFunctionArgs, useLoaderData, useParams } from "react-router";
import invariant from "tiny-invariant";
import {
  hentArbeidsforhold,
  type ArbeidsforholdFraRegister,
} from "~/models/hent-arbeidsforhold.server";
import { hentSeksjon } from "~/models/hent-seksjon.server";
import { lagreSeksjon } from "~/models/lagre-seksjon.server";
import { ArbeidsforholdProvider } from "~/seksjon/arbeidsforhold/v1/arbeidsforhold.context";
import {
  Arbeidsforhold,
  ArbeidsforholdSvar,
} from "~/seksjon/arbeidsforhold/v1/arbeidsforhold.komponenter";
import { ArbeidsforholdViewV1 } from "~/seksjon/arbeidsforhold/v1/ArbeidsforholdViewV1";
import { ArbeidsforholdProviderV2 } from "~/seksjon/arbeidsforhold/v2/arbeidsforhold.context";
import { ArbeidsforholdViewV2 } from "~/seksjon/arbeidsforhold/v2/ArbeidsforholdViewV2";
import { ArbeidsforholdProviderV3 } from "~/seksjon/arbeidsforhold/v3/arbeidsforhold.context";
import { ArbeidsforholdViewV3 } from "~/seksjon/arbeidsforhold/v3/ArbeidsforholdViewV3";
import { ArbeidsforholdProviderV4 } from "~/seksjon/arbeidsforhold/v4/arbeidsforhold.context";
import {
  type ArbeidsforholdResponse,
  navnetPåBedriften,
} from "~/seksjon/arbeidsforhold/v4/arbeidsforhold.komponenter";
import { ArbeidsforholdViewV4 } from "~/seksjon/arbeidsforhold/v4/ArbeidsforholdViewV4";
import { Dokumentasjonskrav } from "~/seksjon/dokumentasjon/dokumentasjon.types";
import { hentSeksjonKonfig } from "~/seksjon/seksjoner.konfig";
import { navigerEtterLagring, normaliserFormData } from "~/utils/action.utils.server";
import { seksjonshandlingSchema } from "~/utils/Seksjonshandling";

export type SeksjonSvar = ArbeidsforholdSvar & {
  registrerteArbeidsforhold?: Arbeidsforhold[];
};

export type ArbeidsforholdSeksjonV4 = {
  seksjonId: string;
  versjon: 4;
  seksjonsvar?: ArbeidsforholdResponse;
};

export type ArbeidsforholdSeksjon = {
  seksjon:
    { seksjonId: string; versjon: 1 | 2 | 3; seksjonsvar?: SeksjonSvar } | ArbeidsforholdSeksjonV4;
  dokumentasjonskrav: Dokumentasjonskrav[] | null;
  // null betyr at oppslaget feilet, ikke at brukeren mangler arbeidsforhold
  arbeidsforholdFraRegister: ArbeidsforholdFraRegister[] | null;
};

const { seksjonId, nesteSeksjonId, forrigeSeksjonId } = hentSeksjonKonfig("arbeidsforhold");

export async function loader({
  request,
  params,
}: LoaderFunctionArgs): Promise<ArbeidsforholdSeksjon> {
  invariant(params.soknadId, "Søknad ID er påkrevd");

  const [seksjonResponse, arbeidsforholdFraRegister] = await Promise.all([
    hentSeksjon(request, params.soknadId, seksjonId),
    hentArbeidsforhold(request),
  ]);

  if (!seksjonResponse.ok) {
    const { nyesteVersjon } = hentSeksjonKonfig("arbeidsforhold");
    invariant(
      nyesteVersjon === 3 || nyesteVersjon === 4,
      "Ugyldig nyeste versjon for arbeidsforhold"
    );

    return {
      seksjon: {
        seksjonId,
        versjon: nyesteVersjon,
        seksjonsvar: undefined,
      },
      dokumentasjonskrav: null,
      arbeidsforholdFraRegister,
    };
  }

  const seksjonsdata: Omit<ArbeidsforholdSeksjon, "arbeidsforholdFraRegister"> =
    await seksjonResponse.json();

  return {
    ...seksjonsdata,
    arbeidsforholdFraRegister,
  };
}

export async function action({ request, params }: ActionFunctionArgs) {
  invariant(params.soknadId, "Søknad ID er påkrevd");

  const formData = await request.formData();
  const seksjonsvar = formData.get("seksjonsvar");
  const pdfGrunnlag = formData.get("pdfGrunnlag");
  const versjon = formData.get("versjon");
  const handling = seksjonshandlingSchema.parse(formData.get("handling"));
  const dokumentasjonskrav = formData.get("dokumentasjonskrav") as string;

  const putSeksjonRequestBody = {
    seksjon: JSON.stringify({
      seksjonId,
      seksjonsvar: normaliserFormData(JSON.parse(seksjonsvar as string)),
      versjon: Number(versjon),
    }),
    dokumentasjonskrav: dokumentasjonskrav === "null" ? null : dokumentasjonskrav,
    pdfGrunnlag: pdfGrunnlag,
  };

  const response = await lagreSeksjon(request, params.soknadId, seksjonId, putSeksjonRequestBody);

  if (response.status !== 200) {
    return {
      error: "Vi klarte ikke å lagre dine svar. Vennligst prøv igjen.",
    };
  }

  invariant(nesteSeksjonId, `Mangler neste seksjon for ${seksjonId}`);
  invariant(forrigeSeksjonId, `Mangler forrige seksjon for ${seksjonId}`);

  return navigerEtterLagring(params.soknadId, handling, nesteSeksjonId, forrigeSeksjonId);
}

export default function ArbeidsforholdSeksjon() {
  const loaderData = useLoaderData<typeof loader>();
  const { seksjon } = loaderData;
  const { soknadId } = useParams();
  const { seksjonId: lagretSeksjonId, versjon, seksjonsvar } = seksjon;
  const registrerteArbeidsforhold = seksjonsvar?.registrerteArbeidsforhold ?? [];

  switch (versjon) {
    case 1:
      return (
        <ArbeidsforholdProvider
          registrerteArbeidsforhold={seksjon?.seksjonsvar?.registrerteArbeidsforhold ?? []}
          dokumentasjonskrav={loaderData.dokumentasjonskrav ?? []}
        >
          <ArbeidsforholdViewV1 />
        </ArbeidsforholdProvider>
      );
    case 2:
      return (
        <ArbeidsforholdProviderV2
          registrerteArbeidsforhold={seksjon?.seksjonsvar?.registrerteArbeidsforhold ?? []}
          dokumentasjonskrav={loaderData.dokumentasjonskrav ?? []}
        >
          <ArbeidsforholdViewV2 />
        </ArbeidsforholdProviderV2>
      );
    case 3:
      return (
        <ArbeidsforholdProviderV3
          registrerteArbeidsforhold={seksjon?.seksjonsvar?.registrerteArbeidsforhold ?? []}
          dokumentasjonskrav={loaderData.dokumentasjonskrav ?? []}
        >
          <ArbeidsforholdViewV3 />
        </ArbeidsforholdProviderV3>
      );
    case 4:
      return (
        <ArbeidsforholdProviderV4
          registrerteArbeidsforhold={
            seksjon.seksjonsvar
              ? [
                  ...(seksjon.seksjonsvar.registrerteArbeidsforhold ?? []),
                  ...(seksjon.seksjonsvar.arbeidsforholdTilUtfylling ?? []),
                ]
              : (loaderData.arbeidsforholdFraRegister ?? []).map(
                  ({ id, arbeidsgiverNavn, startdato, sluttdato }) => ({
                    id,
                    [navnetPåBedriften]: arbeidsgiverNavn ?? undefined,
                    registerperiodeTilUtfylling: { startdato, sluttdato },
                  })
                )
          }
          dokumentasjonskrav={loaderData.dokumentasjonskrav ?? []}
        >
          <ArbeidsforholdViewV4 seksjon={seksjon} />
        </ArbeidsforholdProviderV4>
      );
    default:
      console.error(
        `Ukjent versjonsnummer: ${versjon} for søknadId: ${soknadId} i seksjonId: ${lagretSeksjonId}`
      );
      return (
        <ArbeidsforholdProviderV3
          registrerteArbeidsforhold={registrerteArbeidsforhold}
          dokumentasjonskrav={loaderData.dokumentasjonskrav ?? []}
        >
          <ArbeidsforholdViewV3 />
        </ArbeidsforholdProviderV3>
      );
  }
}
