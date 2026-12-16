import { Alert } from "@navikt/ds-react";
import { parseISO } from "date-fns";
import { formaterNorskDatoMedTall } from "~/utils/formatering.utils";

export type PapirsøknadBannerInfo = {
  ident: string;
  mottattDato: string;
};

// Vises øverst i søknaden i saksbehandlermodus, slik at det er tydelig hvem søknaden registreres for.
export function PapirsøknadBanner({ ident, mottattDato }: PapirsøknadBannerInfo) {
  const formattertIdent = ident.replace(/(.{6})(.{5})/, "$1 $2");
  const formattertDato = formaterNorskDatoMedTall(parseISO(mottattDato));

  return (
    <Alert variant="info" fullWidth>
      Du registrerer en papirsøknad for {formattertIdent}, mottatt {formattertDato}
    </Alert>
  );
}
