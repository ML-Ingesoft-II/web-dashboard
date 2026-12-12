import { describe, expect, it } from "vitest";
import { actualizadoHace } from "@/lib/format";

describe("actualizadoHace (F3, encabezado de la flota)", () => {
  const base = new Date(2026, 11, 12, 10, 0, 0).getTime();

  it("cuenta segundos completos", () => {
    expect(actualizadoHace(base, base + 2_400)).toBe("actualizado hace 2 s");
  });

  it("recién actualizado dice 0 s", () => {
    expect(actualizadoHace(base, base)).toBe("actualizado hace 0 s");
  });

  it("nunca es negativo si el reloj se mueve hacia atrás", () => {
    expect(actualizadoHace(base, base - 5_000)).toBe("actualizado hace 0 s");
  });

  it("desde 60 s pasa a minutos", () => {
    expect(actualizadoHace(base, base + 59_000)).toBe("actualizado hace 59 s");
    expect(actualizadoHace(base, base + 125_000)).toBe("actualizado hace 2 min");
  });
});
