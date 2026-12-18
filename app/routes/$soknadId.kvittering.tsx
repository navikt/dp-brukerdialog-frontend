import { Alert, Button, VStack } from "@navikt/ds-react";
import { Link, LoaderFunctionArgs, redirect } from "react-router";
import invariant from "tiny-invariant";
import { hentAlleSeksjoner } from "~/models/hent-alle-seksjoner.server";
import { hentDokumentasjonskrav } from "~/models/hent-dokumentasjonskrav.server";
import { Dokumentasjonskrav } from "~/seksjon/dokumentasjon/dokumentasjon.types";
import KvitteringView from "~/seksjon/kvittering/KvitteringView";
import {
  ArbeidssøkerStatus,
  hentArbeidssøkerStatus,
} from "~/models/hent-arbeidssøkerStatus.server";
import { hentPapirsøknad, Papirsøknad } from "~/models/saksbehandler-soknad.server";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

export type KvitteringSeksjon = {
  seksjoner: [] | null;
  dokumentasjonskrav: Dokumentasjonskrav[] | null;
  arbeidssøkerStatus: ArbeidssøkerStatus | null;
};

export async function loader({ request, params }: LoaderFunctionArgs<KvitteringSeksjon>) {
  invariant(params.soknadId, "Søknad ID er påkrevd");

  // Saksbehandler får en enkel bekreftelse i stedet for innbyggerkvitteringen,
  // men bare når papirsøknaden faktisk er sendt inn (journalført).
  if (erSaksbehandlermodus()) {
    const papirsøknadResponse = await hentPapirsøknad(request, params.soknadId);

    if (!papirsøknadResponse.ok) {
      const status = [403, 404].includes(papirsøknadResponse.status)
        ? papirsøknadResponse.status
        : 500;
      throw new Response("Klarte ikke å hente papirsøknaden", { status });
    }

    const { tilstand }: Papirsøknad = await papirsøknadResponse.json();

    if (tilstand !== "JOURNALFØRT") {
      return redirect(`/${params.soknadId}/oppsummering`);
    }

    return { seksjoner: null, dokumentasjonskrav: null, arbeidssøkerStatus: null };
  }

  const alleSeksjonerResponse = await hentAlleSeksjoner(request, params.soknadId);
  const arbeidssøkerStatus = await hentArbeidssøkerStatus(request);

  if (alleSeksjonerResponse.ok) {
    const dokumentasjonskravResponse = await hentDokumentasjonskrav(request, params.soknadId);

    if (!dokumentasjonskravResponse.ok) {
      return {
        seksjoner: await alleSeksjonerResponse.json(),
        dokumentasjonskrav: null,
        arbeidssøkerStatus: arbeidssøkerStatus,
      };
    }

    const dokumentasjonskravJson = await dokumentasjonskravResponse.json();
    const dokumentasjonskrav = dokumentasjonskravJson.flatMap((dokumentasjonskrav: string) =>
      JSON.parse(dokumentasjonskrav)
    );

    return {
      seksjoner: await alleSeksjonerResponse.json(),
      arbeidssøkerStatus: arbeidssøkerStatus,
      dokumentasjonskrav: dokumentasjonskrav,
    };
  }

  return {
    seksjoner: null,
    dokumentasjonskrav: null,
    arbeidssøkerStatus,
  };
}

export default function KvitteringSide() {
  if (erSaksbehandlermodus()) {
    return <SaksbehandlerKvittering />;
  }

  return <KvitteringView />;
}

function SaksbehandlerKvittering() {
  return (
    <div className="innhold">
      <title>Søknaden er registrert</title>
      <VStack gap="space-24">
        <Alert variant="success">Søknaden er registrert og sendt til saksbehandling</Alert>
        <div>
          <Button as={Link} to="/saksbehandler" variant="secondary">
            Registrer en ny papirsøknad
          </Button>
        </div>
      </VStack>
    </div>
  );
}
