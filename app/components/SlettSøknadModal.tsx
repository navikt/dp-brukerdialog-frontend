import { TrashIcon } from "@navikt/aksel-icons";
import { BodyLong, Box, Button, HStack, Modal, VStack } from "@navikt/ds-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { getEnv } from "~/utils/env.utils";
import { erSaksbehandlermodus } from "~/utils/modus.utils";

interface IProps {
  søknadId?: string;
}

// Saksbehandlertekster er bare på norsk bokmål, som ellers i saksbehandlermodus.
const saksbehandlerTekster = {
  bekreftelseTittel: "Slett registreringen?",
  bekreftelseBeskrivelse:
    "Alt som er registrert for denne papirsøknaden, blir slettet. Papirsøknaden i Gosys påvirkes ikke.",
  slettKnapp: "Slett registreringen",
  avbrytKnapp: "Nei, ikke slett registreringen",
  slettetTittel: "Registreringen er slettet",
  slettetBeskrivelse: "Alt som var registrert for denne papirsøknaden, er slettet.",
  startNySøknadKnapp: "Registrer ny papirsøknad",
};

export function SlettSøknadModal({ søknadId }: IProps) {
  const sletteSøknadSpørsmålModal = useRef<HTMLDialogElement>(null);
  const slettetSøknadBekreftelseModal = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { t } = useTranslation("felles");
  const [laster, setLaster] = useState(false);
  const tekster = erSaksbehandlermodus()
    ? saksbehandlerTekster
    : {
        bekreftelseTittel: t("slettSøknadModal.bekreftelseTittel"),
        bekreftelseBeskrivelse: t("slettSøknadModal.bekreftelseBeskrivelse"),
        slettKnapp: t("slettSøknadModal.slettKnapp"),
        avbrytKnapp: t("slettSøknadModal.avbrytKnapp"),
        slettetTittel: t("slettSøknadModal.slettetTittel"),
        slettetBeskrivelse: t("slettSøknadModal.slettetBeskrivelse"),
        startNySøknadKnapp: t("slettSøknadModal.startNySøknadKnapp"),
      };

  async function slettSøknad() {
    try {
      const response = await fetch(`${getEnv("BASE_PATH")}/api/slett/${søknadId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error(t("slettSøknadModal.feil"));
      }
      sletteSøknadSpørsmålModal.current?.close();
      slettetSøknadBekreftelseModal.current?.showModal();
    } catch (error) {
      console.error(t("slettSøknadModal.feil"), error);
    }
  }

  return (
    <Box>
      <Button
        variant="tertiary"
        size="small"
        icon={<TrashIcon aria-hidden />}
        onClick={() => {
          sletteSøknadSpørsmålModal.current?.showModal();
        }}
      >
        {t("footer.slettSøknadKnapp")}
      </Button>
      <Modal ref={sletteSøknadSpørsmålModal} header={{ heading: tekster.bekreftelseTittel }}>
        <Modal.Body>
          <VStack gap="space-24">
            <BodyLong>{tekster.bekreftelseBeskrivelse}</BodyLong>
            <HStack gap="space-32">
              <Button variant="danger" type="button" onClick={() => slettSøknad()}>
                {tekster.slettKnapp}
              </Button>
              <Button
                type="button"
                variant="tertiary"
                onClick={() => sletteSøknadSpørsmålModal.current?.close()}
              >
                {tekster.avbrytKnapp}
              </Button>
            </HStack>
          </VStack>
        </Modal.Body>
      </Modal>
      <Modal ref={slettetSøknadBekreftelseModal} header={{ heading: tekster.slettetTittel }}>
        <Modal.Body>
          <VStack gap="space-24">
            <BodyLong>{tekster.slettetBeskrivelse}</BodyLong>
            <HStack gap="space-32">
              <Button
                variant="primary"
                as="a"
                loading={laster}
                onClick={() => {
                  setLaster(true);
                  if (erSaksbehandlermodus()) {
                    return navigate("/saksbehandler");
                  }
                  window.location.href = `${getEnv("DP_MINE_DAGPENGER_URL")}`;
                }}
              >
                {t("slettSøknadModal.lukkKnapp")}
              </Button>
              <Button
                type="button"
                variant="tertiary"
                onClick={() => {
                  slettetSøknadBekreftelseModal.current?.close();
                  return navigate(erSaksbehandlermodus() ? "/saksbehandler" : "/arbeidssoker");
                }}
              >
                {tekster.startNySøknadKnapp}
              </Button>
            </HStack>
          </VStack>
        </Modal.Body>
      </Modal>
    </Box>
  );
}
