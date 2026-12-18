import { ArrowRightIcon } from "@navikt/aksel-icons";
import {
  Alert,
  BodyLong,
  BodyShort,
  Button,
  DatePicker,
  Heading,
  Link,
  Table,
  TextField,
  useDatepicker,
  VStack,
} from "@navikt/ds-react";
import { useForm } from "@rvf/react-router";
import { formatISO, parseISO } from "date-fns";
import { useState } from "react";
import {
  Form,
  Link as RouterLink,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";
import { z } from "zod";
import { SøknadIkon } from "~/components/SøknadIkon";
import {
  hentEgnePapirsøknader,
  opprettPapirsøknad,
  Papirsøknad,
  PapirsøknadKonflikt,
} from "~/models/saksbehandler-soknad.server";
import {
  fagsakId,
  ident,
  journalpostId,
  lagOpprettPapirsøknadSchema,
  mottattDato,
} from "~/seksjon/opprett-søknad/opprett-papirsøknad.schema";
import { formaterFødselsnummer, formaterNorskDatoMedTall } from "~/utils/formatering.utils";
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

function lenkeTilSøknad(søknadId: string) {
  return `/${søknadId}/${FØRSTE_SEKSJON_ID}`;
}

export async function loader({ request }: Route.LoaderArgs) {
  if (!erSaksbehandlermodus()) {
    ikkeFunnet();
  }

  // Lista er et hjelpemiddel. Feiler oppslaget skal det fortsatt være mulig å registrere en ny søknad.
  try {
    const response = await hentEgnePapirsøknader(request);

    if (!response.ok) {
      logger.error(`Klarte ikke å hente påbegynte papirsøknader. Status: ${response.status}`);
      return { påbegynteSøknader: null };
    }

    const søknader: Papirsøknad[] = await response.json();
    return { påbegynteSøknader: søknader };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    logger.error("Klarte ikke å hente påbegynte papirsøknader");
    return { påbegynteSøknader: null };
  }
}

// Leser søknadId fra 409-svaret. Returnerer undefined hvis body mangler, søknadId er null eller ugyldig.
async function hentEksisterendeSøknadId(response: Response) {
  try {
    const { soknadId }: Partial<PapirsøknadKonflikt> = await response.json();
    const resultat = z.uuid().safeParse(soknadId);
    return resultat.success ? resultat.data : undefined;
  } catch {
    return undefined;
  }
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
    [fagsakId]: formData.get(fagsakId)?.toString() ?? "",
  });

  if (!validering.success) {
    return { error: "Skjemaet inneholder feil. Kontroller feltene og prøv igjen." };
  }

  let response: Response;
  try {
    response = await opprettPapirsøknad(request, validering.data);
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    // Ikke logg feilen eller request body, den inneholder fødselsnummer.
    logger.error("Klarte ikke å opprette papirsøknad, fikk ikke kontakt med backend");
    return { error: "Vi klarte ikke å opprette søknaden. Prøv igjen." };
  }

  if (response.status === 403) {
    return { error: "Du har ikke tilgang til denne personen. Kontroller fødselsnummeret." };
  }

  if (response.status === 409) {
    const eksisterendeSøknadId = await hentEksisterendeSøknadId(response);

    if (eksisterendeSøknadId) {
      return { eksisterendeSøknadId };
    }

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

  return redirect(lenkeTilSøknad(søknadId));
}

export default function SaksbehandlerStartside() {
  const { påbegynteSøknader } = useLoaderData<typeof loader>();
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
      [fagsakId]: "",
    },
  });

  // Ugyldig eller framtidig dato gir tom verdi i skjemaet, så vi viser den spesifikke feilen her.
  const [datofeil, setDatofeil] = useState<string>();

  const { datepickerProps, inputProps } = useDatepicker({
    toDate: new Date(),
    onDateChange: (dato) => {
      form.setValue(mottattDato, dato ? formatISO(dato, { representation: "date" }) : "");
    },
    onValidate(val) {
      if (!val.isEmpty && val.isInvalid) {
        setDatofeil("Ugyldig dato. Bruk formatet DD.MM.ÅÅÅÅ");
      } else if (!val.isEmpty && val.isAfter) {
        setDatofeil("Mottatt dato kan ikke være frem i tid");
      } else {
        setDatofeil(undefined);
      }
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
                  error={datofeil ?? form.error(mottattDato)}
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

              <TextField
                {...form.getInputProps(fagsakId)}
                label="Fagsak-ID"
                description="Saksnummeret fra Arena eller sak-ID fra dp-sak, slik det står på journalposten"
                autoComplete="off"
                htmlSize={40}
                error={form.error(fagsakId)}
              />

              {actionData?.eksisterendeSøknadId && (
                <Alert variant="warning" aria-live="polite">
                  <VStack gap="space-8">
                    <BodyShort>Denne journalposten er allerede registrert.</BodyShort>
                    <BodyShort>
                      <Link as={RouterLink} to={lenkeTilSøknad(actionData.eksisterendeSøknadId)}>
                        Gå til den registrerte søknaden
                      </Link>
                    </BodyShort>
                  </VStack>
                </Alert>
              )}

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

          <PåbegynteSøknader søknader={påbegynteSøknader} />
        </VStack>
      </div>
    </main>
  );
}

function PåbegynteSøknader({ søknader }: { søknader: Papirsøknad[] | null }) {
  return (
    <VStack gap="space-16" className="mt-32">
      <Heading size="medium" level="2" id="pabegynte-soknader">
        Dine påbegynte registreringer
      </Heading>

      {søknader === null && (
        <Alert variant="warning">
          Vi klarte ikke å hente dine påbegynte registreringer. Du kan fortsatt registrere en ny
          papirsøknad.
        </Alert>
      )}

      {søknader?.length === 0 && <BodyShort>Du har ingen påbegynte registreringer.</BodyShort>}

      {søknader && søknader.length > 0 && (
        <Table aria-labelledby="pabegynte-soknader">
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell scope="col">Fødselsnummer</Table.HeaderCell>
              <Table.HeaderCell scope="col">Journalpost-ID</Table.HeaderCell>
              <Table.HeaderCell scope="col">Mottatt dato</Table.HeaderCell>
              <Table.HeaderCell scope="col">
                <BodyShort as="span" visuallyHidden>
                  Handling
                </BodyShort>
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {søknader.map((søknad) => (
              <Table.Row key={søknad.søknadId}>
                <Table.DataCell>{formaterFødselsnummer(søknad.ident)}</Table.DataCell>
                <Table.DataCell>{søknad.journalpostId}</Table.DataCell>
                <Table.DataCell>
                  {formaterNorskDatoMedTall(parseISO(søknad.mottattDato))}
                </Table.DataCell>
                <Table.DataCell>
                  <Link as={RouterLink} to={lenkeTilSøknad(søknad.søknadId)}>
                    Fortsett
                    <BodyShort as="span" visuallyHidden>
                      {` registrering av journalpost ${søknad.journalpostId}`}
                    </BodyShort>
                  </Link>
                </Table.DataCell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </VStack>
  );
}
