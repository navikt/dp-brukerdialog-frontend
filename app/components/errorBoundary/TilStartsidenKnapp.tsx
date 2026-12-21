import { Button } from "@navikt/ds-react";
import { Link } from "react-router";
import { getEnv } from "~/utils/env.utils";
import { erSaksbehandlermodus } from "~/utils/modus.utils";
import { EksterneLenke } from "../EksterneLenke";

// I saksbehandlermodus går lenken til startsiden for papirsøknad, ellers til Mine dagpenger.
export function TilStartsidenKnapp() {
  if (erSaksbehandlermodus()) {
    return (
      <div>
        <Button as={Link} to="/saksbehandler">
          Til startsiden
        </Button>
      </div>
    );
  }

  return <EksterneLenke asButton href={getEnv("DP_MINE_DAGPENGER_URL")} tekst="Mine dagpenger" />;
}
