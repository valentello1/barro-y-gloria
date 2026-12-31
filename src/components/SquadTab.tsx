import React, { useState } from 'react';
import { AlertTriangle, Ban, Cross, Users, Wallet } from 'lucide-react';
import { Club, type Posicion } from '../models';
import { badgePosicion, estiloEstadoFisico, formatearPlata } from './uiHelpers';

interface SquadTabProps {
  club: Club;
  titularesIds: string[];
}

const FILTROS: ('TODOS' | Posicion)[] = ['TODOS', 'ARQ', 'DEF', 'MED', 'DEL'];

function formatearPlataCorta(monto: number): string {
  const abs = Math.abs(monto);
  if (abs >= 1_000_000) return `$${(monto / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${Math.round(monto / 1_000)}k`;
  return `$${monto}`;
}

export const SquadTab: React.FC<SquadTabProps> = ({ club }) => {
  const [filtro, setFiltro] = useState<'TODOS' | Posicion>('TODOS');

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
    <div className="animate-fade-up space-y-4 sm:space-y-5">
      {/* Tarjetas resumen del plantel */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="retro-card-sm flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-sky-300">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-[11px] font-bold uppercase text-slate-600">
              Plantel Profesional
            </div>
            <div className="font-score text-2xl leading-none font-bold">
              {club.plantel.length} Jugadores{' '}
              <span className="text-base text-rose-600">({lesionadosCount} les.)</span>
            </div>
          </div>
        </div>

        <div className="retro-card-sm flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300">
            <Wallet className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-[11px] font-bold uppercase text-slate-600">
              Salarial (Tope {formatearPlata(club.presupuestoSalarial)})
            </div>
            <div className="font-score text-xl leading-none font-bold text-[#0b1528] sm:text-2xl">
              {formatearPlata(club.masaSalarialSemanal)}{' '}
              <span
                className={`text-base ${
                  club.presupuestoSalarialDisponible >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                (Libre: {formatearPlata(club.presupuestoSalarialDisponible)})
              </span>
            </div>
          </div>
        </div>

        <div className="retro-card-sm flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-emerald-300">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-[11px] font-bold uppercase text-slate-600">
              Cotización del Plantel
            </div>
            <div className="font-score text-2xl leading-none font-bold text-emerald-800">
              {formatearPlata(valorTotalPlantel)}
            </div>
          </div>
        </div>
      </div>

      {/* Nómina Oficial (sin scroll horizontal en móvil + tabla limpia en desktop) */}
      <section className="retro-card overflow-hidden">
        <div className="bg-navy-retro flex flex-wrap items-center justify-between gap-2.5 border-b-3 border-[#0b1528] px-3.5 py-3 text-white sm:px-4">
          <h2 className="font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
            Nómina Oficial — {club.nombre}
          </h2>
          <div className="flex flex-wrap gap-1">
            {FILTROS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFiltro(f)}
                className={`cursor-pointer border-2 border-[#0b1528] px-2 py-0.5 font-display text-[11px] font-bold uppercase transition-colors sm:px-2.5 sm:py-1 sm:text-xs ${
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

        {/* VISTA CELULAR: Tarjetas compactas sin scroll lateral */}
        <div className="divide-y-2 divide-[#0b1528]/15 md:hidden">
          {jugadores.map((j) => {
            const fisico = estiloEstadoFisico(j.estadoFisico);
            return (
              <div
                key={j.id}
                className={`px-3 py-2.5 ${j.estaLesionado ? 'bg-rose-100/80' : 'bg-[#f6eed8]'}`}
              >
                {/* Fila 1: Posición, Nombre, Edad, Valoración */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`w-9 shrink-0 border-2 py-0.5 text-center font-display text-[10px] font-bold ${badgePosicion(
                        j.posicion
                      )}`}
                    >
                      {j.posicion}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="truncate font-display text-sm font-black leading-tight text-[#0b1528]">
                          {j.nombre}
                        </span>
                        {j.esPrestamo && (
                          <span className="border border-[#0b1528] bg-sky-300 px-1 font-display text-[8px] font-black uppercase text-[#0b1528]">
                            PRÉST.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600">{j.edad}a</span>
                    <span className="min-w-[38px] border-2 border-[#0b1528] bg-amber-300 px-1.5 py-0.5 text-center font-score text-lg leading-none font-bold text-[#0b1528]">
                      {j.valoracion.toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* Fila 2: Estado físico/médico + Valor y Salario compactos */}
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5">
                    {j.estaSancionado ? (
                      <span className="inline-flex items-center gap-1 border border-[#0b1528] bg-amber-400 px-1.5 py-0.5 font-display text-[10px] font-black uppercase text-[#0b1528]">
                        <Ban className="h-2.5 w-2.5" />
                        Sanc. {j.semanasSancionado}s
                      </span>
                    ) : j.estaLesionado ? (
                      <span className="inline-flex items-center gap-1 border border-[#0b1528] bg-rose-600 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-white">
                        <Cross className="h-2.5 w-2.5" />
                        Les. {j.semanasLesionado}s
                      </span>
                    ) : (
                      <>
                        <div className="h-2.5 w-12 overflow-hidden border border-[#0b1528] bg-zinc-200">
                          <div
                            className={`h-full ${fisico.claseBarra}`}
                            style={{ width: `${j.energia}%` }}
                          />
                        </div>
                        <span
                          className={`inline-flex items-center gap-0.5 border px-1 py-0.2 font-display text-[10px] font-bold uppercase ${fisico.claseBadge}`}
                        >
                          {j.estadoFisico === 'ENTRE_ALGODONES' && (
                            <AlertTriangle className="h-2.5 w-2.5" />
                          )}
                          {j.energia}%
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 font-score text-base leading-none font-bold">
                    <span className="text-slate-800">{formatearPlataCorta(j.valorMercado)}</span>
                    <span className="text-rose-700">{formatearPlataCorta(j.salarioSemanal)}/s</span>
                  </div>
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
                <th className="px-3 py-2.5">Estado Físico / Médico</th>
                <th className="px-3 py-2.5 text-right">Valor Mercado</th>
                <th className="px-3 py-2.5 text-right">Salario Sem.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              {jugadores.map((j) => {
                const fisico = estiloEstadoFisico(j.estadoFisico);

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
