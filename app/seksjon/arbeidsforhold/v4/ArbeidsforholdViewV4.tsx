import { BriefcaseIcon, InformationSquareIcon } from "@navikt/aksel-icons";
import {
  BodyLong,
  Button,
  Heading,
  HStack,
  InfoCard,
  InlineMessage,
  VStack,
} from "@navikt/ds-react";
import { useForm } from "@rvf/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Form, useActionData, useNavigation } from "react-router";
import { Komponent } from "~/components/Komponent";
import { SeksjonNavigasjon } from "~/components/SeksjonNavigasjon";
import { SeksjonTekniskFeil } from "~/components/SeksjonTekniskFeil";
import { SøknadFooter } from "~/components/SøknadFooter";
import { useNullstillSkjulteFelter } from "~/hooks/useNullstillSkjulteFelter";
import type { action, ArbeidsforholdSeksjonV4 } from "~/routes/$soknadId.arbeidsforhold";
import { useSoknad } from "~/seksjon/soknad.context";
import { Seksjonshandling } from "~/utils/Seksjonshandling";
import { lagSeksjonPayload } from "~/utils/seksjon.utils";
import { validerSvar } from "~/utils/validering.utils";
import { ModalOperasjon, useArbeidsforholdContext } from "./arbeidsforhold.context";
import {
  Arbeidsforhold,
  ArbeidsforholdResponse,
  ArbeidsforholdSvar,
  finnOmråderUtenArbeidsforhold,
  handling,
  harIkkeJobbetDeSiste36Månedene,
  hvordanHarDuJobbet,
  hvorHarDuJobbet,
  lagArbeidsforholdKomponenter,
  lagArbeidsforholdModalKomponenter,
  lagArbeidsforholdModalSkiftTurnusRotasjonKomponenter,
  pdfGrunnlag,
  seksjonsvar,
} from "./arbeidsforhold.komponenter";
import { lagArbeidsforholdModalArbeidstidenErRedusertKomponenter } from "./arbeidsforhold.komponenter.arbeidstidenErRedusert";
import { lagArbeidsforholdModalJegHarFåttAvskjedKomponenter } from "./arbeidsforhold.komponenter.avskjediget";
import { lagArbeidsforholdModalArbeidsforholdetErIkkeEndretKomponenter } from "./arbeidsforhold.komponenter.ikkeEndret";
import { lagArbeidsforholdModalArbeidsgiverenMinHarSagtMegOppKomponenter } from "./arbeidsforhold.komponenter.jegErOppsagt";
import { lagArbeidsforholdModalJegHarSagtOppSelvKomponenter } from "./arbeidsforhold.komponenter.jegHarSagtOpp";
import { lagArbeidsforholdModalArbeidsgiverErKonkursKomponenter } from "./arbeidsforhold.komponenter.konkurs";
import { lagArbeidsforholdModalKontraktenErUtgåttKomponenter } from "./arbeidsforhold.komponenter.kontraktenErUtgått";
import { lagArbeidsforholdModalJegErPermittertKomponenter } from "./arbeidsforhold.komponenter.permittert";
import { arbeidsforholdSchema } from "./arbeidsforhold.schema";
import { ArbeidsforholdDetaljer } from "./komponenter/ArbeidsforholdDetaljer";
import { ArbeidsforholdModal } from "./komponenter/ArbeidsforholdModal";

