"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AlertaResponse,
  ConductorEnViaje,
  EstadoFlotaResponse,
  EstadoMonitoreo,
} from "@/lib/api-types";
import { separarAlertas, tituloOtrasAlertas } from "@/lib/alertas";
import { api } from "@/lib/client";
import { estadoDeConsulta, mensajeDeError } from "@/lib/estados";
import { Aviso } from "@/components/Aviso";
import { Dialogo } from "@/components/Dialogo";
import { EstadoBadge, Etiqueta } from "@/components/EstadoBadge";
import { EstadoVista, FilaEstado } from "@/components/EstadoVista";
import { Icono, type NombreIcono } from "@/components/Icono";
import { Paginacion } from "@/components/Paginacion";
import {
  ETIQUETA_ESTADO,
  actualizadoHace,
  fechaRelativa,
  haceCuanto,
  tiempoEnViaje,
} from "@/lib/format";

const TAM_PAGINA = 8;
const ORDEN_FILTRO: EstadoMonitoreo[] = [
  "CRITICO",
  "PRECAUCION",
  "NORMAL",
  "SIN_SENAL",
];

export default function FlotaPage() {
  const qc = useQueryClient();
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<EstadoMonitoreo | "">("");
  const [pagEnViaje, setPagEnViaje] = useState(0);
  const [pagSinViaje, setPagSinViaje] = useState(0);

  const flota = useQuery({
    queryKey: ["flota-estado"],
    queryFn: () => api<EstadoFlotaResponse>("/flota/estado"),
    refetchInterval: 5000,
  });

  const alertas = useQuery({
    queryKey: ["alertas"],
    queryFn: () => api<AlertaResponse[]>("/alertas"),
    refetchInterval: 5000,
  });

  // Alerta que se va a atender (abre el diálogo) y la nota opcional
  const [porAtender, setPorAtender] = useState<AlertaResponse | null>(null);
  const [nota, setNota] = useState("");
  const [atendida, setAtendida] = useState("");

  const atender = useMutation({
    mutationFn: (alerta: AlertaResponse) =>
      api(`/alertas/${alerta.id}/atender`, {
        method: "PATCH",
        body: JSON.stringify({ notas: nota.trim() || null }),
      }),
    onSuccess: (_, alerta) => {
      setAtendida(alerta.conductor.nombreCompleto);
      qc.invalidateQueries({ queryKey: ["alertas"] });
      qc.invalidateQueries({ queryKey: ["flota-estado"] });
    },
    // Se cierra el diálogo en ambos casos; el error se muestra en la pantalla
    onSettled: () => {
      setPorAtender(null);
      setNota("");
    },
  });

  const enViajeFiltrados = useMemo(() => {
    const lista = flota.data?.conductoresEnViaje ?? [];
    const q = busqueda.trim().toLowerCase();
    return lista.filter((c) => {
      const coincideTexto =
        !q ||
        c.conductor.nombreCompleto.toLowerCase().includes(q) ||
        (c.conductor.placaVehiculo ?? "").toLowerCase().includes(q);
      const coincideEstado = !filtroEstado || c.estado === filtroEstado;
      return coincideTexto && coincideEstado;
    });
  }, [flota.data, busqueda, filtroEstado]);

  const sinViaje = flota.data?.conductoresSinViaje ?? [];
  const conteo = flota.data?.conteoPorEstado ?? {};
  const totalEnViaje = flota.data?.conductoresEnViaje.length ?? 0;

  const { principal: alertaAbierta, otras: otrasAlertas } = separarAlertas(alertas.data);
  const sinSenal = (flota.data?.conductoresEnViaje ?? []).find(
    (c) => c.estado === "SIN_SENAL"
  );

  const pagEnViajeItems = enViajeFiltrados.slice(
    pagEnViaje * TAM_PAGINA,
    pagEnViaje * TAM_PAGINA + TAM_PAGINA
  );
  const totalPagEnViaje = Math.max(1, Math.ceil(enViajeFiltrados.length / TAM_PAGINA));
  const pagSinViajeItems = sinViaje.slice(
    pagSinViaje * TAM_PAGINA,
    pagSinViaje * TAM_PAGINA + TAM_PAGINA
  );
  const totalPagSinViaje = Math.max(1, Math.ceil(sinViaje.length / TAM_PAGINA));

  // Sin datos todavía (primera carga, error o 403): solo se muestra el estado.
  const estadoInicial = estadoDeConsulta(flota, false);
  const enVivo = !flota.isError;

  const encabezado = (
    <header className="flex items-center justify-between">
      <h1 className="text-2xl font-bold text-fg">Estado de la flota</h1>
      {flota.data && <EnVivo enVivo={enVivo} actualizadoEn={flota.dataUpdatedAt} />}
    </header>
  );

  if (!flota.data) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        {encabezado}
        <EstadoVista
          estado={estadoInicial}
          error={flota.error}
          textoVacio=""
          textoError="No se pudo cargar el estado de la flota."
          onReintentar={() => flota.refetch()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {encabezado}

      {/* Los datos siguen visibles si falla una actualización automática. */}
      {flota.isError && (
        <Aviso
          titulo="No se pudo actualizar la flota. Se muestran los últimos datos recibidos."
          acciones={
            <button onClick={() => flota.refetch()} className="btn-secondary min-h-9 px-3 text-sm">
              Reintentar
            </button>
          }
        >
          {mensajeDeError(flota.error, "Ocurrió un error inesperado.")}
        </Aviso>
      )}

      {/* Resumen + banner de alerta critica */}
      <section className="grid gap-4 md:grid-cols-[260px_1fr]">
        <div className="card flex items-center justify-around md:flex-col md:justify-center md:gap-4">
          <Resumen
            etiqueta="Crítico"
            icono="critico"
            valor={conteo.CRITICO ?? 0}
            color="text-critical"
          />
          <Resumen
            etiqueta="Sin señal"
            icono="sinSenal"
            valor={conteo.SIN_SENAL ?? 0}
            color="text-offline"
          />
        </div>

        <div className="space-y-3">
          {atender.isError && (
            <Aviso titulo="No se pudo marcar la alerta como atendida.">
              {mensajeDeError(atender.error, "Intenta de nuevo.")}
            </Aviso>
          )}
          {atender.isSuccess && atendida && (
            <Aviso icono="normal">
              Alerta de {atendida} marcada como atendida. Queda en el historial.
            </Aviso>
          )}
          {porAtender && (
            <Dialogo
              titulo="¿Marcar la alerta como atendida?"
              textoConfirmar="Confirmar"
              ocupado={atender.isPending}
              onConfirmar={() => atender.mutate(porAtender)}
              onCancelar={() => {
                setPorAtender(null);
                setNota("");
              }}
            >
              <p>
                La alerta de{" "}
                <span className="font-medium text-fg">
                  {porAtender.conductor.nombreCompleto}
                </span>{" "}
                pasará al historial de incidentes.
              </p>
              <div>
                <label className="label">Nota (opcional)</label>
                <input
                  className="input"
                  placeholder="Qué hiciste, por ejemplo: llamé al conductor"
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                />
              </div>
            </Dialogo>
          )}
          {alertas.isError && !alertas.data ? (
            <EstadoVista
              estado={estadoDeConsulta(alertas, false)}
              error={alertas.error}
              textoVacio=""
              textoError="No se pudieron cargar las alertas críticas."
              onReintentar={() => alertas.refetch()}
            />
          ) : alertas.isLoading ? (
            <div className="card text-sm text-fg-muted">Cargando alertas…</div>
          ) : alertaAbierta ? (
            <div className="rounded-card bg-critical-bg p-5 text-on-critical">
              <div className="flex gap-3">
                <Icono nombre="critico" tamano={24} className="mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm font-medium uppercase tracking-wide text-on-critical-muted">
                    Alerta crítica
                  </p>
                  <p className="mt-1 text-lg font-bold">
                    {alertaAbierta.conductor.nombreCompleto} no respondió a la alarma de
                    microsueño
                  </p>
                  <p className="text-sm text-on-critical-muted">
                    Placa {alertaAbierta.conductor.placaVehiculo ?? "—"}.{" "}
                    {haceCuanto(alertaAbierta.fechaApertura)}.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Link
                  href={`/alertas/${alertaAbierta.id}`}
                  className="inline-flex min-h-[44px] items-center rounded-control bg-on-critical px-4 font-medium text-critical-bg"
                >
                  Ver detalle
                </Link>
                <button
                  onClick={() => setPorAtender(alertaAbierta)}
                  className="inline-flex min-h-[44px] items-center rounded-control border border-on-critical px-4 font-medium text-on-critical disabled:opacity-50"
                >
                  Marcar como atendida
                </button>
              </div>
            </div>
          ) : (
            <div className="card text-sm text-fg-muted">
              No hay alertas críticas sin atender.
            </div>
          )}

          {/* Las demás alertas abiertas, para que la más reciente no las tape */}
          {otrasAlertas.length > 0 && (
            <div className="card text-sm">
              <h2 className="flex items-center gap-2 font-semibold text-fg">
                <Icono nombre="critico" className="text-critical" />
                {tituloOtrasAlertas(otrasAlertas.length)}
              </h2>
              <ul className="mt-2 max-h-48 divide-y divide-border overflow-y-auto">
                {otrasAlertas.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 py-2 text-fg-muted">
                      <span className="font-medium text-fg">{a.conductor.nombreCompleto}</span>,{" "}
                      {a.conductor.placaVehiculo ?? "—"}. {haceCuanto(a.fechaApertura)}.
                    </span>
                    <Link
                      href={`/alertas/${a.id}`}
                      aria-label={`Ver detalle de la alerta de ${a.conductor.nombreCompleto}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center text-primary-text hover:underline"
                    >
                      Ver detalle
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sinSenal && (
            <div className="card flex items-center gap-3 text-sm">
              <EstadoBadge estado="SIN_SENAL" />
              <span className="text-fg">
                {sinSenal.conductor.nombreCompleto},{" "}
                {sinSenal.conductor.placaVehiculo}. No reporta{" "}
                {haceCuanto(sinSenal.ultimaSenalEn).toLowerCase()}.
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Chips de conteo */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-fg-muted">
          En viaje: <strong className="text-fg">{totalEnViaje}</strong>
        </span>
        <Etiqueta
          clase="bg-tag-normal-bg text-tag-normal-fg"
          icono="normal"
          texto={`Normal: ${conteo.NORMAL ?? 0}`}
        />
        <Etiqueta
          clase="bg-tag-warning-bg text-tag-warning-fg"
          icono="precaucion"
          texto={`Precaución: ${conteo.PRECAUCION ?? 0}`}
        />
        <span className="text-fg-muted">
          Sin viaje: <strong className="text-fg">{conteo.SIN_VIAJE ?? 0}</strong>
        </span>
      </div>

      {/* Tabla en viaje */}
      <section className="card">
        <h2 className="mb-4 text-lg font-semibold text-fg">En viaje</h2>
        <div className="mb-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Buscar</label>
            <input
              className="input"
              placeholder="Conductor o placa"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagEnViaje(0);
              }}
            />
          </div>
          <div>
            <label className="label">Estado</label>
            <select
              className="input"
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value as EstadoMonitoreo | "");
                setPagEnViaje(0);
              }}
            >
              <option value="">Todos los estados</option>
              {ORDEN_FILTRO.map((e) => (
                <option key={e} value={e}>
                  {ETIQUETA_ESTADO[e]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <TablaEnViaje
          items={pagEnViajeItems}
          textoVacio={
            totalEnViaje === 0
              ? "No hay conductores en viaje en este momento."
              : "Ningún conductor en viaje coincide con la búsqueda o el filtro."
          }
        />

        <Paginacion
          mostrando={`Mostrando ${pagEnViajeItems.length} de ${enViajeFiltrados.length} conductores en viaje`}
          pagina={pagEnViaje}
          totalPaginas={totalPagEnViaje}
          onCambio={setPagEnViaje}
        />
      </section>

      {/* Tabla sin viaje */}
      <section className="card">
        <h2 className="mb-4 text-lg font-semibold text-fg">Sin viaje</h2>
        <div className="overflow-x-auto">
          <table className="tabla-tarjetas w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="th">Conductor</th>
                <th className="th">Placa</th>
                <th className="th">Estado</th>
                <th className="th">Último viaje</th>
              </tr>
            </thead>
            <tbody>
              <FilaEstado
                columnas={4}
                estado={sinViaje.length === 0 ? "vacio" : "ok"}
                textoVacio="Todos los conductores activos están en viaje."
                textoError=""
              />
              {pagSinViajeItems.map((c) => (
                <tr key={c.conductor.id} className="border-b border-border">
                  <td className="td">{c.conductor.nombreCompleto}</td>
                  <td data-etiqueta="Placa" className="td">{c.conductor.placaVehiculo ?? "—"}</td>
                  <td data-etiqueta="Estado" className="td">
                    <EstadoBadge estado="SIN_VIAJE" />
                  </td>
                  <td data-etiqueta="Último viaje" className="td text-fg-muted">
                    {fechaRelativa(c.fechaUltimoViaje)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginacion
          mostrando={`Mostrando ${pagSinViajeItems.length} de ${sinViaje.length} conductores sin viaje`}
          pagina={pagSinViaje}
          totalPaginas={totalPagSinViaje}
          onCambio={setPagSinViaje}
        />
      </section>
    </div>
  );
}

function Resumen({
  etiqueta,
  icono,
  valor,
  color,
}: {
  etiqueta: string;
  icono: NombreIcono;
  valor: number;
  color: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className={`flex items-center gap-2 ${color}`}>
        <Icono nombre={icono} />
        {etiqueta}
      </span>
      <span className="text-5xl font-bold text-fg">{valor}</span>
    </div>
  );
}

function TablaEnViaje({
  items,
  textoVacio,
}: {
  items: ConductorEnViaje[];
  textoVacio: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="tabla-tarjetas w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="th">Conductor</th>
            <th className="th">Placa</th>
            <th className="th">Estado</th>
            <th className="th">Última señal</th>
            <th className="th">Tiempo en viaje</th>
            <th className="th">Última ubicación</th>
          </tr>
        </thead>
        <tbody>
          <FilaEstado
            columnas={6}
            estado={items.length === 0 ? "vacio" : "ok"}
            textoVacio={textoVacio}
            textoError=""
          />
          {items.map((c) => (
            <tr key={c.conductor.id} className="border-b border-border">
              <td className="td">
                {/* Solo enlaza si hay una alerta abierta; si no, no hay a dónde ir */}
                {c.alertaAbiertaId ? (
                  <Link
                    href={`/alertas/${c.alertaAbiertaId}`}
                    className="text-primary-text hover:underline"
                  >
                    {c.conductor.nombreCompleto}
                  </Link>
                ) : (
                  c.conductor.nombreCompleto
                )}
              </td>
              <td data-etiqueta="Placa" className="td">{c.conductor.placaVehiculo ?? "—"}</td>
              <td data-etiqueta="Estado" className="td">
                <EstadoBadge estado={c.estado} />
              </td>
              <td data-etiqueta="Última señal" className="td text-fg-muted">{haceCuanto(c.ultimaSenalEn)}</td>
              <td data-etiqueta="Tiempo en viaje" className="td text-fg-muted">{tiempoEnViaje(c.fechaInicio)}</td>
              <td data-etiqueta="Última ubicación" className="td text-fg-muted">
                {c.ultimaLatitud != null && c.ultimaLongitud != null
                  ? `${c.ultimaLatitud.toFixed(4)}, ${c.ultimaLongitud.toFixed(4)}`
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * F3: "En vivo, actualizado hace X s". Tiene su propio reloj de 1 s para que
 * solo se redibuje este texto y no toda la página.
 */
function EnVivo({ enVivo, actualizadoEn }: { enVivo: boolean; actualizadoEn: number }) {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, []);

  return (
    <span className="flex items-center gap-2 text-sm text-fg-muted">
      <span className={`h-2 w-2 rounded-full ${enVivo ? "bg-normal" : "bg-offline"}`} />
      {enVivo ? `En vivo, ${actualizadoHace(actualizadoEn, ahora)}` : "Sin actualizar"}
    </span>
  );
}
