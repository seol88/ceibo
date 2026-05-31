import { Show } from "solid-js";

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps {
  label: string;
  value: string | number;
  options: SelectOption[];
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  error?: string;
}

export default function Select(props: SelectProps) {
  return (
    <fieldset class="fieldset">
      <legend class="fieldset-legend">{props.label}</legend>
      <select
        class="select select-bordered w-full"
        required={props.required}
        value={props.value}
        onChange={(e) => props.onChange(e.currentTarget.value)}
      >
        <Show when={props.placeholder}>
          <option value="" disabled>
            {props.placeholder}
          </option>
        </Show>
        {props.options.map((opt) => (
          <option value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <Show when={props.error}>
        <p class="fieldset-label text-error">{props.error}</p>
      </Show>
    </fieldset>
  );
}
