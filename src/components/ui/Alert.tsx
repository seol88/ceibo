import { Show } from "solid-js";

interface AlertProps {
  type: "error" | "success" | "info" | "warning";
  message: string;
}

export default function Alert(props: AlertProps) {
  const alertClass = () => {
    switch (props.type) {
      case "error":
        return "alert-error";
      case "success":
        return "alert-success";
      case "warning":
        return "alert-warning";
      default:
        return "alert-info";
    }
  };

  return (
    <Show when={props.message}>
      <div role="alert" class={`alert ${alertClass()}`}>
        <span>{props.message}</span>
      </div>
    </Show>
  );
}
