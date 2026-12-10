import { TextField } from "@navikt/ds-react";
import { FormScope, useField } from "@rvf/react-router";
import { useTranslation } from "react-i18next";
import { TallSpørsmål } from "~/components/Komponent.types";
import { DescriptionRender } from "~/components/DescriptionRender";

interface IProps {
  props: TallSpørsmål;
  formScope: FormScope<string | Array<string> | undefined>;
  ref: React.Ref<HTMLInputElement>;
}

export function Tall({ props, formScope, ref }: IProps) {
  const field = useField(formScope);
  const { t } = useTranslation("felles");
  const fieldError = field.error();

  return (
    <TextField
      {...field.getInputProps()}
      ref={ref}
      inputMode="decimal"
      defaultValue={(field.value() as string) ?? undefined}
      label={props.label}
      description={DescriptionRender(props.description)}
      key={props.id}
      onInput={(event) => {
        field.setValue(event.currentTarget.value?.replace(".", ","));
      }}
      error={fieldError ? t(fieldError, { maksVerdi: props.maksVerdi }) : undefined}
      autoComplete="off"
    />
  );
}
