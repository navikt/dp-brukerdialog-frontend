import { LinkCard } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { hentDokumentasjonskravVisningstittel } from "../dokumentasjon/dokumentasjonskrav.utils";
import { getEnv } from "~/utils/env.utils";
import { formaterNorskDato } from "~/utils/formatering.utils";
import { Dokumentasjonskrav } from "../dokumentasjon/dokumentasjon.types";

interface IProps {
  dokumentasjonskrav: Dokumentasjonskrav;
}

export function DokumentasjonskravSomErSendtAvDeg({ dokumentasjonskrav }: IProps) {
  const { bundle } = dokumentasjonskrav;
  const { t, i18n } = useTranslation(["kvittering", "dokumentasjon"]);
  const tittel = hentDokumentasjonskravVisningstittel(
    dokumentasjonskrav,
    t,
    i18n?.resolvedLanguage ?? i18n?.language
  );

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
