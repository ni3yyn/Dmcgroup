import { BrandedSelect, type BrandedSelectOption } from "../../components/common/BrandedSelect";

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: BrandedSelectOption[];
  placeholder: string;
  ariaLabel: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

export function AdminSelect({ value, onChange, options, placeholder, ariaLabel, disabled = false, required = false, name, id, className = "" }: Props) {
  return <BrandedSelect
    name={name}
    id={id}
    value={value}
    onChange={onChange}
    options={options}
    placeholder={placeholder}
    ariaLabel={ariaLabel}
    disabled={disabled}
    required={required}
    className={`admin-select ${className}`.trim()}
  />;
}
