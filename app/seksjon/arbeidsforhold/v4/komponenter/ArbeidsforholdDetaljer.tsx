import {
  ExclamationmarkTriangleIcon,
  InformationSquareIcon,
  PencilIcon,
  TrashIcon,
} from "@navikt/aksel-icons";
import { BodyShort, Box, Button, Heading, HStack, Tag, VStack } from "@navikt/ds-react";
import { useTranslation } from "react-i18next";
import { formaterNorskDato } from "~/utils/formatering.utils";
import { finnOptionLabel } from "~/utils/seksjon.utils";
import { ModalOperasjon, useArbeidsforholdContext } from "../arbeidsforhold.context";
import {
  Arbeidsforhold,
  hvordanHarDetteArbeidsforholdetEndretSeg,
  lagArbeidsforholdModalKomponenter,
  navnetPåBedriften,
} from "../arbeidsforhold.komponenter";
import {
  arbeidstidenErRedusertFraHvilkenDatoErArbeidstidenRedusert,
  arbeidstidenErRedusertHvilkenDatoStartetArbeidsforholdet,
} from "../arbeidsforhold.komponenter.arbeidstidenErRedusert";
import {
  jegHarFåttAvskjedVarighetPåArbeidsforholdetFraDato,
  jegHarFåttAvskjedVarighetPåArbeidsforholdetTilDato,
} from "../arbeidsforhold.komponenter.avskjediget";
import { ikkeEndretVarighetPåArbeidsforholdetFraOgMedDato } from "../arbeidsforhold.komponenter.ikkeEndret";
import {
  jegErOppsagtVarighetPåArbeidsforholdetFraDato,
  jegErOppsagtVarighetPåArbeidsforholdetTilDato,
} from "../arbeidsforhold.komponenter.jegErOppsagt";
import {
  jegHarSagtOppSelvVarighetPåArbeidsforholdetFraDato,
  jegHarSagtOppSelvVarighetPåArbeidsforholdetTilDato,
} from "../arbeidsforhold.komponenter.jegHarSagtOpp";
import {
  konkursVarighetPåArbeidsforholdetFraDato,
  konkursVarighetPåArbeidsforholdetTilDato,
} from "../arbeidsforhold.komponenter.konkurs";
import {
  kontraktenErUtgåttVarighetPåArbeidsforholdetFraDato,
  kontraktenErUtgåttVarighetPåArbeidsforholdetTilDato,
} from "../arbeidsforhold.komponenter.kontraktenErUtgått";
import {
  permittertHvorMangeProsentErDuPermittert,
  permittertNårErDuPermittertFraOgMedDato,
  permittertNårErDuPermittertTilOgMedDato,
  permittertVarighetPåArbeidsforholdetFraOgMedDato,
} from "../arbeidsforhold.komponenter.permittert";

interface IProps {
  arbeidsforhold: Arbeidsforhold;
}

