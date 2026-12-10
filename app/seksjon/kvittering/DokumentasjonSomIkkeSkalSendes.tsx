import { BodyShort, Box, Heading, HStack, ReadMore, VStack } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { hentDokumentasjonskravVisningstittel } from "../dokumentasjon/dokumentasjonskrav.utils";
import { DokumentasjonskravInnhold } from "../dokumentasjon/v1/DokumentasjonskravInnhold";
import { Dokumentasjonskrav } from "../dokumentasjon/dokumentasjon.types";
import { dokumentkravSvarSendtTidligere } from "~/seksjon/dokumentasjon/v1/dokumentasjonskrav.komponenter";

interface IProps {
  dokummentasjonskrav: Dokumentasjonskrav;
}

export function DokumentasjonSomIkkeSkalSendes({ dokummentasjonskrav }: IProps) {
  const { t, i18n } = useTranslation(["kvittering", "dokumentasjon"]);
  return (
    <Box padding="space-16" background="sunken" borderRadius="12">
      <VStack gap="space-8">
        <VStack gap="space-8">
          <HStack gap="space-8" justify="space-between">
            <Heading size="xsmall" level="4">
              {hentDokumentasjonskravVisningstittel(
                dokummentasjonskrav,
                t,
                i18n?.resolvedLanguage ?? i18n?.language
              )}
            </Heading>
          </HStack>

          <BodyShort>
            {dokummentasjonskrav.svar === dokumentkravSvarSendtTidligere
              ? t("dokumentkort.sendtTidligere")
              : t("dokumentkort.senderIkke")}
            <br />
            {dokummentasjonskrav.begrunnelse}
          </BodyShort>
        </VStack>

        <ReadMore header={t("dokumentkort.lesMerTittel")}>
          <DokumentasjonskravInnhold type={dokummentasjonskrav.type} />
        </ReadMore>
      </VStack>
    </Box>
  );
}
