import { Select } from "@navikt/ds-react";
import { FormScope, useField } from "@rvf/react-router";
import { Ref } from "react";
import { useTranslation } from "react-i18next";
import { DescriptionRender } from "~/components/DescriptionRender";
import {
  EØS_LANDKODER,
  finnLandnavnMedLocale,
  FLERE_LANDKODER,
  OFTE_VALGTE_LANDKODER,
} from "~/utils/land.utils";
import { LandSpørsmål } from "../Komponent.types";

interface IProps {
  props: LandSpørsmål;
  formScope: FormScope<string | Array<string> | undefined>;
  ref: Ref<HTMLSelectElement>;
}

export function Land({ props, formScope, ref }: IProps) {
  const field = useField(formScope);
  const { t, i18n } = useTranslation("felles");
  const fieldError = field.error();
  const språk = i18n.resolvedLanguage ?? i18n.language;
  const flereLand = FLERE_LANDKODER.map((landkode) => ({
    value: landkode,
    label: finnLandnavnMedLocale(landkode, språk),
  })).sort((a, b) => a.label.localeCompare(b.label, språk, { sensitivity: "base" }));

  return (
    <Select
      {...field.getInputProps()}
      ref={ref}
      defaultValue={field.value() ?? undefined}
      label={props.label}
      description={DescriptionRender(props.description)}
      error={fieldError ? t(fieldError) : undefined}
      key={props.id}
      autoComplete="off"
    >
      <option value="">{t("landVelger.velgLand")}</option>
      {props.erEøsLand && (
        <>
          {EØS_LANDKODER.map((landkode) => (
            <option key={landkode} value={landkode}>
              {finnLandnavnMedLocale(landkode, språk)}
            </option>
          ))}
        </>
      )}

      {!props.erEøsLand && (
        <>
          <optgroup label={t("landVelger.ofteValgteLand")}>
            {OFTE_VALGTE_LANDKODER.map((landkode) => (
              <option key={landkode} value={landkode}>
                {finnLandnavnMedLocale(landkode, språk)}
              </option>
            ))}
          </optgroup>
          <optgroup label={t("landVelger.flereLand")}>
            {flereLand.map((land) => (
              <option key={land.value} value={land.value}>
                {land.label}
              </option>
            ))}
          </optgroup>
        </>
      )}
    </Select>
  );
}