export function ArbeidsforholdDetaljer({ arbeidsforhold }: IProps) {
  const { t } = useTranslation("arbeidsforhold/v4");
  const arbeidsforholdModalKomponenter = lagArbeidsforholdModalKomponenter(t);
  const registerperiode = arbeidsforhold.registerperiodeTilUtfylling;
  const arbeidsgivernavn =
    arbeidsforhold[navnetPåBedriften] ?? t("arbeidsforhold.utenArbeidsgivernavn");
  const redigerTekst = t(registerperiode ? "arbeidsforhold.fyllUt" : "arbeidsforhold.endreSvar");
  const slettTekst = t("arbeidsforhold.fjern");
  const hentetFraRegister = !!registerperiode || arbeidsforhold.kilde === "aa-registeret";
  const endring = arbeidsforhold[hvordanHarDetteArbeidsforholdetEndretSeg];
  const {
    registrerteArbeidsforhold,
    setRegistrerteArbeidsforhold,
    setModalData,
    setDokumentasjonskrav,
    dokumentasjonskrav,
  } = useArbeidsforholdContext();

  function fjernArbeidsforhold() {
    setRegistrerteArbeidsforhold(
      registrerteArbeidsforhold.filter((forhold) => forhold.id !== arbeidsforhold.id)
    );

    setDokumentasjonskrav(
      dokumentasjonskrav.filter((krav) => !arbeidsforhold?.dokumentasjonskrav?.includes(krav.id))
    );
  }

  return (
    <Box padding="space-16" background="sunken" borderRadius="16">
      <VStack gap="space-12">
        <HStack gap="space-8" justify="space-between" align="start" wrap>
          <Heading level="4" size="small">
            {arbeidsgivernavn}
          </Heading>
          {hentetFraRegister && (
            <HStack gap="space-8" wrap>
              {registerperiode && (
                <Tag
                  size="medium"
                  variant="outline"
                  data-color="warning"
                  icon={<ExclamationmarkTriangleIcon aria-hidden />}
                >
                  {t("arbeidsforhold.delvisUtfylt")}
                </Tag>
              )}
              <Tag
                size="medium"
                variant="outline"
                data-color="info"
                icon={<InformationSquareIcon aria-hidden />}
              >
                {t("arbeidsforhold.hentetFraAaRegisteret")}
              </Tag>
            </HStack>
          )}
        </HStack>
        <BodyShort>
          <>
            {!registerperiode && endring && (
              <>
                {finnOptionLabel(
                  arbeidsforholdModalKomponenter,
                  hvordanHarDetteArbeidsforholdetEndretSeg,
                  endring
                )}
                <br />
              </>
            )}
            {registerperiode && (
              <span>
                {t(registerperiode.sluttdato ? "detaljer.varteFra" : "detaljer.startet", {
                  dato: formaterNorskDato(new Date(registerperiode.startdato)),
                })}{" "}
                {registerperiode.sluttdato &&
                  t("detaljer.til", {
                    dato: formaterNorskDato(new Date(registerperiode.sluttdato)),
                  })}
              </span>
            )}
            {arbeidsforhold[jegErOppsagtVarighetPåArbeidsforholdetFraDato] && (
              <span>
                {t("detaljer.varteFra", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[jegErOppsagtVarighetPåArbeidsforholdetFraDato])
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[jegErOppsagtVarighetPåArbeidsforholdetTilDato] && (
              <span>
                {t("detaljer.til", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[jegErOppsagtVarighetPåArbeidsforholdetTilDato])
                  ),
                })}
              </span>
            )}

            {arbeidsforhold[jegHarSagtOppSelvVarighetPåArbeidsforholdetFraDato] && (
              <span>
                {t("detaljer.varteFra", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[jegHarSagtOppSelvVarighetPåArbeidsforholdetFraDato])
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[jegHarSagtOppSelvVarighetPåArbeidsforholdetTilDato] && (
              <span>
                {t("detaljer.til", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[jegHarSagtOppSelvVarighetPåArbeidsforholdetTilDato])
                  ),
                })}
              </span>
            )}

            {arbeidsforhold[jegHarFåttAvskjedVarighetPåArbeidsforholdetFraDato] && (
              <span>
                {t("detaljer.varteFra", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[jegHarFåttAvskjedVarighetPåArbeidsforholdetFraDato])
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[jegHarFåttAvskjedVarighetPåArbeidsforholdetTilDato] && (
              <span>
                {t("detaljer.til", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[jegHarFåttAvskjedVarighetPåArbeidsforholdetTilDato])
                  ),
                })}
              </span>
            )}

            {arbeidsforhold[kontraktenErUtgåttVarighetPåArbeidsforholdetFraDato] && (
              <span>
                {t("detaljer.varteFra", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[kontraktenErUtgåttVarighetPåArbeidsforholdetFraDato])
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[kontraktenErUtgåttVarighetPåArbeidsforholdetTilDato] && (
              <span>
                {t("detaljer.til", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[kontraktenErUtgåttVarighetPåArbeidsforholdetTilDato])
                  ),
                })}
              </span>
            )}

            {arbeidsforhold[arbeidstidenErRedusertHvilkenDatoStartetArbeidsforholdet] && (
              <span>
                {t("detaljer.startet", {
                  dato: formaterNorskDato(
                    new Date(
                      arbeidsforhold[arbeidstidenErRedusertHvilkenDatoStartetArbeidsforholdet]
                    )
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[arbeidstidenErRedusertFraHvilkenDatoErArbeidstidenRedusert] && (
              <span>
                {t("detaljer.arbeidstidenBleRedusert", {
                  dato: formaterNorskDato(
                    new Date(
                      arbeidsforhold[arbeidstidenErRedusertFraHvilkenDatoErArbeidstidenRedusert]
                    )
                  ),
                })}
              </span>
            )}

            {arbeidsforhold[konkursVarighetPåArbeidsforholdetFraDato] && (
              <span>
                {t("detaljer.varteFra", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[konkursVarighetPåArbeidsforholdetFraDato])
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[konkursVarighetPåArbeidsforholdetTilDato] && (
              <span>
                {t("detaljer.til", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[konkursVarighetPåArbeidsforholdetTilDato])
                  ),
                })}
              </span>
            )}

            {arbeidsforhold[permittertVarighetPåArbeidsforholdetFraOgMedDato] && (
              <span>
                {t("detaljer.startet", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[permittertVarighetPåArbeidsforholdetFraOgMedDato])
                  ),
                })}
              </span>
            )}
            {arbeidsforhold[permittertNårErDuPermittertFraOgMedDato] && (
              <>
                <br />
                <span>
                  {t("detaljer.permittertFra", {
                    prosent: arbeidsforhold[permittertHvorMangeProsentErDuPermittert],
                    dato: formaterNorskDato(
                      new Date(arbeidsforhold[permittertNårErDuPermittertFraOgMedDato])
                    ),
                  })}{" "}
                  {arbeidsforhold[permittertNårErDuPermittertTilOgMedDato] && (
                    <span>
                      {t("detaljer.permittertTil", {
                        dato: formaterNorskDato(
                          new Date(arbeidsforhold[permittertNårErDuPermittertTilOgMedDato])
                        ),
                      })}
                    </span>
                  )}
                </span>
              </>
            )}

            {arbeidsforhold[ikkeEndretVarighetPåArbeidsforholdetFraOgMedDato] && (
              <span>
                {t("detaljer.startet", {
                  dato: formaterNorskDato(
                    new Date(arbeidsforhold[ikkeEndretVarighetPåArbeidsforholdetFraOgMedDato])
                  ),
                })}
              </span>
            )}
          </>
        </BodyShort>
        <HStack gap="space-8" wrap>
          <Button
            type="button"
            variant="secondary"
            size="small"
            aria-label={`${redigerTekst}: ${arbeidsgivernavn}`}
            icon={<PencilIcon aria-hidden />}
            onClick={() => {
              setModalData({
                operasjon: ModalOperasjon.Rediger,
                arbeidsforhold,
              });
            }}
          >
            {redigerTekst}
          </Button>
          <Button
            type="button"
            variant="tertiary"
            size="small"
            aria-label={`${slettTekst}: ${arbeidsgivernavn}`}
            onClick={fjernArbeidsforhold}
            icon={<TrashIcon aria-hidden />}
          >
            {slettTekst}
          </Button>
        </HStack>
      </VStack>
    </Box>
  );
}
