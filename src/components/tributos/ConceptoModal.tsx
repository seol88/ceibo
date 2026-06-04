import { createEffect, createSignal, on, Show } from "solid-js";

import Field from "@cmp/ui/Field";
import Select from "@cmp/ui/Select";
import Button from "@cmp/ui/Button";
import Alert from "@cmp/ui/Alert";
import {
  emptyConceptoForm,
  parseCreateConceptoForm,
  parseUpdateConceptoForm,
  type ConceptoFormData,
} from "@lib/tributos.schemas";
import { createConcepto, updateConcepto } from "@lib/tributos.functions";
import { invalidateTributoDetail } from "@lib/tributos.queries";

export interface ConceptoListItem {
  idConcepto: number;
  tributoId: number;
  nombre: string;
  abreviatura: string | null;
  tipoConcepto: string;
  obligatorioEmision: boolean;
  codigoLink: string | null;
  cuentaContable: string | null;
  baja: boolean;
}

interface ConceptoModalProps {
  open: boolean;
  mode: "create" | "edit";
  tributoId: number;
  concepto?: ConceptoListItem | null;
  onClose: () => void;
  onSaved: () => void;
}

const TIPO_OPTIONS = [
  { value: "DEBITO", label: "Débito" },
  { value: "CREDITO", label: "Crédito" },
];

function toFormData(concepto: ConceptoListItem): ConceptoFormData {
  return {
    nombre: concepto.nombre,
    abreviatura: concepto.abreviatura ?? "",
    tipoConcepto: concepto.tipoConcepto as ConceptoFormData["tipoConcepto"],
    obligatorioEmision: concepto.obligatorioEmision,
    codigoLink: concepto.codigoLink ?? "",
    cuentaContable: concepto.cuentaContable ?? "",
    baja: concepto.baja,
  };
}

export default function ConceptoModal(props: ConceptoModalProps) {
  const [dialogEl, setDialogEl] = createSignal<HTMLDialogElement>();

  const [form, setForm] = createSignal<ConceptoFormData>(emptyConceptoForm());
  const [error, setError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  createEffect(
    on(
      () => [dialogEl(), props.open, props.mode, props.concepto?.idConcepto] as const,
      ([dialog, open, mode]) => {
        if (!dialog) return;

        if (open) {
          if (mode === "edit" && props.concepto) {
            setForm(toFormData(props.concepto));
          } else {
            setForm(emptyConceptoForm());
          }
          setError(null);
          dialog.showModal();
        } else {
          dialog.close();
        }
      },
    ),
  );

  const handleClose = () => {
    props.onClose();
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (props.mode === "create") {
        const data = parseCreateConceptoForm({
          tributoId: props.tributoId,
          ...form(),
        });
        await createConcepto({ data });
      } else if (props.concepto) {
        const data = parseUpdateConceptoForm({
          idConcepto: props.concepto.idConcepto,
          tributoId: props.tributoId,
          ...form(),
        });
        await updateConcepto({ data });
      }

      await invalidateTributoDetail(props.tributoId);
      props.onSaved();
      handleClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error al guardar el concepto.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog ref={setDialogEl} class="modal" onClose={handleClose}>
      <div class="modal-box max-w-lg">
        <h3 class="text-lg font-bold">
          {props.mode === "create" ? "Nuevo concepto" : "Editar concepto"}
        </h3>

        <form class="mt-4 flex flex-col gap-4" onSubmit={handleSubmit}>
          <Alert type="error" message={error() || ""} />

          <Field
            label="Nombre"
            value={form().nombre}
            onInput={(nombre) => setForm({ ...form(), nombre })}
            required
          />

          <Field
            label="Abreviatura"
            value={form().abreviatura}
            onInput={(abreviatura) => setForm({ ...form(), abreviatura })}
          />

          <Select
            label="Tipo"
            value={form().tipoConcepto || "DEBITO"}
            options={TIPO_OPTIONS}
            onChange={(tipoConcepto) =>
              setForm({
                ...form(),
                tipoConcepto: tipoConcepto as ConceptoFormData["tipoConcepto"],
              })
            }
            required
          />

          <Field
            label="Código Link"
            value={form().codigoLink}
            onInput={(codigoLink) => setForm({ ...form(), codigoLink })}
          />

          <Field
            label="Cuenta contable"
            value={form().cuentaContable}
            onInput={(cuentaContable) => setForm({ ...form(), cuentaContable })}
          />

          <label class="label cursor-pointer justify-start gap-3">
            <input
              type="checkbox"
              class="checkbox checkbox-primary"
              checked={form().obligatorioEmision}
              onChange={(e) => setForm({ ...form(), obligatorioEmision: e.currentTarget.checked })}
            />
            <span class="label-text">Obligatorio en emisión</span>
          </label>

          <Show when={props.mode === "edit"}>
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                class="checkbox checkbox-primary"
                checked={form().baja}
                onChange={(e) => setForm({ ...form(), baja: e.currentTarget.checked })}
              />
              <span class="label-text">Dado de baja</span>
            </label>
          </Show>

          <div class="modal-action">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit" loading={isSubmitting()} disabled={isSubmitting()}>
              Guardar
            </Button>
          </div>
        </form>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button type="submit" aria-label="Cerrar">
          cerrar
        </button>
      </form>
    </dialog>
  );
}
