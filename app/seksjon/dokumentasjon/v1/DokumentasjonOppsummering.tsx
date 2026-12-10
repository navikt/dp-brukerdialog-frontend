import { DownloadIcon } from "@navikt/aksel-icons";
import { Button, FormSummary } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { useTypedRouteLoaderData } from "~/hooks/useTypedRouteLoaderData";
import { Dokumentasjonskrav } from "~/seksjon/dokumentasjon/dokumentasjon.types";
import { hentDokumentasjonskravVisningstittel } from "../dokumentasjonskrav.utils";
import {
  lagDokumentasjonskravKomponenter,
  velgHvaDuVilGjøre,
} from "~/seksjon/dokumentasjon/v1/dokumentasjonskrav.komponenter";
import { FormSummaryFooter } from "~/seksjon/oppsummering/FormSummaryFooter";
import { lastnedDokument } from "~/utils/dokument.utils";
import { getEnv } from "~/utils/env.utils";
import { finnOptionLabel } from "~/utils/seksjon.utils";

interface IProps {
  dokumentasjonskrav: string[];
}

export function DokumentasjonOppsummering({ dokumentasjonskrav }: IProps) {
  const { t, i18n } = useTranslation("dokumentasjon");
  const { søknadId } = useTypedRouteLoaderData("routes/$soknadId");

  const dokumentasjonskravKomponenter = lagDokumentasjonskravKomponenter(t);

  const alleDokumentasjonskrav = (dokumentasjonskrav ?? []).flatMap(
    (alleDokumentasjonskravForSeksjon) => {
      return JSON.parse(alleDokumentasjonskravForSeksjon) as Dokumentasjonskrav;
    }
  );

  return (
    <FormSummary>
      <FormSummary.Header>
        <FormSummary.Heading level="2">{t("oppsummering.overskrift")}</FormSummary.Heading>
      </FormSummary.Header>
      <FormSummary.Answers>
        {alleDokumentasjonskrav.map((dokumentasjonskrav) => {
          return (
            <FormSummary.Answer key={dokumentasjonskrav.id}>
              <FormSummary.Label>
                {hentDokumentasjonskravVisningstittel(
                  dokumentasjonskrav,
                  t,
                  i18n?.resolvedLanguage ?? i18n?.language
                )}
              </FormSummary.Label>
              <FormSummary.Value>
                {(dokumentasjonskrav.svar &&
                  finnOptionLabel(
                    dokumentasjonskravKomponenter,
                    velgHvaDuVilGjøre,
                    dokumentasjonskrav.svar
                  )) + ":"}
              </FormSummary.Value>
              {dokumentasjonskrav.begrunnelse && (
                <FormSummary.Value>{dokumentasjonskrav.begrunnelse}</FormSummary.Value>
              )}
              {dokumentasjonskrav.bundle && (
                <Button
                  variant="tertiary"
                  className="mt-16"
                  size="small"
                  icon={<DownloadIcon aria-hidden />}
                  onClick={() =>
                    lastnedDokument(dokumentasjonskrav.bundle?.filsti, dokumentasjonskrav.tittel)
                  }
                >
                  {t("oppsummering.lastNed")}
                </Button>
              )}
            </FormSummary.Answer>
          );
        })}
      </FormSummary.Answers>
      <FormSummaryFooter
        seksjonsUrl={`${getEnv("BASE_PATH")}/${søknadId}/dokumentasjon`}
        redigerbar={true}
        seksjonnavn={t("oppsummering.overskrift")}
      />
    </FormSummary>
  );
}
