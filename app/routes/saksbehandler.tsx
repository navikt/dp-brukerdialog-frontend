import { ArrowRightIcon } from "@navikt/aksel-icons";
import {
  Alert,
  BodyLong,
  Button,
  DatePicker,
  Heading,
  TextField,
  useDatepicker,
  VStack,
} from "@navikt/ds-react";
import { useForm } from "@rvf/react-router";
import { formatISO } from "date-fns";
import { Form, redirect, useActionData, useNavigation } from "react-router";
import { SøknadIkon } from "~/components/SøknadIkon";
import { opprettPapirsøknad } from "~/models/saksbehandler-soknad.server";
import {
  ident,
  journalpostId,
  lagOpprettPapirsøknadSchema,
  mottattDato,
} from "~/seksjon/opprett-søknad/opprett-papirsøknad.schema";
import { logger } from "~/utils/logger.utils";
import { erSaksbehandlermodus } from "~/utils/modus.utils";
import { validerSøknadId } from "~/utils/seksjon.utils";
import { Route } from "./+types/saksbehandler";

// Startside for saksbehandler som registrerer en papirsøknad på vegne av en person.
// Finnes bare i saksbehandlermodus (APP_MODUS=saksbehandler), ellers 404.

const FØRSTE_SEKSJON_ID = "personalia";

function ikkeFunnet(): never {
  throw new Response("Siden du leter etter finnes ikke.", {
    status: 404,
    statusText: "Beklager, vi fant ikke siden",
  });
}

export function loader() {
  if (!erSaksbehandlermodus()) {
    ikkeFunnet();
  }

  return null;
}

export async function action({ request }: Route.ActionArgs) {
  if (!erSaksbehandlermodus()) {
    ikkeFunnet();
  }

  const formData = await request.formData();
  const validering = lagOpprettPapirsøknadSchema().safeParse({
    [ident]: formData.get(ident)?.toString() ?? "",
    [mottattDato]: formData.get(mottattDato)?.toString() ?? "",
    [journalpostId]: formData.get(journalpostId)?.toString() ?? "",
  });

  if (!validering.success) {
    return { error: "Skjemaet inneholder feil. Kontroller feltene og prøv igjen." };
  }

  const response = await opprettPapirsøknad(request, validering.data);

  if (response.status === 409) {
    return {
      error:
        "Det er allerede registrert en søknad for denne journalposten. Kontroller journalpost-ID.",
    };
  }

  if (!response.ok) {
    // Ikke logg request body, den inneholder fødselsnummer.
    logger.error(`Klarte ikke å opprette papirsøknad. Status: ${response.status}`);
    return { error: "Vi klarte ikke å opprette søknaden. Prøv igjen." };
  }

  const søknadId = (await response.text()).trim().replace(/^"|"$/g, "");
  validerSøknadId(søknadId);

  return redirect(`/${søknadId}/${FØRSTE_SEKSJON_ID}`);
}

export default function SaksbehandlerStartside() {
  const actionData = useActionData<typeof action>();
  const { state } = useNavigation();

  const form = useForm({
    method: "POST",
    submitSource: "state",
    schema: lagOpprettPapirsøknadSchema(),
    defaultValues: {
      [ident]: "",
      [mottattDato]: "",
      [journalpostId]: "",
    },
  });

  const { datepickerProps, inputProps } = useDatepicker({
    toDate: new Date(),
    onDateChange: (dato) => {
      form.setValue(mottattDato, dato ? formatISO(dato, { representation: "date" }) : "");
    },
  });

  return (
    <main id="maincontent" tabIndex={-1}>
      <title>Registrer papirsøknad om dagpenger</title>

      <div className="søknad-header">
        <SøknadIkon />
        <Heading size="large" level="1">
          Registrer papirsøknad om dagpenger
        </Heading>
      </div>

      <div className="innhold">
        <VStack gap="space-24" className="mt-32">
          <BodyLong>
            Fyll inn opplysninger om papirsøknaden. Søknaden må allerede være journalført. Du fyller
            deretter ut søknaden på vegne av personen, basert på svarene i papirsøknaden.
          </BodyLong>

          <Form {...form.getFormProps()}>
            <VStack gap="space-24">
              <TextField
                {...form.getInputProps(ident)}
                label="Fødselsnummer"
                description="11 siffer"
                inputMode="numeric"
                autoComplete="off"
                htmlSize={20}
                error={form.error(ident)}
              />

              <DatePicker {...datepickerProps} dropdownCaption={true}>
                <DatePicker.Input
                  {...inputProps}
                  label="Mottatt dato"
                  description="Datoen Nav mottok papirsøknaden"
                  placeholder="DD.MM.ÅÅÅÅ"
                  autoComplete="off"
                  error={form.error(mottattDato)}
                />
              </DatePicker>

              <TextField
                {...form.getInputProps(journalpostId)}
                label="Journalpost-ID"
                inputMode="numeric"
                autoComplete="off"
                htmlSize={20}
                error={form.error(journalpostId)}
              />

              {actionData?.error && (
                <Alert variant="error" aria-live="polite">
                  {actionData.error}
                </Alert>
              )}

              <div>
                <Button
                  type="submit"
                  iconPosition="right"
                  icon={<ArrowRightIcon aria-hidden />}
                  loading={state === "submitting" || state === "loading"}
                >
                  Start registrering
                </Button>
              </div>
            </VStack>
          </Form>
        </VStack>
      </div>
    </main>
  );
}
