import React, { useMemo, useState } from 'react';
import { AlertTriangle, Ban, Cross, Tag, Target, Users, Wallet } from 'lucide-react';
import { Club, type Partido, type Posicion } from '../models';
import { soundEngine } from '../engine';
import { badgePosicion, estiloEstadoFisico, formatearPlata } from './uiHelpers';

interface SquadTabProps {
  club: Club;
  titularesIds: string[];
  partidos: Partido[];
  semanaCalendario: number;
  onToggleTransferible: (jugadorId: string) => void;
}

const FILTROS: ('TODOS' | Posicion)[] = ['TODOS', 'ARQ', 'DEF', 'MED', 'DEL'];

function formatearContratoRestante(
  aniosContrato: number,
  semanaCalendario: number,
  esPrestamo?: boolean
): { texto: string; porVencer: boolean } {
  const mesTranscurrido = Math.min(11, Math.floor((Math.max(1, semanaCalendario) - 1) / 4));
  const meses = Math.max(1, aniosContrato * 12 - mesTranscurrido);
  const porVencer = meses <= 4;

  let texto: string;
  if (meses < 12) {
    texto = `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
  } else {
    const a = Math.floor(meses / 12);
    const m = meses % 12;
    texto =
      m === 0
        ? `${a} ${a === 1 ? 'año' : 'años'}`
        : `${a} ${a === 1 ? 'año' : 'años'} ${m}m`;
  }

  return {
    texto: esPrestamo ? `Prést. (${texto})` : texto,
    porVencer,
  };
}

function formatearPlataCorta(monto: number): string {
  const abs = Math.abs(monto);
  if (abs >= 1_000_000) return `$${(monto / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${Math.round(monto / 1_000)}k`;
  return `$${monto}`;
}

export const SquadTab: React.FC<SquadTabProps> = ({
  club,
  partidos,
  semanaCalendario,
  onToggleTransferible,
}) => {
  const [filtro, setFiltro] = useState<'TODOS' | Posicion>('TODOS');
  const transferiblesCount = club.plantel.filter((j) => j.esTransferible).length;

  const topGoleadores = useMemo(() => {
    const mapa = new Map<string, { id: string; nombre: string; posicion?: Posicion; goles: number }>();
    for (const p of partidos) {
      if (!p.jugado || !p.goleadores) continue;
      for (const g of p.goleadores) {
        if (g.clubId !== club.id) continue;
        const existente = mapa.get(g.jugadorId);
        if (existente) {
          existente.goles += 1;
        } else {
          const jug = club.obtenerJugador(g.jugadorId);
          mapa.set(g.jugadorId, {
            id: g.jugadorId,
            nombre: jug?.nombre ?? g.jugadorNombre,
            posicion: jug?.posicion,
            goles: 1,
          });
        }
      }
    }
    return [...mapa.values()]
      .sort((a, b) => b.goles - a.goles || a.nombre.localeCompare(b.nombre))
      .slice(0, 5);
  }, [partidos, club]);

  const ordenPos: Record<Posicion, number> = { ARQ: 0, DEF: 1, MED: 2, DEL: 3 };
  const jugadores = [...club.plantel]
    .filter((j) => (filtro === 'TODOS' ? true : j.posicion === filtro))
    .sort((a, b) => {
      if (ordenPos[a.posicion] !== ordenPos[b.posicion]) {
        return ordenPos[a.posicion] - ordenPos[b.posicion];
      }
      return b.valoracion - a.valoracion;
    });

  const valorTotalPlantel = club.plantel.reduce((acc, j) => acc + j.valorMercado, 0);
  const lesionadosCount = club.plantel.filter((j) => j.estaLesionado).length;

  return (
    <div className="animate-fade-up space-y-3.5 sm:space-y-5">
      {/* Tarjetas resumen del plantel (3 columnas compactas en móvil, amplias en desktop) */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-4">
        <div className="retro-card-sm flex flex-col justify-between p-2 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
          <div className="hidden h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-sky-300 sm:flex">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-[9px] font-black uppercase text-slate-600 sm:text-[11px]">
              Plantel
            </div>
            <div className="font-score text-xl leading-none font-bold sm:text-2xl">
              {club.plantel.length}{' '}
              <span className="text-xs text-rose-600 sm:text-base">({lesionadosCount} les.)</span>
            </div>
          </div>
        </div>

        <div className="retro-card-sm flex flex-col justify-between p-2 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
          <div className="hidden h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300 sm:flex">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-[9px] font-black uppercase text-slate-600 sm:text-[11px]">
              Salarial Libre
            </div>
            <div
              className={`truncate font-score text-xl leading-none font-bold sm:text-2xl ${
                club.presupuestoSalarialDisponible >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {formatearPlataCorta(club.presupuestoSalarialDisponible)}/s
            </div>
          </div>
        </div>

        <div className="retro-card-sm flex flex-col justify-between p-2 sm:flex-row sm:items-center sm:gap-3 sm:p-4">
          <div className="hidden h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-emerald-300 sm:flex">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-[9px] font-black uppercase text-slate-600 sm:text-[11px]">
              Cotización
            </div>
            <div className="truncate font-score text-xl leading-none font-bold text-emerald-800 sm:text-2xl">
              {formatearPlataCorta(valorTotalPlantel)}
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de Goleadores del Equipo (Top 5) */}
      <section className="retro-card overflow-hidden">
        <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-3.5 py-2 text-white sm:px-4 sm:py-2.5">
          <h2 className="flex items-center gap-1.5 font-display text-xs font-black uppercase tracking-wider text-amber-300 sm:text-sm">
            <Target className="h-4 w-4 text-emerald-400" />
            Goleadores del Equipo (Top 5)
          </h2>
          <span className="border border-sky-400 bg-[#0b1528] px-2 py-0.5 font-display text-[9px] font-bold uppercase text-sky-200">
            Temporada actual
          </span>
        </div>

        {topGoleadores.length === 0 ? (
          <div className="bg-[#f6eed8] px-3.5 py-2.5 text-xs font-semibold text-slate-600">
            Todavía no hay goles convertidos en el torneo. Apenas mojen tus jugadores van a aparecer acá.
          </div>
        ) : (
          <div className="divide-y-2 divide-[#0b1528]/15 bg-[#f6eed8]">
            {topGoleadores.map((g, idx) => (
              <div
                key={g.id}
                className={`flex items-center justify-between gap-2 px-3 py-1.5 sm:px-4 sm:py-2 ${
                  idx === 0 ? 'bg-amber-100/80' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 border-[#0b1528] font-display text-xs font-black ${
                      idx === 0
                        ? 'bg-amber-400 text-[#0b1528]'
                        : 'bg-[#0f2143] text-amber-300'
                    }`}
                  >
                    {idx + 1}°
                  </span>
                  {g.posicion && (
                    <span
                      className={`shrink-0 border border-[#0b1528] px-1 py-0.2 font-display text-[9px] font-bold ${badgePosicion(
                        g.posicion
                      )}`}
                    >
                      {g.posicion}
                    </span>
                  )}
                  <span className="truncate font-display text-xs font-black text-[#0b1528] sm:text-sm">
                    {g.nombre}
                  </span>
                </div>
                <span className="shrink-0 border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-score text-lg leading-none font-bold text-amber-300 sm:text-xl">
                  ⚽ {g.goles}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Nómina Oficial (tarjetas ordenadas en móvil + tabla limpia en desktop) */}
      <section className="retro-card overflow-hidden">
        <div className="bg-navy-retro flex flex-col gap-2 border-b-3 border-[#0b1528] px-3 py-2.5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <h2 className="truncate font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
              Nómina Oficial — {club.nombre}
            </h2>
            <span className="shrink-0 border border-amber-300 bg-orange-600 px-2 py-0.5 font-display text-[10px] font-black uppercase text-white">
              {transferiblesCount}/3 en venta
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 sm:flex sm:flex-wrap">
            {FILTROS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltro(f)}
                className={`cursor-pointer border-2 border-[#0b1528] px-1.5 py-1 text-center font-display text-[10px] font-black uppercase transition-colors sm:px-2.5 sm:text-xs ${
                  filtro === f
                    ? 'bg-amber-400 text-[#0b1528]'
                    : 'bg-[#1c3b73] text-sky-100 hover:bg-[#274f96]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* VISTA CELULAR: Tarjetas organizadas en 2 bloques claros (Identidad/Físico arriba + Contrato/Plata/Vender abajo) */}
        <div className="space-y-2 bg-[#e8dcc0] p-2 md:hidden">
          {jugadores.map((j) => {
            const fisico = estiloEstadoFisico(j.estadoFisico);
            const contrato = formatearContratoRestante(
              j.aniosContrato,
              semanaCalendario,
              j.esPrestamo
            );
            return (
              <div
                key={j.id}
                className={`overflow-hidden border-2 border-[#0b1528] shadow-[2px_2px_0px_#0b1528] ${
                  j.estaLesionado
                    ? 'bg-rose-50'
                    : j.esTransferible
                      ? 'bg-orange-50'
                      : 'bg-[#fffdf7]'
                }`}
              >
                {/* Bloque superior: Posición, Nombre/Edad, Físico y Valoración */}
                <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`w-9 shrink-0 border-2 py-0.5 text-center font-display text-[10px] font-black ${badgePosicion(
                        j.posicion
                      )}`}
                    >
                      {j.posicion}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm font-black leading-tight text-[#0b1528]">
                        {j.nombre}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                        <span>{j.edad} años</span>
                        <span>•</span>
                        {j.estaSancionado ? (
                          <span className="inline-flex items-center gap-0.5 bg-amber-300 px-1 text-[#0b1528]">
                            <Ban className="h-2.5 w-2.5" /> Sanc. {j.semanasSancionado}s
                          </span>
                        ) : j.estaLesionado ? (
                          <span className="inline-flex items-center gap-0.5 bg-rose-600 px-1 text-white">
                            <Cross className="h-2.5 w-2.5" /> Les. {j.semanasLesionado}s
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <span className="inline-block h-2 w-10 overflow-hidden border border-[#0b1528] bg-zinc-200 align-middle">
                              <span
                                className={`block h-full ${fisico.claseBarra}`}
                                style={{ width: `${j.energia}%` }}
                              />
                            </span>
                            <span
                              className={
                                j.estadoFisico === 'ENTRE_ALGODONES'
                                  ? 'text-rose-700'
                                  : 'text-slate-700'
                              }
                            >
                              {j.estadoFisico === 'ENTRE_ALGODONES' && (
                                <AlertTriangle className="mr-0.5 inline h-2.5 w-2.5" />
                              )}
                              {j.energia}%
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="min-w-[40px] shrink-0 border-2 border-[#0b1528] bg-amber-300 px-1.5 py-1 text-center font-score text-xl leading-none font-bold text-[#0b1528]">
                    {j.valoracion.toFixed(1)}
                  </span>
                </div>

                {/* Bloque inferior: Contrato, Valor, Sueldo y Botón Vender bien separados */}
                <div className="flex items-center justify-between gap-2 border-t-2 border-[#0b1528]/15 bg-[#efe4c6] px-2.5 py-1.5">
                  <div className="grid flex-1 grid-cols-3 gap-1.5 text-left">
                    <div>
                      <div className="font-display text-[8px] font-black uppercase leading-none text-slate-600">
                        Contrato
                      </div>
                      <div
                        className={`mt-0.5 inline-block px-1 py-0.2 font-display text-[10px] font-black leading-tight ${
                          j.esPrestamo
                            ? 'bg-sky-300 text-[#0b1528]'
                            : contrato.porVencer
                              ? 'bg-rose-200 text-rose-950'
                              : 'text-[#0b1528]'
                        }`}
                      >
                        {contrato.texto}
                      </div>
                    </div>

                    <div>
                      <div className="font-display text-[8px] font-black uppercase leading-none text-slate-600">
                        Valor
                      </div>
                      <div className="mt-0.5 font-score text-base leading-none font-bold text-[#0b1528]">
                        {formatearPlataCorta(j.valorMercado)}
                      </div>
                    </div>

                    <div>
                      <div className="font-display text-[8px] font-black uppercase leading-none text-slate-600">
                        Sueldo
                      </div>
                      <div className="mt-0.5 font-score text-base leading-none font-bold text-rose-700">
                        {formatearPlataCorta(j.salarioSemanal)}/s
                      </div>
                    </div>
                  </div>

                  {!j.esPrestamo ? (
                    <button
                      type="button"
                      disabled={!j.esTransferible && transferiblesCount >= 3}
                      onClick={() => {
                        soundEngine.playClick();
                        onToggleTransferible(j.id);
                      }}
                      title="Podés marcar hasta 3 jugadores como transferibles a la vez"
                      className={`inline-flex shrink-0 items-center gap-1 border-2 border-[#0b1528] px-2.5 py-1.5 font-display text-[10px] font-black uppercase ${
                        j.esTransferible
                          ? 'cursor-pointer bg-orange-500 text-white shadow-[2px_2px_0px_#0b1528]'
                          : transferiblesCount >= 3
                            ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                            : 'cursor-pointer bg-white text-[#0b1528] hover:bg-amber-200'
                      }`}
                    >
                      <Tag className="h-3 w-3" />
                      {j.esTransferible ? 'En venta' : 'Vender'}
                    </button>
                  ) : (
                    <span className="shrink-0 border border-[#0b1528] bg-sky-200 px-2 py-1 font-display text-[9px] font-black uppercase text-[#0f2143]">
                      Préstamo
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* VISTA DESKTOP: Tabla limpia y compacta (sin columna Rol) */}
        <div className="hidden md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[#0b1528] bg-amber-200 font-display text-xs uppercase text-[#0b1528]">
                <th className="px-3 py-2.5">Pos</th>
                <th className="px-3 py-2.5">Jugador</th>
                <th className="px-2 py-2.5 text-center">Edad</th>
                <th className="px-2 py-2.5 text-center">Val.</th>
                <th className="px-2 py-2.5 text-center">Contrato</th>
                <th className="px-3 py-2.5">Estado Físico / Médico</th>
                <th className="px-3 py-2.5 text-right">Valor Mercado</th>
                <th className="px-3 py-2.5 text-right">Salario Sem.</th>
                <th className="px-2 py-2.5 text-center">Mercado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {jugadores.map((j) => {
                const fisico = estiloEstadoFisico(j.estadoFisico);
                const contrato = formatearContratoRestante(
                  j.aniosContrato,
                  semanaCalendario,
                  j.esPrestamo
                );

                return (
                  <tr
                    key={j.id}
                    className={`transition-colors hover:bg-amber-100/70 ${
                      j.estaLesionado ? 'bg-rose-100/70' : ''
                    }`}
                  >
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block w-10 border-2 py-0.5 text-center font-display text-xs font-bold ${badgePosicion(
                          j.posicion
                        )}`}
                      >
                        {j.posicion}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-display font-bold text-[#0b1528]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{j.nombre}</span>
                        {j.esPrestamo && (
                          <span
                            title={`A préstamo desde ${j.clubPropietarioNombre ?? 'otro club'}`}
                            className="border border-[#0b1528] bg-sky-300 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528]"
                          >
                            PRÉSTAMO
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2 text-center font-semibold text-slate-700">
                      {j.edad}
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span className="inline-block min-w-[42px] border-2 border-[#0b1528] bg-amber-300 px-1.5 py-0.5 font-score text-xl leading-none font-bold text-[#0b1528]">
                        {j.valoracion.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-center">
                      <span
                        className={`inline-block whitespace-nowrap border border-[#0b1528] px-1.5 py-0.5 font-display text-[11px] font-bold uppercase ${
                          j.esPrestamo
                            ? 'bg-sky-200 text-[#0b1528]'
                            : contrato.porVencer
                              ? 'bg-rose-200 text-rose-950'
                              : 'bg-white text-slate-800'
                        }`}
                      >
                        {contrato.texto}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      {j.estaSancionado ? (
                        <span className="inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-amber-400 px-2 py-0.5 font-display text-xs font-black uppercase text-[#0b1528]">
                          <Ban className="h-3 w-3" />
                          Sancionado ({j.semanasSancionado} sem)
                        </span>
                      ) : j.estaLesionado ? (
                        <span className="inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-rose-600 px-2 py-0.5 font-display text-xs font-bold uppercase text-white">
                          <Cross className="h-3 w-3" />
                          Lesionado ({j.semanasLesionado} sem)
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-16 overflow-hidden border-2 border-[#0b1528] bg-zinc-200">
                            <div
                              className={`h-full ${fisico.claseBarra}`}
                              style={{ width: `${j.energia}%` }}
                            />
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-display text-[11px] font-bold uppercase ${fisico.claseBadge}`}
                          >
                            {j.estadoFisico === 'ENTRE_ALGODONES' && (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {j.energia}% {fisico.etiqueta}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-score text-lg font-bold text-[#0b1528]">
                      {formatearPlata(j.valorMercado)}
                    </td>
                    <td className="px-3 py-2 text-right font-score text-lg font-bold text-rose-700">
                      {formatearPlata(j.salarioSemanal)}
                    </td>
                    <td className="px-2 py-2 text-center">
                      {j.esPrestamo ? (
                        <span className="text-[10px] font-bold uppercase text-slate-400">—</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!j.esTransferible && transferiblesCount >= 3}
                          onClick={() => {
                            soundEngine.playClick();
                            onToggleTransferible(j.id);
                          }}
                          title="Podés marcar hasta 3 jugadores como transferibles a la vez"
                          className={`inline-flex items-center gap-1 border-2 border-[#0b1528] px-2 py-0.5 font-display text-[10px] font-black uppercase transition-colors ${
                            j.esTransferible
                              ? 'cursor-pointer bg-orange-500 text-white'
                              : transferiblesCount >= 3
                                ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                                : 'cursor-pointer bg-white text-slate-700 hover:bg-amber-200'
                          }`}
                        >
                          <Tag className="h-3 w-3" />
                          {j.esTransferible ? 'Transferible' : 'Vender'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
