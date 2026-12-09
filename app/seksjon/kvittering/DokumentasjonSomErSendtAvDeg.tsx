import { LinkCard } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { getEnv } from "~/utils/env.utils";
import { formaterNorskDato } from "~/utils/formatering.utils";
import { Dokumentasjonskrav } from "../dokumentasjon/dokumentasjon.types";

interface IProps {
  dokumentasjonskrav: Dokumentasjonskrav;
}

export function DokumentasjonskravSomErSendtAvDeg({ dokumentasjonskrav }: IProps) {
  const { bundle, tittel } = dokumentasjonskrav;
  const { t } = useTranslation("kvittering");

  return (
    <LinkCard>
      <LinkCard.Title>
        {bundle?.filsti ? (
          <LinkCard.Anchor
            href={`${getEnv("BASE_PATH")}/api/dokumentasjonskrav/${encodeURIComponent(bundle.filsti)}/vis-fil`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {tittel}
          </LinkCard.Anchor>
        ) : (
          tittel
        )}
      </LinkCard.Title>
      <LinkCard.Description>
        {bundle?.tidspunkt &&
          t("dokumenter.sendtAvDeg", {
            dato: formaterNorskDato(new Date(bundle.tidspunkt)),
          })}
      </LinkCard.Description>
    </LinkCard>
  );
}
