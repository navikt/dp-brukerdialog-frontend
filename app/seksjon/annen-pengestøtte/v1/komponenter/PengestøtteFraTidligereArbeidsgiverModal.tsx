import { FloppydiskIcon } from "@navikt/aksel-icons";
import { Button, Heading, HStack, Modal, VStack } from "@navikt/ds-react";
import { useForm } from "@rvf/react-router";
import { Form } from "react-router";
import { Komponent } from "~/components/Komponent";
import { useNullstillSkjulteFelter } from "~/hooks/useNullstillSkjulteFelter";
import { lagPengestøtteFraAndreEøsLandModalKomponenter } from "~/seksjon/annen-pengestøtte/v1/annen-pengestøtte-eøs.komponenter";
import {
  ModalOperasjon,
  useAnnenPengestøtteContext,
} from "~/seksjon/annen-pengestøtte/v1/annen-pengestøtte.context";
import { pengestøtteFraTidligereArbeidsgiverSchema } from "~/seksjon/annen-pengestøtte/v1/annen-pengestøtte.schema";
import {
  Dokumentasjonskrav,
  DokumentasjonskravType,
} from "~/seksjon/dokumentasjon/dokumentasjon.types";
import {
  hvemMottarDuUtbetalingerEllerGoderFra,
  lagPengestøtteFraTidligereArbeidsgiverModalKomponenter,
  PengestøtteFraTidligereArbeidsgiverModalSvar,
} from "~/seksjon/annen-pengestøtte/v1/annen-pengestøtte-fra-tidligere-arbeidsgiver.komponenter";
import { useEffect, useRef, useState } from "react";
import { EndringerErIkkeLagretModal } from "~/components/EndringerErIkkeLagretModal";
import { useTranslation } from "react-i18next";

interface IProps {
  ref: React.RefObject<HTMLDialogElement | null>;
  spørsmålId: string;
  seksjonId: string;
}

export type PengestøtteFraTidligereArbeidsgiver = PengestøtteFraTidligereArbeidsgiverModalSvar & {
  id: string;
  dokumentasjonskrav?: string[];
};

