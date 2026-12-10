import { Textarea } from "@navikt/ds-react";
import { FormScope, useField } from "@rvf/react-router";
import { Ref } from "react";
import { useTranslation } from "react-i18next";
import { DescriptionRender } from "~/components/DescriptionRender";
import { LangTekstSpørsmål } from "../Komponent.types";

interface IProps {
  props: LangTekstSpørsmål;
  formScope: FormScope<string | Array<string> | undefined>;
  ref: Ref<HTMLTextAreaElement>;
}

export function LangTekst({ props, formScope, ref }: IProps) {
  const field = useField(formScope);
  const { t } = useTranslation("felles");
  const fieldError = field.error();

  return (
    <Textarea
      {...field.getInputProps()}
      ref={ref}
      label={props.label}
      defaultValue={(field.value() as string) ?? undefined}
      description={DescriptionRender(props.description)}
      key={props.id}
      maxLength={props.maksLengde}
      error={fieldError ? t(fieldError, { maksLengde: props.maksLengde }) : undefined}
      autoComplete="off"
    />
  );
}