export function ArbeidsforholdViewV4({ seksjon }: { seksjon: ArbeidsforholdSeksjonV4 }) {
  const ref = useRef<HTMLDialogElement>(null);
  const feilmeldingRef = useRef<HTMLDivElement>(null);
  const { state } = useNavigation();
  const actionData = useActionData<typeof action>();
  const [antallAvvisteForsøk, setAntallAvvisteForsøk] = useState(0);
  const { registrerteArbeidsforhold, modalData, setModalData, dokumentasjonskrav } =
    useArbeidsforholdContext();
  const { setKomponentIdTilFokus, økeSubmitTeller } = useSoknad();
  const { t } = useTranslation("arbeidsforhold/v4");

  const arbeidsforholdKomponenter = lagArbeidsforholdKomponenter(t);

  const form = useForm({
    method: "PUT",
    submitSource: "state",
    schema: arbeidsforholdSchema,
    defaultValues: { ...seksjon.seksjonsvar, versjon: seksjon.versjon },
  });

  const { formId, action: formAction } = form.formOptions;
  const formValues = form.value();
  const harIkkeJobbet = formValues[hvordanHarDuJobbet] === harIkkeJobbetDeSiste36Månedene;
  const harJobbet =
    formValues[hvordanHarDuJobbet] &&
    !harIkkeJobbet &&
    (formValues[hvorHarDuJobbet]?.length ?? 0) > 0;
  const arbeidsforholdTilUtfylling = registrerteArbeidsforhold.filter(
    (forhold) => forhold.registerperiodeTilUtfylling !== undefined
  );
  const utfylteArbeidsforhold = harIkkeJobbet
    ? []
    : registrerteArbeidsforhold.filter(
        (forhold) => forhold.registerperiodeTilUtfylling === undefined
      );
  const områderUtenArbeidsforhold = finnOmråderUtenArbeidsforhold(
    formValues[hvorHarDuJobbet],
    registrerteArbeidsforhold
  );
  const kanIkkeGåVidere =
    arbeidsforholdTilUtfylling.length > 0 || områderUtenArbeidsforhold.length > 0;

  useNullstillSkjulteFelter<ArbeidsforholdSvar>(form, arbeidsforholdKomponenter);

  useEffect(() => {
    if (antallAvvisteForsøk > 0) {
      feilmeldingRef.current?.focus();
    }
  }, [antallAvvisteForsøk]);

  useEffect(() => {
    if (modalData) {
      ref.current?.showModal();
    }
  }, [modalData]);

  function lagArbeidsforholdResponse(ønsketHandling: Seksjonshandling): ArbeidsforholdResponse {
    return {
      [hvordanHarDuJobbet]: form.transient.value(hvordanHarDuJobbet),
      [hvorHarDuJobbet]: harIkkeJobbet ? undefined : form.transient.value(hvorHarDuJobbet),
      registrerteArbeidsforhold: utfylteArbeidsforhold,
      arbeidsforholdTilUtfylling:
        !harIkkeJobbet &&
        ønsketHandling !== Seksjonshandling.neste &&
        arbeidsforholdTilUtfylling.length > 0
          ? arbeidsforholdTilUtfylling
          : undefined,
    };
  }

  function genererPdfGrunnlag() {
    const pdfgrunnlag = {
      navn: t("side.overskrift"),
      spørsmål: [
        ...lagSeksjonPayload(arbeidsforholdKomponenter, form.transient.value()),
        ...utfylteArbeidsforhold.map((etArbeidsforhold) =>
          lagSeksjonPayload(
            lagArbeidsforholdModalKomponenter(t)
              .concat(lagArbeidsforholdModalArbeidsgiverenMinHarSagtMegOppKomponenter(t))
              .concat(lagArbeidsforholdModalJegHarSagtOppSelvKomponenter(t))
              .concat(lagArbeidsforholdModalJegHarFåttAvskjedKomponenter(t))
              .concat(lagArbeidsforholdModalKontraktenErUtgåttKomponenter(t))
              .concat(lagArbeidsforholdModalArbeidstidenErRedusertKomponenter(t))
              .concat(lagArbeidsforholdModalArbeidsgiverErKonkursKomponenter(t))
              .concat(lagArbeidsforholdModalJegErPermittertKomponenter(t))
              .concat(lagArbeidsforholdModalArbeidsforholdetErIkkeEndretKomponenter(t))
              .concat(lagArbeidsforholdModalSkiftTurnusRotasjonKomponenter(t)),
            etArbeidsforhold
          )
        ),
      ],
    };

    return JSON.stringify(pdfgrunnlag);
  }

  function hentDokumentasjonskrav() {
    return !harIkkeJobbet && dokumentasjonskrav.length > 0
      ? JSON.stringify(dokumentasjonskrav)
      : "null";
  }

  function mellomlagreSvar(ønsketHandling: Seksjonshandling) {
    const arbeidsforholdResponse = lagArbeidsforholdResponse(ønsketHandling);

    form.setValue(handling, ønsketHandling);
    form.setValue(pdfGrunnlag, genererPdfGrunnlag());
    form.setValue("dokumentasjonskrav", hentDokumentasjonskrav());
    form.setValue(seksjonsvar, JSON.stringify(arbeidsforholdResponse));
    form.submit();
  }

  async function lagreSvar() {
    const klarTilLagring = await validerSvar(form, økeSubmitTeller, setKomponentIdTilFokus);

    if (klarTilLagring && harJobbet && kanIkkeGåVidere) {
      setAntallAvvisteForsøk((antall) => antall + 1);
      return;
    }

    if (klarTilLagring) {
      mellomlagreSvar(Seksjonshandling.neste);
    }
  }

  return (
    <div className="innhold">
      <title>{t("side.tittel")}</title>
      <VStack gap="space-24">
        <Form id={formId} action={formAction}>
          <VStack gap="space-24">
            <Heading size="medium" level="2">
              {t("side.overskrift")}
            </Heading>
            <input type="hidden" name="versjon" value={seksjon.versjon} />
            {arbeidsforholdKomponenter.map((komponent) => {
              if (komponent.visHvis && !komponent.visHvis(formValues)) {
                return null;
              }

              return (
                <Komponent
                  key={komponent.id}
                  props={komponent}
                  formValues={formValues}
                  formScope={form.scope(komponent.id as keyof ArbeidsforholdSvar)}
                />
              );
            })}

            {harJobbet && (
              <VStack className="mt-16" gap="space-24">
                <VStack gap="space-8">
                  <Heading size="small" level="3">
                    {t("arbeidsforhold.overskrift")}
                  </Heading>
                  <BodyLong>{t("arbeidsforhold.beskrivelse")}</BodyLong>
                </VStack>
                {registrerteArbeidsforhold?.map((arbeidsforhold: Arbeidsforhold) => (
                  <ArbeidsforholdDetaljer key={arbeidsforhold.id} arbeidsforhold={arbeidsforhold} />
                ))}
                {områderUtenArbeidsforhold.map((område) => (
                  <InfoCard key={område} data-color="info">
                    <InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
                      {t(`arbeidsforhold.påminnelse.${område}`)}
                    </InfoCard.Message>
                  </InfoCard>
                ))}
                <HStack>
                  <Button
                    variant="secondary"
                    type="button"
                    icon={<BriefcaseIcon aria-hidden />}
                    onClick={() => {
                      setModalData({
                        operasjon: ModalOperasjon.LeggTil,
                      });
                    }}
                  >
                    {t("arbeidsforhold.leggTilArbeidsforholdKnapp")}
                  </Button>
                </HStack>
                {antallAvvisteForsøk > 0 && kanIkkeGåVidere && (
                  <InlineMessage status="error" ref={feilmeldingRef} tabIndex={-1}>
                    {arbeidsforholdTilUtfylling.length > 0
                      ? t("varsel.arbeidsforholdTilUtfylling")
                      : t("varsel.manglerArbeidsforhold")}
                  </InlineMessage>
                )}
              </VStack>
            )}

            {actionData && (
              <SeksjonTekniskFeil tittel={t("tekniskFeil.tittel")} beskrivelse={actionData.error} />
            )}
          </VStack>
        </Form>
        <SeksjonNavigasjon
          onForrigeSteg={() => mellomlagreSvar(Seksjonshandling.tilbakenavigering)}
          onNesteSteg={lagreSvar}
          lagrer={state === "submitting" || state === "loading"}
        />
      </VStack>

      {modalData && <ArbeidsforholdModal ref={ref} />}

      <SøknadFooter onFortsettSenere={() => mellomlagreSvar(Seksjonshandling.fortsettSenere)} />
    </div>
  );
}
