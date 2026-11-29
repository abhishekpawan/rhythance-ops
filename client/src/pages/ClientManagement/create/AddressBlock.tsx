import {
  CustomDropdown,
  DropdownOption,
} from "../../../components/CustomDropdown";
import { useLanguage } from "../../../contexts/language/language-provider";
import { translateFormMessage } from "./translateFormMessage";
import type { useClientCreateForm } from "./useClientCreateForm";
import type { createClientStaticOptions } from "./createClientStaticOptions";

/**
 * One of the three addresses of the form (street, city, province, postal code); the first one is required. The fields
 * are named after the number: `streetAddress1`, `city2`, `province3`, `postalCode1` ...
 */
export function AddressBlock(
  props: Pick<
    ReturnType<typeof useClientCreateForm>,
    "methods" | "getValues" | "setValue"
  > &
    Pick<ReturnType<typeof createClientStaticOptions>, "provinceOptions"> & {
      n: 1 | 2 | 3;
      heading: string;
      required?: boolean;
    }
) {
  const { t } = useLanguage();
  const {
    getValues,
    heading,
    methods,
    n,
    provinceOptions,
    required,
    setValue,
  } = props;
  const street = `streetAddress${n}` as const;
  const city = `city${n}` as const;
  const province = `province${n}` as const;
  const postalCode = `postalCode${n}` as const;
  const mark = required ? "*" : undefined;
  return (
    <>
      <div className="form-subsection">
        <h3>{heading}</h3>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor={street} className="form-label" data-required={mark}>
              {t("clientForm.labels.streetAddress", { n })}
            </label>
            <input
              type="text"
              id={street}
              className="form-input"
              placeholder={t("clientForm.placeholders.enterStreetAddress")}
              {...methods.register(street)}
            />
            {methods.formState.errors[street] && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors[street]?.message
                )}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor={city} className="form-label" data-required={mark}>
              {t("clientForm.labels.city", { n })}
            </label>
            <input
              type="text"
              id={city}
              className="form-input"
              placeholder={t("clientForm.placeholders.enterCity")}
              {...methods.register(city)}
            />
            {methods.formState.errors[city] && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors[city]?.message
                )}
              </p>
            )}
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label
              htmlFor={province}
              className="form-label"
              data-required={mark}
            >
              {t("clientForm.labels.province", { n })}
            </label>
            <CustomDropdown
              options={provinceOptions}
              selectedOption={
                provinceOptions.find(
                  (option) => option.value === getValues(province)
                ) || null
              }
              onSelect={(option) => {
                setValue(province, (option as DropdownOption).value as string, {
                  shouldValidate: true,
                });
              }}
              placeholder={t("clientForm.placeholders.selectProvince")}
              searchable={true}
              clearable={true}
              onClear={() => setValue(province, "", { shouldValidate: true })}
            />
            {methods.formState.errors[province] && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors[province]?.message
                )}
              </p>
            )}
          </div>

          <div className="form-group">
            <label
              htmlFor={postalCode}
              className="form-label"
              data-required={mark}
            >
              {t("clientForm.labels.postalCode", { n })}
            </label>
            <input
              type="text"
              id={postalCode}
              className="form-input"
              placeholder={t("clientForm.placeholders.enterPostalCode")}
              {...methods.register(postalCode)}
            />
            {methods.formState.errors[postalCode] && (
              <p className="form-error">
                {translateFormMessage(
                  t,
                  methods.formState.errors[postalCode]?.message
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
