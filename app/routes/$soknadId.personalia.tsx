import {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  redirect,
  useLoaderData,
  useParams,
} from "react-router";
import invariant from "tiny-invariant";
import { hentPersonalia } from "~/models/hent-personalia.server";
import { hentSeksjon } from "~/models/hent-seksjon.server";
import { lagreSeksjon } from "~/models/lagre-seksjon.server";
import {
  lagreSøknadPersonalia,
  PutSøknadPersonaliaRequestBody,
} from "~/models/lagre-søknad-personalia.server";
import { Dokumentasjonskrav } from "~/seksjon/dokumentasjon/dokumentasjon.types";
import {
  adresselinje1FraPdl,
  adresselinje2FraPdl,
  adresselinje3FraPdl,
  alderFraPdl,
  etternavnFraPdl,
  fornavnFraPdl,
  kontonummerFraKontoregister,
  landFraPdl,
  landkodeFraPdl,
  mellomnavnFraPdl,
  PersonaliaSvar,
  postnummerFraPdl,
  poststedFraPdl,
} from "~/seksjon/personalia/v1/personalia.komponenter";
import { PersonaliaViewV1 } from "~/seksjon/personalia/v1/PersonaliaViewV1";
import {
  filtrerSeksjonsvar,
  hentSeksjonsspråk,
  normaliserFormData,
} from "~/utils/action.utils.server";
import { erSaksbehandlermodus } from "~/utils/modus.utils";
import { Seksjonshandling, seksjonshandlingSchema } from "~/utils/Seksjonshandling";
import { hentSeksjonKonfig } from "~/seksjon/seksjoner.konfig";

const { seksjonId, nyesteVersjon, nesteSeksjonId } = hentSeksjonKonfig("personalia");

export type Personalia = {
  person: Person;
  kontonummer: string | null;
};

export type Person = {
  fornavn: string;
  mellomnavn: string;
  etternavn: string;
  fødselsdato: string;
  alder: number;
  ident: string;
  postAdresse: Adresse;
  folkeregistrertAdresse: Adresse;
};

export type Adresse = {
  adresselinje1: string;
  adresselinje2: string;
  adresselinje3: string;
  postnummer: string;
  poststed: string;
  landkode: string;
  land: string;
};

export type PersonaliaSeksjon = {
  seksjon: {
    seksjonId: string;
    versjon: number;
    seksjonsvar?: PersonaliaSvar;
  };
  personalia?: Personalia | null;
  dokumentasjonskrav: Dokumentasjonskrav[] | null;
};

export async function loader({ params, request }: LoaderFunctionArgs): Promise<PersonaliaSeksjon> {
  invariant(params.soknadId, "Søknad ID er påkrevd");

  const personaliaResponse = await hentPersonalia(request, params.soknadId);
  const seksjonResponse = await hentSeksjon(request, params.soknadId, seksjonId);

  if (!personaliaResponse.ok) {
    return {
      seksjon: {
        seksjonId: seksjonId,
        versjon: nyesteVersjon,
      },
      personalia: null,
      dokumentasjonskrav: null,
    };
  }

  if (!seksjonResponse.ok) {
    return {
      seksjon: {
        seksjonId: seksjonId,
        versjon: nyesteVersjon,
      },
      personalia: await personaliaResponse.json(),
      dokumentasjonskrav: null,
    };
  }

  const seksjonsdata = await seksjonResponse.json();

  return {
    ...seksjonsdata,
    personalia: await personaliaResponse.json(),
    dokumentasjonskrav: null,
  };
}

export async function action({ request, params }: ActionFunctionArgs) {
  invariant(params.soknadId, "SøknadId er påkrevd");

  const formData = await request.formData();
  const seksjonsvar = filtrerSeksjonsvar(formData);
  if (erSaksbehandlermodus()) {
    // Kontonummer registreres ikke i papirsøknader, uansett hva som kommer fra klienten.
    seksjonsvar[kontonummerFraKontoregister] = "";
  }
  const pdfGrunnlag = formData.get("pdfGrunnlag");
  const versjon = formData.get("versjon");
  const handling = seksjonshandlingSchema.parse(formData.get("handling"));

  const putSeksjonRequestBody = {
    seksjon: JSON.stringify({
      seksjonId: seksjonId,
      seksjonsvar: normaliserFormData(seksjonsvar),
      versjon: Number(versjon),
      språk: hentSeksjonsspråk(formData),
    }),
    dokumentasjonskrav: null,
    pdfGrunnlag: pdfGrunnlag,
  };

  const lagreSeksjonResponse = await lagreSeksjon(
    request,
    params.soknadId,
    seksjonId,
    putSeksjonRequestBody
  );

  if (lagreSeksjonResponse.status !== 200) {
    return {
      error: "Vi klarte ikke å lagre dine svar. Vennligst prøv igjen.",
    };
  }

  const putSøknadPersonaliaRequestBody: PutSøknadPersonaliaRequestBody = {
    fornavn: formData.get(fornavnFraPdl)?.toString() || "Ukjent fornavn",
    mellomnavn: formData.get(mellomnavnFraPdl)?.toString(),
    etternavn: formData.get(etternavnFraPdl)?.toString() || "Ukjent etternavn",
    alder: formData.get(alderFraPdl)?.toString() || "0",
    adresselinje1: formData.get(adresselinje1FraPdl)?.toString(),
    adresselinje2: formData.get(adresselinje2FraPdl)?.toString(),
    adresselinje3: formData.get(adresselinje3FraPdl)?.toString(),
    postnummer: formData.get(postnummerFraPdl)?.toString(),
    poststed: formData.get(poststedFraPdl)?.toString(),
    landkode: formData.get(landkodeFraPdl)?.toString(),
    land: formData.get(landFraPdl)?.toString(),
    // Kontonummer registreres ikke i papirsøknader.
    kontonummer: erSaksbehandlermodus()
      ? ""
      : formData.get(kontonummerFraKontoregister)?.toString(),
  };

  const lagreSøknadPersonaliaResponse = await lagreSøknadPersonalia(
    request,
    params.soknadId,
    putSøknadPersonaliaRequestBody
  );

  if (lagreSøknadPersonaliaResponse.status !== 200) {
    return {
      error: "Vi klarte ikke å lagre dine svar. Vennligst prøv igjen.",
    };
  }

  if (handling === Seksjonshandling.fortsettSenere) {
    return null;
  }

  invariant(nesteSeksjonId, `Mangler neste seksjon for ${seksjonId}`);

  return redirect(`/${params.soknadId}/${nesteSeksjonId}`);
}

export default function PersonaliaSeksjon() {
  const loaderData = useLoaderData<typeof loader>();
  const { seksjon } = loaderData;
  const { soknadId } = useParams();

  switch (seksjon?.versjon ?? nyesteVersjon) {
    case 1:
      return <PersonaliaViewV1 />;
    default:
      console.error(
        `Ukjent versjonsnummer: ${seksjon?.versjon} for søknadId: ${soknadId} i seksjonId: ${seksjon?.seksjonId}`
      );
      return <PersonaliaViewV1 />;
  }
}
