import { describe, expect, it } from "vitest";
import type { AlertaResponse } from "@/lib/api-types";
import { separarAlertas, tituloOtrasAlertas } from "./alertas";

function alerta(id: string, fechaApertura: string, atendida = false) {
  return { id, fechaApertura, atendida } as AlertaResponse;
}

describe("separarAlertas", () => {
  it("deja la más reciente como principal y las demás en orden", () => {
    const { principal, otras } = separarAlertas([
      alerta("jorge", "2026-12-12T10:48:11"),
      alerta("fabian-2", "2026-12-12T11:28:03"),
      alerta("fabian-1", "2026-12-12T11:27:41"),
    ]);
    expect(principal?.id).toBe("fabian-2");
    expect(otras.map((a) => a.id)).toEqual(["fabian-1", "jorge"]);
  });

  it("no cuenta las alertas ya atendidas", () => {
    const { principal, otras } = separarAlertas([
      alerta("a", "2026-12-12T10:00:00"),
      alerta("b", "2026-12-12T11:00:00", true),
    ]);
    expect(principal?.id).toBe("a");
    expect(otras).toEqual([]);
  });

  it("sin datos no hay alerta principal", () => {
    expect(separarAlertas(undefined)).toEqual({ principal: undefined, otras: [] });
  });
});

describe("tituloOtrasAlertas", () => {
  it("usa singular y plural", () => {
    expect(tituloOtrasAlertas(1)).toBe("1 alerta más sin atender");
    expect(tituloOtrasAlertas(2)).toBe("2 alertas más sin atender");
  });
});
