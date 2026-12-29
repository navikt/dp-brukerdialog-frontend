import { format } from "date-fns";
import { enGB, nb, nn } from "date-fns/locale";
import { SpørsmålBase } from "~/components/Komponent.types";

export function formaterNorskDato(dato: Date, språk = "nb") {
  let locale;

  switch (språk) {
    case "en":
      locale = enGB;
      break;
    case "nn":
      locale = nn;
      break;
    default:
      locale = nb;
      break;
  }

  const formattertDato = format(dato, språk === "en" ? "d MMMM yyyy" : "d. MMMM yyyy", {
    locale,
  });

  return formattertDato.charAt(0).toUpperCase() + formattertDato.slice(1);
}

export function formaterNorskDatoMedKlokkeslett(dato: Date) {
  return format(dato, "dd.MM.yyyy 'kl.' HH:mm", { locale: nb });
}

export function formaterNorskDatoMedTall(dato: Date) {
  return format(dato, "dd.MM.yyyy", { locale: nb });
}

// 12345678901 -> 123456 78901
export function formaterFødselsnummer(fødselsnummer: string) {
  return fødselsnummer.replace(/^(\d{6})(\d{5})$/, "$1 $2");
}

export const formaterDatoSvar = (spørsmål: SpørsmålBase, svar: string) => {
  if (
    (spørsmål.type == "dato" || spørsmål.type == "periodeFra" || spørsmål.type == "periodeTil") &&
    svar
  ) {
    return formaterNorskDato(new Date(svar));
  } else {
    return svar;
  }
};
