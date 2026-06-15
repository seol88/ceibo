import Field from "@cmp/ui/Field";
import { Show } from "solid-js";

import type { CreateMedidorFormData, MedidorFormData } from "@lib/medidores.schemas";
import { ESTADO_MEDIDOR_LABELS } from "@lib/medidores.schemas";

interface CreateMedidorFormSectionProps {
  mode: "create";
  value: CreateMedidorFormData;
  onChange: (value: CreateMedidorFormData) => void;
}

interface EditMedidorFormSectionProps {
  mode: "edit";
  value: MedidorFormData;
  onChange: (value: MedidorFormData) => void;
  fechaInstalacion?: string;
  fechaRetiro?: string;
}

type MedidorFormSectionProps = CreateMedidorFormSectionProps | EditMedidorFormSectionProps;

export default function MedidorFormSection(props: MedidorFormSectionProps) {
  const updateCreate = (patch: Partial<CreateMedidorFormData>) => {
    if (props.mode !== "create") return;
    props.onChange({ ...props.value, ...patch });
  };

  const updateEdit = (patch: Partial<MedidorFormData>) => {
    if (props.mode !== "edit") return;
    props.onChange({ ...props.value, ...patch });
  };

  return (
    <div class="flex flex-col gap-4">
      <Field
        label="Número de serie"
        value={props.value.numeroSerie}
        onInput={(numeroSerie) =>
          props.mode === "create" ? updateCreate({ numeroSerie }) : updateEdit({ numeroSerie })
        }
        required
      />

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label="Marca"
          value={props.value.marca}
          onInput={(marca) =>
            props.mode === "create" ? updateCreate({ marca }) : updateEdit({ marca })
          }
        />
        <Field
          label="Modelo"
          value={props.value.modelo}
          onInput={(modelo) =>
            props.mode === "create" ? updateCreate({ modelo }) : updateEdit({ modelo })
          }
        />
      </div>

      <Show when={props.mode === "edit"}>
        <Show when={props.mode === "edit" && (props.fechaInstalacion || props.fechaRetiro)}>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Show when={props.mode === "edit" && props.fechaInstalacion}>
              <div class="text-sm">
                <span class="font-medium">Fecha de instalación:</span> {props.fechaInstalacion}
              </div>
            </Show>
            <Show when={props.mode === "edit" && props.fechaRetiro}>
              <div class="text-sm">
                <span class="font-medium">Fecha de retiro:</span> {props.fechaRetiro}
              </div>
            </Show>
          </div>
        </Show>

        <Show when={props.mode === "edit"}>
          <fieldset class="fieldset">
            <legend class="fieldset-legend">Estado</legend>
            <select
              class="select select-bordered w-full"
              value={props.mode === "edit" ? props.value.estado : "EN_STOCK"}
              onChange={(e) =>
                updateEdit({ estado: e.currentTarget.value as MedidorFormData["estado"] })
              }
            >
              {(Object.keys(ESTADO_MEDIDOR_LABELS) as MedidorFormData["estado"][]).map((estado) => (
                <option value={estado}>{ESTADO_MEDIDOR_LABELS[estado]}</option>
              ))}
            </select>
          </fieldset>
        </Show>
      </Show>

      <fieldset class="fieldset">
        <legend class="fieldset-legend">Observaciones</legend>
        <textarea
          class="textarea textarea-bordered w-full"
          rows={3}
          value={props.value.observaciones}
          onInput={(e) => {
            const observaciones = e.currentTarget.value;
            if (props.mode === "create") {
              updateCreate({ observaciones });
            } else {
              updateEdit({ observaciones });
            }
          }}
        />
      </fieldset>
    </div>
  );
}
