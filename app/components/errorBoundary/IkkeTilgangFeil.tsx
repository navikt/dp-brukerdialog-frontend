import { BodyShort, Heading, Theme, VStack } from "@navikt/ds-react";
import { TilStartsidenKnapp } from "./TilStartsidenKnapp";

export function IkkeTilgangFeil() {
  return (
    <Theme>
      <main id="maincontent" tabIndex={-1}>
        <div className="innhold mt-32">
          <VStack gap="space-16">
            <Heading size="large" level="1">
              Du har ikke tilgang til denne personen
            </Heading>
            <BodyShort>
              Tilgangen styres av saksbehandlerrollene dine og tilgangsmaskinen. Det hjelper ikke å
              prøve igjen.
            </BodyShort>

            <TilStartsidenKnapp />
          </VStack>
        </div>
      </main>
    </Theme>
  );
}
