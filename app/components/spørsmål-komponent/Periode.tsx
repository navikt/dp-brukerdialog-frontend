import { BodyShort, DatePicker, useDatepicker, VStack } from "@navikt/ds-react";
import { FormScope, useField } from "@rvf/react-router";
import classNames from "classnames";
import { addYears, endOfDay, formatISO, startOfDay } from "date-fns";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PeriodeSpørsmål } from "../Komponent.types";

import { formaterNorskDatoMedTall } from "~/utils/formatering.utils";
import styles from "./Periode.module.css";

interface IProps {
  props: PeriodeSpørsmål;
  formScope: FormScope<string | Array<string> | undefined>;
  formValues?: Record<string, any>;
  ref: React.Ref<HTMLDivElement>;
}

export function Periode({ props, formScope, formValues, ref }: IProps) {
  const field = useField(formScope);
  const { t } = useTranslation("felles");
  const fieldError = field.error();
  const [error, setError] = useState<{ nøkkel: string; dato?: string }>();
  const { referanseId, type } = props;

  const referanseVerdi = referanseId && formValues ? formValues[referanseId] : undefined;
  const referanseDato = referanseVerdi ? new Date(referanseVerdi) : undefined;

  const fraOgMed = type === "periodeTil" && referanseDato ? referanseDato : props.fraOgMed;
  const tilOgMed = type === "periodeFra" && referanseDato ? referanseDato : props.tilOgMed;

  const { datepickerProps, inputProps } = useDatepicker({
    defaultSelected: field.value() ? new Date(field.value() as string) : undefined,
    fromDate: fraOgMed ? new Date(fraOgMed.toString()) : undefined,
    toDate: tilOgMed ? new Date(tilOgMed.toString()) : undefined,
    onDateChange: (date) => {
      field.setValue(date ? formatISO(date, { representation: "date" }) : undefined);
    },
    onValidate(val) {
      if (!val.isEmpty && val.isInvalid) {
        setError({ nøkkel: "datoVelger.ugyldig" });
      } else if (!val.isEmpty && val.isAfter) {
        setError({
          nøkkel: "datoVelger.etterSiste",
          dato: formaterNorskDatoMedTall(tilOgMed!),
        });
      } else if (!val.isEmpty && val.isBefore) {
        setError({
          nøkkel: "datoVelger.førFørste",
          dato: formaterNorskDatoMedTall(fraOgMed!),
        });
      } else {
        field.clearError();
        setError(undefined);
      }
    },
  });

  const periodeFraSpørsmal = props.type === "periodeFra";
  const periodeTilSpørsmal = props.type === "periodeTil";

  return (
    <VStack gap="space-16" ref={ref}>
      {props.type === "periodeFra" && <BodyShort weight="semibold">{props.periodeLabel}</BodyShort>}
      <VStack
        className={classNames(styles.periodeVenstreBorder, {
          [styles.periodeVenstreBorderfra]: periodeFraSpørsmal,
          [styles.periodeVenstreBordertil]: periodeTilSpørsmal,
        })}
      >
        <DatePicker
          {...datepickerProps}
          dropdownCaption={true}
          fromDate={datepickerProps.fromDate ?? startOfDay(new Date("1900-01-01"))}
          toDate={datepickerProps.toDate ?? endOfDay(addYears(new Date(), 100))}
        >
          <DatePicker.Input
            {...inputProps}
            key={props.id}
            placeholder={t("datoVelger.placeholder")}
            error={error ? t(error.nøkkel, { dato: error.dato }) : fieldError && t(fieldError)}
            label={
              periodeTilSpørsmal && props.optional
                ? t("datoVelger.valgfriLabel", { label: props.label })
                : props.label
            }
            description={props.description}
            autoComplete="off"
          />
        </DatePicker>
      </VStack>
    </VStack>
  );
}
