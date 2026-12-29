import { FormProgress, Heading } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { LoaderFunctionArgs, Outlet, redirect, useLoaderData, useLocation } from "react-router";
import invariant from "tiny-invariant";
import { PapirsøknadBanner, PapirsøknadBannerInfo } from "~/components/PapirsøknadBanner";
import { SøknadIkon } from "~/components/SøknadIkon";
import { hentSøknadFremgangInfo } from "~/models/hent-søknad-fremgrang-info.server";
import { hentSøknadSistOppdatert } from "~/models/hent-søknad-sist-oppdatert";
import { hentSøknader } from "~/models/hent-søknader";
import { Søknad } from "~/models/hent-søknader-for-ident";
import { hentPapirsøknad, Papirsøknad } from "~/models/saksbehandler-soknad.server";
import { erSaksbehandlermodus } from "~/utils/modus.utils";
import { validerSøknadId } from "~/utils/seksjon.utils";
import {
  erFullført,
  finnAktivSteg,
  fyllTommeSteger,
  hentStegForModus,
  type FremgangSteg,
} from "~/utils/søknadssteg.utils";

type StegResponse = {
  seksjoner: string[];
};

export type SoknadIdRoute = {
  søknadProgress: FremgangSteg[];
  aktivSteg: number;
  sistOppdatert?: Date;
  søknadId: string;
  papirsøknad: PapirsøknadBannerInfo | null;
};

const SIDER_TILGJENGELIG_ETTER_INNSENDING = ["kvittering", "ettersending"];

export async function loader({
  request,
  url,
  params,
}: LoaderFunctionArgs): Promise<SoknadIdRoute | Response> {
  invariant(params.soknadId, "Søknad ID er påkrevd");
  validerSøknadId(params.soknadId);

  const seksjonId = url.pathname.split("/").at(-1)!;
  const saksbehandlermodus = erSaksbehandlermodus();
  const steg = hentStegForModus(saksbehandlermodus);

  let søknaderPromise: Promise<Response> | null = null;
  let papirsøknadPromise: Promise<Response> | null = null;
  let søknadFullført: boolean | undefined;
  let papirsøknad: PapirsøknadBannerInfo | null = null;

  if (saksbehandlermodus) {
    papirsøknadPromise = hentPapirsøknad(request, params.soknadId);
  } else {
    søknaderPromise = hentSøknader(request);
  }

  const [progressResponse, sistOppdatertResponse, søknaderResponse, papirsøknadResponse] =
    await Promise.all([
      hentSøknadFremgangInfo(request, params.soknadId),
      hentSøknadSistOppdatert(request, params.soknadId),
      søknaderPromise,
      papirsøknadPromise,
    ]);

  if (søknaderResponse?.ok) {
    const søknader: Søknad[] = await søknaderResponse.json();
    const søknad = søknader.find((s) => s.søknadId === params.soknadId);
    søknadFullført = erFullført(søknad?.status);
  }

  if (papirsøknadResponse && !papirsøknadResponse.ok) {
    const { status } = papirsøknadResponse;
    throw new Response("Klarte ikke å hente papirsøknaden", {
      status: status === 403 || status === 404 ? status : 500,
    });
  }

  if (papirsøknadResponse?.ok) {
    const { ident, mottattDato, fagsakId, tilstand }: Papirsøknad =
      await papirsøknadResponse.json();
    papirsøknad = { ident, mottattDato, fagsakId };
    søknadFullført = erFullført(tilstand);
  }

  if (søknadFullført !== undefined) {
    const erPåKvitteringEllerEttersending = SIDER_TILGJENGELIG_ETTER_INNSENDING.includes(seksjonId);

    if (!erPåKvitteringEllerEttersending && søknadFullført) {
      return redirect(`/${params.soknadId}/kvittering`);
    }

    if (erPåKvitteringEllerEttersending && !søknadFullført) {
      return redirect(`/${params.soknadId}/personalia`);
    }
  }

  const sistOppdatert = sistOppdatertResponse.ok
    ? new Date(await sistOppdatertResponse.json())
    : undefined;

  if (!progressResponse.ok) {
    return {
      søknadProgress: fyllTommeSteger(steg),
      aktivSteg: 1,
      sistOppdatert: sistOppdatert,
      søknadId: params.soknadId,
      papirsøknad,
    };
  }

  const { seksjoner }: StegResponse = await progressResponse.json();
  const fullførtSøknaden = seksjoner.includes("oppsummering");

  if (fullførtSøknaden) {
    return redirect(`/${params.soknadId}/kvittering`);
  }

  const søknadSeksjoner: FremgangSteg[] = steg.map((step) => ({
    ...step,
    fullført:
      seksjoner.includes(step.path) ||
      (step.path == "dokumentasjon" && seksjonId == "oppsummering"),
  }));

  return {
    søknadProgress: søknadSeksjoner,
    aktivSteg: finnAktivSteg(søknadSeksjoner, url.href) + 1,
    sistOppdatert: sistOppdatert,
    søknadId: params.soknadId,
    papirsøknad,
  };
}

export default function SoknadIdLayoutSide() {
  const { t } = useTranslation("felles");
  const loaderData = useLoaderData<typeof loader>();
  const progressData = loaderData?.søknadProgress;
  const location = useLocation();
  const erEttersending = location.pathname.includes("/ettersending");

  return (
    <main id="maincontent" tabIndex={-1}>
      {loaderData?.papirsøknad && <PapirsøknadBanner {...loaderData.papirsøknad} />}
      <div className="søknad-header">
        <SøknadIkon />
        <Heading size="large" level="1">
          {t("søknadTittel")}
        </Heading>
      </div>
      {!erEttersending && (
        <div className="progressbar">
          <FormProgress totalSteps={progressData.length} activeStep={loaderData?.aktivSteg || 1}>
            {progressData.map((steg) => (
              <FormProgress.Step href={steg.path} completed={steg.fullført} interactive={false}>
                {t(steg.tittel)}
              </FormProgress.Step>
            ))}
          </FormProgress>
        </div>
      )}
      <Outlet />
    </main>
  );
}
