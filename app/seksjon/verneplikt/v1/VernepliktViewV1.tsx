import { Heading, VStack } from "@navikt/ds-react";
import { useForm } from "@rvf/react-router";
import { Form, useActionData, useLoaderData, useNavigation } from "react-router";
import { Komponent } from "~/components/Komponent";
import { SeksjonNavigasjon } from "~/components/SeksjonNavigasjon";
import { SeksjonTekniskFeil } from "~/components/SeksjonTekniskFeil";
import { SøknadFooter } from "~/components/SøknadFooter";
import { useNullstillSkjulteFelter } from "~/hooks/useNullstillSkjulteFelter";
import { useTranslation } from "react-i18next";
import { action, loader } from "~/routes/$soknadId.verneplikt";
import {
  Dokumentasjonskrav,
  DokumentasjonskravType,
} from "~/seksjon/dokumentasjon/dokumentasjon.types";
import { useSoknad } from "~/seksjon/soknad.context";
import {
  avtjentVerneplikt,
  handling,
  lagVernepliktKomponenter,
  pdfGrunnlag,
  VernepliktSvar,
} from "~/seksjon/verneplikt/v1/verneplikt.komponenter";
import { vernepliktSchema } from "~/seksjon/verneplikt/v1/verneplikt.schema";
import { Seksjonshandling } from "~/utils/Seksjonshandling";
import { lagSeksjonPayload } from "~/utils/seksjon.utils";
import { validerSvar } from "~/utils/validering.utils";

export default function VernepliktViewV1() {
  const actionData = useActionData<typeof action>();
  const loaderData = useLoaderData<typeof loader>();
  const { state } = useNavigation();
  const { t, i18n } = useTranslation("verneplikt/v1");
  const språk = i18n.resolvedLanguage ?? i18n.language;
  const { setKomponentIdTilFokus, økeSubmitTeller } = useSoknad();
  const vernepliktKomponenter = lagVernepliktKomponenter(t);

  const form = useForm({
    method: "PUT",
    submitSource: "state",
    schema: vernepliktSchema,
    defaultValues: { ...loaderData.seksjon.seksjonsvar, versjon: loaderData.seksjon.versjon },
  });

  const { formId, action: formAction } = form.formOptions;
  const formValues = form.value();

  useNullstillSkjulteFelter<VernepliktSvar>(form, vernepliktKomponenter);

  function genererPdfGrunnlag() {
    const pdfPayload = {
      navn: t("side.overskrift"),
      spørsmål: [...lagSeksjonPayload(vernepliktKomponenter, form.transient.value())],
    };

    return JSON.stringify(pdfPayload);
  }

  function hentDokumentasjonskrav() {
    const dokumentasjonskrav: Dokumentasjonskrav = {
      id: crypto.randomUUID(),
      seksjonId: "verneplikt",
      spørsmålId: avtjentVerneplikt,
      tittel: t("dokumentasjonskrav.tjenestebevis"),
      skjemakode: "T3",
      type: DokumentasjonskravType.Tjenestebevis,
    };

    return form.transient.value("avtjentVerneplikt") === "ja"
      ? JSON.stringify([dokumentasjonskrav])
      : "null";
  }

  function mellomlagreSvar(ønsketHandling: Seksjonshandling) {
    form.setValue(pdfGrunnlag, genererPdfGrunnlag());
    form.setValue(handling, ønsketHandling);
    form.setValue("dokumentasjonskrav", hentDokumentasjonskrav());
    form.setValue("språk", språk);
    form.submit();
  }

  async function lagreSvar() {
    const klarTilLagring = await validerSvar(form, økeSubmitTeller, setKomponentIdTilFokus);

    if (klarTilLagring) {
      form.setValue(handling, Seksjonshandling.neste);
      form.setValue(pdfGrunnlag, genererPdfGrunnlag());
      form.setValue("dokumentasjonskrav", hentDokumentasjonskrav());
      form.setValue("språk", språk);
      form.submit();
    }
  }

  return (
    <div className="innhold">
      <title>{t("side.tittel")}</title>
      <VStack gap="space-24">
        <Heading size="medium" level="2">
          {t("side.overskrift")}
        </Heading>
        <Form id={formId} action={formAction}>
          <input type="hidden" name="versjon" value={loaderData.seksjon.versjon} />
          <VStack gap="space-24">
            {vernepliktKomponenter.map((komponent) => {
              if (komponent.visHvis && !komponent.visHvis(formValues)) {
                return null;
              }

              return (
                <Komponent
                  key={komponent.id}
                  props={komponent}
                  formValues={formValues}
                  formScope={form.scope(komponent.id as keyof VernepliktSvar)}
                />
              );
            })}
          </VStack>
        </Form>

        {actionData && (
          <SeksjonTekniskFeil tittel={t("tekniskFeil.tittel")} beskrivelse={actionData.error} />
        )}
      </VStack>

      <SeksjonNavigasjon
        onForrigeSteg={() => mellomlagreSvar(Seksjonshandling.tilbakenavigering)}
        onNesteSteg={lagreSvar}
        lagrer={state === "submitting" || state === "loading"}
      />

      <SøknadFooter onFortsettSenere={() => mellomlagreSvar(Seksjonshandling.fortsettSenere)} />
    </div>
  );
}
