import { Show } from "solid-js";

interface FieldProps {
  label: string;
  type?: string;
  placeholder?: string;
  value: string | number;
  onInput: (value: string) => void;
  required?: boolean;
  error?: string;
  class?: string;
}

export default function Field(props: FieldProps) {
  return (
    <fieldset class="fieldset">
      <legend class="fieldset-legend">{props.label}</legend>
      <input
        type={props.type || "text"}
        class={`input input-bordered w-full ${props.class || ""}`}
        placeholder={props.placeholder}
        required={props.required}
        value={props.value}
        onInput={(e) => props.onInput(e.currentTarget.value)}
      />
      <Show when={props.error}>
        <p class="fieldset-label text-error">{props.error}</p>
      </Show>
    </fieldset>
  );
}
