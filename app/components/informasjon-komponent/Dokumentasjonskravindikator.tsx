import { Box } from "@navikt/ds-react";
import { Dokumentasjonskravindikator } from "~/components/Komponent.types";
import { FileTextIcon } from "@navikt/aksel-icons";
import { useTranslation } from "react-i18next";

interface IProps {
  props: Dokumentasjonskravindikator;
}

export function Dokumentasjonskravindikator({ props }: IProps) {
  const { t } = useTranslation("felles");

  return (
    <Box padding="space-8">
      <span style={{ float: "left", marginRight: "0.8rem" }}>
        <FileTextIcon fontSize="1.5rem" aria-hidden />
      </span>
      <span>{t("dokumentasjonskravindikator.beskrivelse", { dokument: props.label })}</span>
    </Box>
  );
}
