import { createQuery } from "@tanstack/solid-query";
import { createEffect, For, Show } from "solid-js";

import Select from "@cmp/ui/Select";
import Field from "@cmp/ui/Field";
import { getCuentasTributariasByPersona } from "@lib/comprobantes.functions";
import { comprobantesQueryKeys } from "@lib/comprobantes.queries";
import type { ComprobanteLineaFormData, CuentaTributariaFormData } from "@lib/comprobantes.schemas";

interface CuentasTributariasSectionProps {
  personaId: number | null | undefined;
  lineas: ComprobanteLineaFormData[];
  cuentasTributarias: CuentaTributariaFormData[];
  onChange: (cuentas: CuentaTributariaFormData[]) => void;
}

function uniqueTributosFromLineas(lineas: ComprobanteLineaFormData[]) {
  const map = new Map<number, string>();
  for (const linea of lineas) {
    map.set(linea.tributoId, linea.tributoNombre);
  }
  return [...map.entries()].map(([tributoId, tributoNombre]) => ({ tributoId, tributoNombre }));
}

function CuentaTributariaBlock(props: {
  personaId: number;
  tributoId: number;
  tributoNombre: string;
  cuenta: CuentaTributariaFormData;
  onChange: (cuenta: CuentaTributariaFormData) => void;
}) {
  const cuentasQuery = createQuery(() => ({
    queryKey: comprobantesQueryKeys.cuentasTributarias(props.personaId, props.tributoId),
    queryFn: () =>
      getCuentasTributariasByPersona({
        data: { personaId: props.personaId, tributoId: props.tributoId },
      }),
  }));

  const cuentas = () => {
    if (cuentasQuery.isPending) return [];
    return cuentasQuery.data ?? [];
  };

  return (
    <div class="rounded-lg border border-base-300 p-4">
      <h4 class="mb-3 font-medium">{props.tributoNombre}</h4>

      <div class="flex flex-col gap-3">
        <label class="label cursor-pointer justify-start gap-3">
          <input
            type="radio"
            name={`cuenta-${props.tributoId}`}
            class="radio radio-sm"
            checked={props.cuenta.modo === "existente"}
            onChange={() =>
              props.onChange({
                ...props.cuenta,
                modo: "existente",
                identificadorPadron: "",
              })
            }
          />
          <span class="label-text">Usar cuenta existente</span>
        </label>

        <Show when={props.cuenta.modo === "existente"}>
          <Show
            when={!cuentasQuery.isPending}
            fallback={
              <div class="flex justify-center py-2">
                <span class="loading loading-spinner loading-sm" />
              </div>
            }
          >
            <Select
              label="Cuenta tributaria"
              required
              value={props.cuenta.cuentaTributariaId ?? ""}
              placeholder={cuentas().length > 0 ? "Seleccionar cuenta" : "No hay cuentas activas"}
              options={cuentas().map((c) => ({
                value: c.idCuentaTributaria,
                label: `Padrón ${c.identificadorPadron}`,
              }))}
              onChange={(value) =>
                props.onChange({
                  ...props.cuenta,
                  cuentaTributariaId: value ? Number(value) : null,
                })
              }
            />
          </Show>
        </Show>

        <label class="label cursor-pointer justify-start gap-3">
          <input
            type="radio"
            name={`cuenta-${props.tributoId}`}
            class="radio radio-sm"
            checked={props.cuenta.modo === "nueva"}
            onChange={() =>
              props.onChange({
                ...props.cuenta,
                modo: "nueva",
                cuentaTributariaId: null,
              })
            }
          />
          <span class="label-text">Nueva cuenta</span>
        </label>

        <Show when={props.cuenta.modo === "nueva"}>
          <Field
            label="Identificador de padrón"
            required
            placeholder="Ej: 12345"
            value={props.cuenta.identificadorPadron}
            onInput={(value) =>
              props.onChange({
                ...props.cuenta,
                identificadorPadron: value,
              })
            }
          />
        </Show>
      </div>
    </div>
  );
}

export default function CuentasTributariasSection(props: CuentasTributariasSectionProps) {
  const tributosRequeridos = () => uniqueTributosFromLineas(props.lineas);

  createEffect(() => {
    const requeridos = tributosRequeridos();
    const actuales = props.cuentasTributarias;
    const actualesMap = new Map(actuales.map((c) => [c.tributoId, c]));

    const nuevas: CuentaTributariaFormData[] = requeridos.map(({ tributoId, tributoNombre }) => {
      const existente = actualesMap.get(tributoId);
      if (existente) return existente;
      return {
        tributoId,
        tributoNombre,
        modo: "existente" as const,
        cuentaTributariaId: null,
        identificadorPadron: "",
      };
    });

    const idsRequeridos = new Set(requeridos.map((r) => r.tributoId));
    const filtradas = nuevas.filter((c) => idsRequeridos.has(c.tributoId));

    const changed =
      filtradas.length !== actuales.length ||
      filtradas.some(
        (c, i) =>
          actuales[i]?.tributoId !== c.tributoId || actuales[i]?.tributoNombre !== c.tributoNombre,
      );

    if (changed) {
      props.onChange(filtradas);
    }
  });

  return (
    <Show
      when={props.personaId && tributosRequeridos().length > 0}
      fallback={
        <p class="text-sm text-base-content/60">
          Seleccioná una persona y agregá conceptos para configurar las cuentas tributarias.
        </p>
      }
    >
      <div class="flex flex-col gap-4">
        <For each={tributosRequeridos()}>
          {(tributo) => {
            const cuenta = () =>
              props.cuentasTributarias.find((c) => c.tributoId === tributo.tributoId);

            return (
              <Show when={cuenta()}>
                {(c) => (
                  <CuentaTributariaBlock
                    personaId={props.personaId!}
                    tributoId={tributo.tributoId}
                    tributoNombre={tributo.tributoNombre}
                    cuenta={c()}
                    onChange={(updated) => {
                      props.onChange(
                        props.cuentasTributarias.map((item) =>
                          item.tributoId === updated.tributoId ? updated : item,
                        ),
                      );
                    }}
                  />
                )}
              </Show>
            );
          }}
        </For>
      </div>
    </Show>
  );
}
