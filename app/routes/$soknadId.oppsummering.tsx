import { ActionFunctionArgs, LoaderFunctionArgs, redirect, useLoaderData } from "react-router";
import { useTranslation } from "react-i18next";
import invariant from "tiny-invariant";
import { hentAlleSeksjoner } from "~/models/hent-alle-seksjoner.server";
import { hentDokumentasjonskrav } from "~/models/hent-dokumentasjonskrav.server";
import { sendSøknad } from "~/models/send-søknad.server";
import { OppsummeringView } from "~/seksjon/oppsummering/OppsummeringView";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

type Oppsummering = {
  seksjoner: OppsummeringSeksjon[];
  dokumentasjonskrav: string[];
};

type OppsummeringSeksjon = {
  seksjonId: string;
  data: string;
};

export async function loader({
  request,
  params,
}: LoaderFunctionArgs): Promise<Oppsummering | null> {
  invariant(params.soknadId, "Søknad ID er påkrevd");

  const alleSeksjonerResponse = await hentAlleSeksjoner(request, params.soknadId);

  if (alleSeksjonerResponse.ok) {
    // Dokumentasjonskrav er ikke en del av registrering av papirsøknad.
    if (erSaksbehandlermodus()) {
      return { seksjoner: await alleSeksjonerResponse.json(), dokumentasjonskrav: [] };
    }

    const alleDokumentasjonskravResponse = await hentDokumentasjonskrav(request, params.soknadId);
    return {
      seksjoner: await alleSeksjonerResponse.json(),
      dokumentasjonskrav: alleDokumentasjonskravResponse.ok
        ? await alleDokumentasjonskravResponse.json()
        : undefined,
    };
  }

  return null;
}

export async function action({ request, params }: ActionFunctionArgs) {
  invariant(params.soknadId, "SøknadId er påkrevd");
  const nesteSeksjonId = "kvittering";

  const response = await sendSøknad(request, params.soknadId);
  // Statuskode for innsending i saksbehandler-API-et er ikke spesifisert, så alle 2xx godtas der.
  const innsendt = erSaksbehandlermodus() ? response.ok : response.status === 200;

  if (innsendt) {
    return redirect(`/${params.soknadId}/${nesteSeksjonId}`);
  } else {
    return {
      error: "Noe gikk galt ved innsending av søknaden. Vennligst prøv på nytt.",
    };
  }
}

export default function OppsummeringSide() {
  const { t } = useTranslation("oppsummering");
  const loaderData = useLoaderData<typeof loader>();

  if (!loaderData) {
    return <div>{t("feil.kunneIkkeHenteSeksjoner")}</div>;
  }

  return <OppsummeringView />;
}
