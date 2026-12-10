import { DatePicker, useDatepicker } from "@navikt/ds-react";
import { FormScope, useField } from "@rvf/react-router";
import { formatISO } from "date-fns";
import { Ref, useState } from "react";
import { useTranslation } from "react-i18next";
import { formaterNorskDatoMedTall } from "~/utils/formatering.utils";
import { DatoSpørsmål } from "../Komponent.types";

interface IProps {
  props: DatoSpørsmål;
  formScope: FormScope<string | Array<string> | undefined>;
  ref: Ref<HTMLInputElement>;
}

export function Dato({ props, formScope, ref }: IProps) {
  const field = useField(formScope);
  const { t } = useTranslation("felles");
  const fieldError = field.error();
  const [error, setError] = useState<{ nøkkel: string; dato?: string }>();

  const { datepickerProps, inputProps } = useDatepicker({
    defaultSelected: field.value() ? new Date(field.value() as string) : undefined,
    fromDate: props.fraOgMed ?? undefined,
    toDate: props.tilOgMed ?? undefined,
    onDateChange: (date) => {
      field.setValue(date ? formatISO(date, { representation: "date" }) : undefined);
    },
    onValidate(val) {
      if (!val.isEmpty && val.isInvalid) {
        setError({ nøkkel: "datoVelger.ugyldig" });
      } else if (!val.isEmpty && val.isAfter) {
        setError({
          nøkkel: "datoVelger.etterSiste",
          dato: formaterNorskDatoMedTall(props.tilOgMed!),
        });
      } else if (!val.isEmpty && val.isBefore) {
        setError({
          nøkkel: "datoVelger.førFørste",
          dato: formaterNorskDatoMedTall(props.fraOgMed!),
        });
      } else {
        field.clearError();
        setError(undefined);
      }
    },
  });

  return (
    <DatePicker {...datepickerProps} dropdownCaption={true} key={props.id}>
      <DatePicker.Input
        {...inputProps}
        ref={ref}
        placeholder={t("datoVelger.placeholder")}
        error={
          error ? t(error.nøkkel, { dato: error.dato }) : fieldError ? t(fieldError) : undefined
        }
        label={
          props.optional ? t("datoVelger.valgfriLabel", { label: props.label }) : `${props.label}`
        }
        description={props.description}
        autoComplete="off"
      />
    </DatePicker>
  );
}
