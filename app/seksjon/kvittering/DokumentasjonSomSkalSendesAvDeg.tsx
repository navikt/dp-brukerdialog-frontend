import { Box, Heading, HStack, ReadMore, Tag, VStack } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { hentDokumentasjonskravVisningstittel } from "../dokumentasjon/dokumentasjonskrav.utils";
import { Dokumentasjonskrav } from "../dokumentasjon/dokumentasjon.types";
import { DokumentasjonskravInnhold } from "../dokumentasjon/v1/DokumentasjonskravInnhold";

interface IProps {
  dokumentasjonskrav: Dokumentasjonskrav;
}

export function DokumentasjonSomSkalSendesAvDeg({ dokumentasjonskrav }: IProps) {
  const { t, i18n } = useTranslation(["kvittering", "dokumentasjon"]);
  return (
    <Box padding="space-16" borderRadius="12" borderWidth="1" borderColor="neutral-subtle">
      <VStack gap="space-16">
        <HStack gap="space-16" justify="space-between" wrap={false} align="start">
          <Heading size="xsmall" level="4">
            {hentDokumentasjonskravVisningstittel(
              dokumentasjonskrav,
              t,
              i18n?.resolvedLanguage ?? i18n?.language
            )}
          </Heading>
          <Tag variant="warning" size="xsmall">
            {t("dokumentkort.tag")}
          </Tag>
        </HStack>

        <ReadMore header={t("dokumentkort.lesMerTittel")}>
          <DokumentasjonskravInnhold type={dokumentasjonskrav.type} />
        </ReadMore>
      </VStack>
    </Box>
  );
}
