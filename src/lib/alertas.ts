import type { AlertaResponse } from "@/lib/api-types";

/**
 * Separa la alerta más reciente (tarjeta grande) de las demás sin atender.
 * Se ordena aquí para no depender del orden en que lleguen.
 */
export function separarAlertas(alertas: AlertaResponse[] | undefined) {
  const [principal, ...otras] = (alertas ?? [])
    .filter((a) => !a.atendida)
    .sort((a, b) => b.fechaApertura.localeCompare(a.fechaApertura));
  return { principal, otras };
}

/** "1 alerta más sin atender" / "3 alertas más sin atender". */
export function tituloOtrasAlertas(cantidad: number): string {
  return `${cantidad} ${cantidad === 1 ? "alerta" : "alertas"} más sin atender`;
}