export function PengestøtteFraTidligereArbeidsgiverModal({ ref, spørsmålId, seksjonId }: IProps) {
  const endringerErIkkeLagretModalRef = useRef<HTMLDialogElement>(null);
  const [stengModalSelvOmDetErUlagredeEndringer, setStengModalSelvOmDetErUlagredeEndringer] =
    useState(false);
  const {
    pengestøtteFraTidligereArbeidsgiver,
    setPengestøtteFraTidligereArbeidsgiver,
    pengestøtteFraTidligereArbeidsgiverModalData,
    setPengestøtteFraTidligereArbeidsgiverModalData,
    dokumentasjonskrav,
    setDokumentasjonskrav,
  } = useAnnenPengestøtteContext();

  const { t } = useTranslation("annen-pengestøtte/v1");
  const pengestøtteFraTidligereArbeidsgiverModalKomponenter =
    lagPengestøtteFraTidligereArbeidsgiverModalKomponenter(t);
  const pengestøtteFraAndreEøsLandModalKomponenter =
    lagPengestøtteFraAndreEøsLandModalKomponenter(t);

  const form = useForm({
    submitSource: "state",
    schema: pengestøtteFraTidligereArbeidsgiverSchema,
    validationBehaviorConfig: {
      initial: "onSubmit",
      whenTouched: "onSubmit",
      whenSubmitted: "onBlur",
    },
    defaultValues:
      pengestøtteFraTidligereArbeidsgiverModalData?.pengestøtteFraTidligereArbeidsgiver ?? {},
    handleSubmit: (skjemaData) => {
      if (pengestøtteFraTidligereArbeidsgiverModalData?.operasjon === undefined) {
        console.error("Ugyldig operasjonstype for PengestøtteFraTidligereArbeidsgiverModal");
        return;
      }

      const dokumentasjonskravTittel = t("tidligereArbeidsgiver.dokumentasjonskravTittel", {
        navn: skjemaData[hvemMottarDuUtbetalingerEllerGoderFra],
      });

      if (pengestøtteFraTidligereArbeidsgiverModalData?.operasjon === ModalOperasjon.LeggTil) {
        leggTilPengestøtteFraTidligereArbeidsgiver(skjemaData, dokumentasjonskravTittel);
      }

      if (pengestøtteFraTidligereArbeidsgiverModalData?.operasjon === ModalOperasjon.Rediger) {
        redigerPengestøtteFraTidligereArbeidsgiver(skjemaData, dokumentasjonskravTittel);
      }
    },
    onSubmitSuccess() {
      setPengestøtteFraTidligereArbeidsgiverModalData(undefined);
      ref.current?.close();
    },
    resetAfterSubmit: true,
  });

  const { formId, action: formAction } = form.formOptions;
  const formValues = form.value();

  function leggTilPengestøtteFraTidligereArbeidsgiver(
    pengestøtteProps: PengestøtteFraTidligereArbeidsgiverModalSvar,
    dokumentasjonskravTittel: string
  ) {
    const dokumentasjonskravId = crypto.randomUUID();

    const nyttDokumentkrav: Dokumentasjonskrav = {
      id: dokumentasjonskravId,
      seksjonId: seksjonId,
      spørsmålId: spørsmålId,
      skjemakode: "K1",
      tittel: dokumentasjonskravTittel,
      type: DokumentasjonskravType.AndreUtbetalingerEllerGoderFraTidligereArbeidsgiver,
      tittelParametre: { navn: pengestøtteProps[hvemMottarDuUtbetalingerEllerGoderFra] },
    };

    const nyPengestøtteFraAndreEøsLand: PengestøtteFraTidligereArbeidsgiver = {
      ...pengestøtteProps,
      id: crypto.randomUUID(),
      dokumentasjonskrav: [dokumentasjonskravId],
    };

    setDokumentasjonskrav([...dokumentasjonskrav, nyttDokumentkrav]);
    setPengestøtteFraTidligereArbeidsgiver([
      ...pengestøtteFraTidligereArbeidsgiver,
      nyPengestøtteFraAndreEøsLand,
    ]);
  }

  function redigerPengestøtteFraTidligereArbeidsgiver(
    pengestøtteProps: PengestøtteFraTidligereArbeidsgiverModalSvar,
    dokumentasjonskravTittel: string
  ) {
    const oppdatertPengestøtteFraAndreEøsLand: PengestøtteFraTidligereArbeidsgiver[] =
      pengestøtteFraTidligereArbeidsgiver?.map((pengestøtte) =>
        pengestøtte.id ===
        pengestøtteFraTidligereArbeidsgiverModalData?.pengestøtteFraTidligereArbeidsgiver?.id
          ? {
              ...pengestøtteProps,
              id: pengestøtte.id,
              dokumentasjonskrav: pengestøtte.dokumentasjonskrav,
            }
          : pengestøtte
      );

    const oppdatertDokumentasjonskrav = dokumentasjonskrav.map((krav) =>
      pengestøtteFraTidligereArbeidsgiverModalData?.pengestøtteFraTidligereArbeidsgiver?.dokumentasjonskrav?.includes(
        krav.id
      )
        ? {
            ...krav,
            tittel: dokumentasjonskravTittel,
            tittelParametre: { navn: pengestøtteProps[hvemMottarDuUtbetalingerEllerGoderFra] },
          }
        : krav
    );

    setDokumentasjonskrav(oppdatertDokumentasjonskrav);
    setPengestøtteFraTidligereArbeidsgiver(oppdatertPengestøtteFraAndreEøsLand);
  }

  useNullstillSkjulteFelter<PengestøtteFraTidligereArbeidsgiverModalSvar>(
    form,
    pengestøtteFraAndreEøsLandModalKomponenter
  );

  const modalOperasjon =
    pengestøtteFraTidligereArbeidsgiverModalData?.operasjon === ModalOperasjon.LeggTil
      ? t("modal.leggTil")
      : t("modal.rediger");

  useEffect(() => {
    if (stengModalSelvOmDetErUlagredeEndringer) {
      setPengestøtteFraTidligereArbeidsgiverModalData(undefined);
    }
  }, [stengModalSelvOmDetErUlagredeEndringer]);

  return (
    <>
      <Modal
        ref={ref}
        width={700}
        aria-labelledby="modal-heading"
        onBeforeClose={() => {
          if (form.transient.formState.isDirty) {
            endringerErIkkeLagretModalRef.current?.showModal();
            return false;
          } else {
            return true;
          }
        }}
        onClose={() => setPengestøtteFraTidligereArbeidsgiverModalData(undefined)}
      >
        <Modal.Header>
          <Heading level="1" size="medium" id="modal-heading">
            <HStack gap="space-8">
              {modalOperasjon} {t("tidligereArbeidsgiver.modal.heading")}
            </HStack>
          </Heading>
        </Modal.Header>
        <Modal.Body>
          <Form id={formId} action={formAction}>
            <VStack gap="space-24">
              {pengestøtteFraTidligereArbeidsgiverModalKomponenter.map((komponent) => {
                if (komponent.visHvis && !komponent.visHvis(formValues)) {
                  return null;
                }

                return (
                  <Komponent
                    key={komponent.id}
                    props={komponent}
                    formValues={formValues}
                    formScope={form.scope(
                      komponent.id as keyof PengestøtteFraTidligereArbeidsgiverModalSvar
                    )}
                  />
                );
              })}

              <HStack className="mt-16" justify="end">
                <Button
                  type="button"
                  onClick={() => form.submit()}
                  icon={<FloppydiskIcon aria-hidden />}
                >
                  {t("modal.lagreOgLukk")}
                </Button>
              </HStack>
            </VStack>
          </Form>
        </Modal.Body>
      </Modal>
      <EndringerErIkkeLagretModal
        ref={endringerErIkkeLagretModalRef}
        setStengModalSelvOmDetErUlagredeEndringer={setStengModalSelvOmDetErUlagredeEndringer}
      />
    </>
  );
}
