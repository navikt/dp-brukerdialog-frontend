import { Alert } from "@navikt/ds-react";
import { parseISO } from "date-fns";
import { formaterFødselsnummer, formaterNorskDatoMedTall } from "~/utils/formatering.utils";

export type PapirsøknadBannerInfo = {
  ident: string;
  mottattDato: string;
  fagsakId: string;
};

// Vises øverst i søknaden i saksbehandlermodus, slik at det er tydelig hvem søknaden registreres for.
export function PapirsøknadBanner({ ident, mottattDato, fagsakId }: PapirsøknadBannerInfo) {
  const formattertIdent = formaterFødselsnummer(ident);
  const formattertDato = formaterNorskDatoMedTall(parseISO(mottattDato));

  return (
    <Alert variant="info" fullWidth>
      Du registrerer en papirsøknad for {formattertIdent}, mottatt {formattertDato}. Fagsak-ID:{" "}
      {fagsakId}
    </Alert>
  );
}
