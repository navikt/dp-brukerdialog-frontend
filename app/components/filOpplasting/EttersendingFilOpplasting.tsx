import { Box, Button, ErrorMessage, FileObject, VStack } from "@navikt/ds-react";
import { FileUploadDropzone, FileUploadItem } from "@navikt/ds-react/FileUpload";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import {
  Dokumentasjonskrav,
  DokumentasjonskravFeilType,
  DokumentkravFil,
  FilOpplastingFeilType,
} from "~/seksjon/dokumentasjon/dokumentasjon.types";
import { useEttersending } from "~/seksjon/ettersending/ettersending.context";
import {
  hentFilFeilmelding,
  hentMaksFilStørrelseMB,
  hentTillatteFiltyperString,
  hentTillatteFiltyperTekst,
  MAX_ANTALL_FILER,
  MAX_FIL_STØRRELSE,
  TILLATTE_FILFORMAT,
} from "~/utils/dokument.utils";
import { getEnv } from "~/utils/env.utils";
import { DokumentasjonskravInnhold } from "../../seksjon/dokumentasjon/v1/DokumentasjonskravInnhold";

interface IProps {
  ettersending: Dokumentasjonskrav;
}

export function EttersendingFilOpplasting({ ettersending }: IProps) {
  const { t } = useTranslation("ettersending");
  const { soknadId } = useParams();
  const {
    oppdaterEttersending,
    validerteKrav,
    tekniskeFeilKrav,
    lagrer,
    lagrerKravId,
    validerOgLagre,
  } = useEttersending();
  const valideringStartet = validerteKrav.includes(ettersending.id);
  const [sletterFil, setSletterFil] = useState(false);

  const ettersendingFiler = ettersending.filer || [];
  const antallFeil = ettersendingFiler.filter((fil) => fil.feil).length;
  const lasterOpp = ettersendingFiler.some((fil) => fil.lasterOpp);

  async function lastOppfiler(filer: FileObject[]) {
    const filerMedFeil: DokumentkravFil[] = [];
    const filerKlarTilOpplasting: DokumentkravFil[] = [];

    filer.forEach((fil: FileObject) => {
      const erGyldigFormat = TILLATTE_FILFORMAT.some((format) => fil.file.name.endsWith(format));
      const erDuplikat = ettersendingFiler.some(
        (f) => f.filnavn === fil.file.name && f.storrelse === fil.file.size
      );

      if (!erGyldigFormat) {
        filerMedFeil.push({
          id: crypto.randomUUID(),
          filnavn: fil.file.name,
          feil: FilOpplastingFeilType.UGYLDIG_FORMAT,
        });
      } else if (erDuplikat) {
        filerMedFeil.push({
          id: crypto.randomUUID(),
          filnavn: fil.file.name,
          feil: FilOpplastingFeilType.DUPLIKAT_FIL,
        });
      } else if (fil.file.size > MAX_FIL_STØRRELSE) {
        filerMedFeil.push({
          id: crypto.randomUUID(),
          filnavn: fil.file.name,
          feil: FilOpplastingFeilType.FIL_FOR_STOR,
        });
      } else {
        filerKlarTilOpplasting.push({
          id: crypto.randomUUID(),
          file: fil.file,
          filnavn: fil.file.name,
          lasterOpp: true,
        });
      }
    });

    oppdaterEttersending({
      ...ettersending,
      filer: [...ettersendingFiler, ...filerKlarTilOpplasting, ...filerMedFeil],
    });

    if (filerKlarTilOpplasting.length > 0) {
      const responser = await Promise.all(
        filerKlarTilOpplasting.map(async (fil) => {
          if (!fil.file) {
            console.error("Mangler fil data");
            return;
          }

          const formData = new FormData();
          formData.append("fil", fil.file);

          const url = `${getEnv("BASE_PATH")}/api/dokumentasjonskrav/${soknadId}/${ettersending.id}/last-opp-fil`;
          const respons = await fetch(url, { method: "POST", body: formData });

          if (!respons.ok) {
            return {
              filnavn: fil.file.name,
              storrelse: fil.file.size,
              lasterOpp: false,
              feil: FilOpplastingFeilType.TEKNISK_FEIL,
              id: fil.id,
            };
          }

          const filer = await respons.json();

          return {
            ...filer[0], // Mellomlagring returnerer en liste
            lasterOpp: false,
            feil: undefined,
            id: fil.id,
          };
        })
      );

      const oppdaterteFiler = [...ettersendingFiler, ...filerKlarTilOpplasting, ...filerMedFeil];

      oppdaterEttersending({
        ...ettersending,
        filer: oppdaterteFiler.map((fil) => ({
          ...fil,
          ...responser.find((respons) => respons?.id === fil.id),
        })),
      });
    }
  }

  async function slettEnFil(fil: DokumentkravFil) {
    if (!fil.filsti) {
      const oppdaterteFiler = ettersendingFiler.filter((f) => f.id !== fil.id);

      oppdaterEttersending({
        ...ettersending,
        filer: oppdaterteFiler.length > 0 ? oppdaterteFiler : undefined,
        feil: oppdaterteFiler.some((fil) => fil.feil)
          ? DokumentasjonskravFeilType.FIL_OPPLASTING_FEIL
          : undefined,
      });

      return;
    }

    try {
      setSletterFil(true);
      const formData = new FormData();
      formData.append("filsti", fil.filsti);

      const response = await fetch(
        `${getEnv("BASE_PATH")}/api/dokumentasjonskrav/${soknadId}/${ettersending.id}/slett-fil`,
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        console.error("Feil ved sletting av fil med filsti:", fil.filsti);

        const oppdaterteFiler = ettersending.filer?.map((f) =>
          f.id === fil.id ? { ...f, feil: FilOpplastingFeilType.SLETTING_FEIL } : f
        );

        oppdaterEttersending({
          ...ettersending,
          filer: oppdaterteFiler,
          feil: DokumentasjonskravFeilType.FIL_OPPLASTING_FEIL,
        });

        return;
      }

      const oppdaterteFiler = ettersendingFiler.filter((f) => f.filsti !== fil.filsti);

      oppdaterEttersending({
        ...ettersending,
        filer: oppdaterteFiler.length > 0 ? oppdaterteFiler : undefined,
        feil: oppdaterteFiler.some((fil) => fil.feil)
          ? DokumentasjonskravFeilType.FIL_OPPLASTING_FEIL
          : undefined,
      });

      return await response.text();
    } catch (error) {
      console.error("Uventet feil ved sletting av fil:", error);

      const oppdaterteFiler = ettersendingFiler.map((f) =>
        f.id === fil.id ? { ...f, feil: FilOpplastingFeilType.SLETTING_FEIL } : f
      );

      oppdaterEttersending({
        ...ettersending,
        filer: oppdaterteFiler,
        feil: DokumentasjonskravFeilType.FIL_OPPLASTING_FEIL,
      });
    } finally {
      setSletterFil(false);
    }
  }

  return (
    <Box>
      <VStack gap="space-16">
        {ettersending.type && <DokumentasjonskravInnhold type={ettersending.type} />}

        <form method="post" encType="multipart/form-data">
          <FileUploadDropzone
            disabled={lagrer || lasterOpp || sletterFil}
            className="mt-16 fileUpload"
            label={t("opplasting.lastOpp")}
            description={t("opplasting.beskrivelse", {
              maks: hentMaksFilStørrelseMB(),
              typer: hentTillatteFiltyperTekst(t("opplasting.eller")),
            })}
            fileLimit={{ max: MAX_ANTALL_FILER, current: ettersendingFiler.length }}
            accept={hentTillatteFiltyperString()}
            onSelect={(filer) => lastOppfiler(filer)}
          />
        </form>
      </VStack>
      {ettersendingFiler.length > 0 && (
        <VStack gap="space-16" className="mt-32">
          {ettersendingFiler?.map((fil) => (
            <FileUploadItem
              key={fil.id}
              file={
                fil.file instanceof File ? fil.file : { name: fil.filnavn, size: fil.storrelse }
              }
              status={fil.lasterOpp ? "uploading" : "idle"}
              translations={{ uploading: t("opplasting.lasterOpp") }}
              error={fil.feil ? hentFilFeilmelding(fil.feil) : undefined}
              button={
                !lagrer &&
                !lasterOpp &&
                !sletterFil && {
                  action: "delete",
                  onClick: () => slettEnFil(fil),
                }
              }
            />
          ))}
        </VStack>
      )}
      {valideringStartet && antallFeil > 0 && (
        <ErrorMessage className="mt-16">
          {t(antallFeil > 1 ? "feil.filerMedFeilFlertall" : "feil.filerMedFeil")}
        </ErrorMessage>
      )}
      {valideringStartet && ettersendingFiler.length === 0 && (
        <ErrorMessage className="mt-16">{t("feil.manglerFil")}</ErrorMessage>
      )}
      {tekniskeFeilKrav.includes(ettersending.id) && (
        <ErrorMessage className="mt-16">{t("feil.teknisk")}</ErrorMessage>
      )}
      <Button
        className="mt-16"
        type="button"
        loading={lagrerKravId === ettersending.id}
        disabled={lagrer || lasterOpp || sletterFil}
        onClick={() => validerOgLagre(ettersending.id)}
      >
        {t("navigasjon.sendDokument")}
      </Button>
    </Box>
  );
}
