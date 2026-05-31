import { Show } from "solid-js";

interface ButtonProps {
  type?: "button" | "submit" | "reset";
  variant?: "primary" | "secondary" | "outline" | "ghost";
  loading?: boolean;
  disabled?: boolean;
  children: any;
  onClick?: (e: MouseEvent) => void;
  class?: string;
}

export default function Button(props: ButtonProps) {
  const variantClass = () => {
    switch (props.variant) {
      case "secondary":
        return "btn-secondary";
      case "outline":
        return "btn-outline";
      case "ghost":
        return "btn-ghost";
      default:
        return "btn-primary";
    }
  };

  return (
    <button
      type={props.type || "button"}
      class={`btn ${variantClass()} ${props.class || ""}`}
      disabled={props.disabled || props.loading}
      onClick={props.onClick}
    >
      <Show when={props.loading}>
        <span class="loading loading-spinner" />
      </Show>
      {props.children}
    </button>
  );
}
