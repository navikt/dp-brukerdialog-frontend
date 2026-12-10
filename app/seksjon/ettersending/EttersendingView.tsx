import { Accordion, BodyLong, Heading, LocalAlert, ReadMore, VStack } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { hentDokumentasjonskravVisningstittel } from "../dokumentasjon/dokumentasjonskrav.utils";
import { EksterneLenke } from "~/components/EksterneLenke";
import { EttersendingFilOpplasting } from "~/components/filOpplasting/EttersendingFilOpplasting";
import { Dokumentasjonskrav } from "../dokumentasjon/dokumentasjon.types";
import {
  dokumentkravEttersendt,
  dokumentkravSvarSenderIkke,
  dokumentkravSvarSendNå,
  dokumentkravSvarSendtTidligere,
} from "../dokumentasjon/v1/dokumentasjonskrav.komponenter";
import { DokumentasjonskravSomErSendtAvDeg } from "../kvittering/DokumentasjonSomErSendtAvDeg";
import { DokumentasjonSomIkkeSkalSendes } from "../kvittering/DokumentasjonSomIkkeSkalSendes";
import { useEttersending } from "./ettersending.context";
import { getEnv } from "~/utils/env.utils";

export function EttersendingView() {
  const { t, i18n } = useTranslation(["ettersending", "dokumentasjon"]);
  const seksjonnavn = t("side.overskrift");
  const seksjonHeadTitle = t("side.tittel");
  const { ettersendingene, dokumentasjonskravene, innsendtDokumentasjonskrav } = useEttersending();

  const dokumentasjonSomErSendtAvDeg: Dokumentasjonskrav[] = dokumentasjonskravene.filter(
    (krav: Dokumentasjonskrav) =>
      krav.svar === dokumentkravSvarSendNå || krav.svar === dokumentkravEttersendt
  );

  const dokumentasjonSomIkkeSkalSendes: Dokumentasjonskrav[] = dokumentasjonskravene.filter(
    (krav: Dokumentasjonskrav) =>
      krav.svar === dokumentkravSvarSenderIkke || krav.svar === dokumentkravSvarSendtTidligere
  );

  return (
    <div className="innhold">
      <title>{seksjonHeadTitle}</title>
      <VStack gap="space-32">
        <Heading size="large" level="2">
          {seksjonnavn}
        </Heading>

        {innsendtDokumentasjonskrav && (
          <LocalAlert status="success">
            <LocalAlert.Header>
              <LocalAlert.Title>{t("innhold.innsendingVellykketTittel")}</LocalAlert.Title>
            </LocalAlert.Header>
            <LocalAlert.Content>
              {t("innhold.innsendingVellykket", {
                dokumentasjonskrav:
                  hentDokumentasjonskravVisningstittel(
                    innsendtDokumentasjonskrav,
                    t,
                    i18n?.resolvedLanguage ?? i18n?.language
                  ) || t("opplasting.dokumentasjon"),
              })}
            </LocalAlert.Content>
          </LocalAlert>
        )}

        {ettersendingene.length > 0 && (
          <>
            <VStack gap="space-16">
              <BodyLong>{t("innhold.beskrivelse")}</BodyLong>

              <ReadMore header={t("innhold.ettersendingReadMoreTittel")}>
                <BodyLong>{t("innhold.ettersendingReadMore")}</BodyLong>
              </ReadMore>

              {ettersendingene.length > 0 && (
                <VStack gap="space-16" className="mt-32">
                  <Heading size="medium" level="3">
                    {t("side.ettersendHeader")}
                  </Heading>
                  <Accordion>
                    {ettersendingene.map((ettersending: Dokumentasjonskrav, index: number) => (
                      <Accordion.Item key={index} defaultOpen={index === 0}>
                        <Accordion.Header>
                          {hentDokumentasjonskravVisningstittel(
                            ettersending,
                            t,
                            i18n?.resolvedLanguage ?? i18n?.language
                          ) || t("opplasting.dokumentasjon")}
                        </Accordion.Header>
                        <Accordion.Content>
                          <EttersendingFilOpplasting ettersending={ettersending} />
                        </Accordion.Content>
                      </Accordion.Item>
                    ))}
                  </Accordion>
                </VStack>
              )}
            </VStack>
          </>
        )}

        <VStack gap="space-16" className="mt-32">
          {dokumentasjonSomErSendtAvDeg.length > 0 && (
            <VStack gap="space-16">
              <Heading size="small">{t("dokumenter.dokumentasjonViHarMottattFraDeg")}</Heading>
              {dokumentasjonSomErSendtAvDeg.map((krav: Dokumentasjonskrav) => (
                <DokumentasjonskravSomErSendtAvDeg key={krav.id} dokumentasjonskrav={krav} />
              ))}
            </VStack>
          )}

          {dokumentasjonSomIkkeSkalSendes.length > 0 && (
            <VStack gap="space-16">
              <Heading size="small">{t("dokumenter.skalIkkeSendes")}</Heading>
              {dokumentasjonSomIkkeSkalSendes.map((krav: Dokumentasjonskrav) => (
                <DokumentasjonSomIkkeSkalSendes key={krav.id} dokummentasjonskrav={krav} />
              ))}
            </VStack>
          )}
        </VStack>

        <VStack gap="space-16">
          <Heading size="small">{t("innhold.andreDokumenter")}</Heading>
          <BodyLong>{t("innhold.andreDokumenterBeskrivelse")}</BodyLong>
          <EksterneLenke
            href={getEnv("GENERELL_INNSENDING_URL")}
            tekst={t("innhold.sendAndreDokumenter")}
            asButton
            variant="secondary"
          />
        </VStack>
      </VStack>
    </div>
  );
}
