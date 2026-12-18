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

type Steg = {
  tittel: string;
  path: string;
};

type FremgangSteg = Steg & {
  fullført?: boolean;
};

type StegResponse = {
  seksjoner: string[];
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

function fyllTommeSteger(steg: Steg[]): FremgangSteg[] {
  return steg.map((step) => {
    return { ...step, fullført: false };
  });
}

// I saksbehandlermodus registreres ikke dokumentasjon, så det steget er skjult.
function hentStegForModus(saksbehandlermodus: boolean): Steg[] {
  return saksbehandlermodus
    ? stegISøknaden.filter((steg) => steg.path !== "dokumentasjon")
    : stegISøknaden;
}

function erFullført(status?: string) {
  return status === "INNSENDT" || status === "JOURNALFØRT";
}

function finnAktivSteg(seksjoner: FremgangSteg[], urlPath: string) {
  const url = new URL(urlPath);
  const pathParts = url.pathname.split("/");
  const seksjonsIdFraUrl = pathParts[pathParts.length - 1];

  const seksjonIndeks = seksjoner.findIndex((seksjon) => seksjon.path === seksjonsIdFraUrl);

  if (seksjonIndeks === -1) {
    return seksjoner.findIndex((data) => data.fullført === false);
  }
  return seksjonIndeks;
}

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

  const [progressResponse, sistOppdatertResponse, søknaderResponse, papirsøknadResponse] =
    await Promise.all([
      hentSøknadFremgangInfo(request, params.soknadId),
      hentSøknadSistOppdatert(request, params.soknadId),
      saksbehandlermodus ? null : hentSøknader(request),
      saksbehandlermodus ? hentPapirsøknad(request, params.soknadId) : null,
    ]);

  let søknadFullført: boolean | undefined;
  let papirsøknad: PapirsøknadBannerInfo | null = null;

  if (søknaderResponse?.ok) {
    const søknader: Søknad[] = await søknaderResponse.json();
    const søknad = søknader.find((s) => s.søknadId === params.soknadId);
    søknadFullført = erFullført(søknad?.status);
  }

  if (papirsøknadResponse) {
    if (!papirsøknadResponse.ok) {
      // 403: tilgangskontrollen avviste tilgang til personen søknaden gjelder.
      const status = [403, 404].includes(papirsøknadResponse.status)
        ? papirsøknadResponse.status
        : 500;
      throw new Response("Klarte ikke å hente papirsøknaden", { status });
    }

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
