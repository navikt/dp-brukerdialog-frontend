import type { ArbeidsforholdFraRegister } from "~/models/hent-arbeidsforhold.server";

export const mockArbeidsforholdFraRegister: ArbeidsforholdFraRegister[] = [
  {
    id: "arbeidsforhold-1",
    arbeidsgiverIdent: "999999999",
    arbeidsgiverNavn: "Eksempelbedrift AS",
    startdato: "2024-01-01",
    sluttdato: null,
  },
];
