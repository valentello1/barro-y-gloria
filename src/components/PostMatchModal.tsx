import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  Award,
  HeartPulse,
  Newspaper,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { Club, type EquipoLibertadores, type ResumenFechaUsuario } from '../models';
import { ClubCrest } from './ClubCrest';
import { formatearPlata } from './uiHelpers';

interface PostMatchModalProps {
  resumen: ResumenFechaUsuario;
  clubes: Club[];
  clubUsuarioId: string;
  equiposExtras?: Record<string, EquipoLibertadores>;
  onCerrar: () => void;
}

function apellidoCorto(nombre: string): string {
  const p = nombre.trim().split(' ');
  return p.length > 1 ? p[p.length - 1] : nombre;
}

export const PostMatchModal: React.FC<PostMatchModalProps> = ({
  resumen,
  clubes,
  clubUsuarioId,
  equiposExtras,
  onCerrar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const mapaClubes = new Map(clubes.map((c) => [c.id, c]));
  const local = mapaClubes.get(resumen.partido.localId) ?? equiposExtras?.[resumen.partido.localId];
  const visitante =
    mapaClubes.get(resumen.partido.visitanteId) ?? equiposExtras?.[resumen.partido.visitanteId];
  if (!local || !visitante) return null;
  const gl = resumen.partido.golesLocal ?? 0;
  const gv = resumen.partido.golesVisitante ?? 0;
  const pl = resumen.partido.penalesLocal;
  const pv = resumen.partido.penalesVisitante;
  const huboPenales = pl !== undefined && pv !== undefined;

  const golesPropios = resumen.esLocal ? gl : gv;
  const golesRival = resumen.esLocal ? gv : gl;
  const ganoPorPenales = huboPenales && (resumen.esLocal ? pl > pv : pv > pl);
  const perdioPorPenales = huboPenales && (resumen.esLocal ? pl < pv : pv < pl);

  const esLibertadores = resumen.partido.id.startsWith('LIB_');
  const esCopaArgentina = resumen.partido.id.startsWith('COPA_');
  const esPrimera = !esLibertadores && !esCopaArgentina && resumen.partido.categoria === 'PRIMERA';

  let titularDiario = esLibertadores
    ? 'EMPATE COPERO EN LIBERTADORES'
    : esCopaArgentina
      ? 'EMPATE EN COPA ARGENTINA'
      : esPrimera
        ? 'EMPATE TRABADO EN PRIMERA'
        : 'EMPATE TRABADO EN EL ASCENSO';
  let colorTitular = 'bg-amber-300 text-zinc-950';
  if (golesPropios > golesRival || ganoPorPenales) {
    if (esLibertadores) {
      titularDiario = ganoPorPenales
        ? '¡HAZAÑA CONTINENTAL POR PENALES!'
        : resumen.esLocal
          ? '¡NOCHE DE COPA Y TRIUNFO EN CASA!'
          : '¡BATACAZO HISTÓRICO EN AMÉRICA!';
    } else if (esCopaArgentina) {
      titularDiario = ganoPorPenales
        ? '¡PASE DE RONDA EN LOS PENALES!'
        : '¡TRIUNFO Y CLASIFICACIÓN EN COPA!';
    } else {
      titularDiario = ganoPorPenales
        ? '¡INFARTO Y TRIUNFO POR PENALES!'
        : resumen.esLocal
          ? '¡FIESTA EN CASA Y TRIUNFO CLAVE!'
          : '¡GOLPAZO DE VISITANTE!';
    }
    colorTitular = 'bg-emerald-400 text-zinc-950';
  } else if (golesPropios < golesRival || perdioPorPenales) {
    if (esLibertadores) {
      titularDiario = perdioPorPenales
        ? 'ELIMINACIÓN EN PENALES DE LIBERTADORES'
        : 'DURA CAÍDA EN COPA LIBERTADORES';
    } else if (esCopaArgentina) {
      titularDiario = perdioPorPenales
        ? 'AFUERA DE LA COPA EN LOS PENALES'
        : 'ELIMINACIÓN EN COPA ARGENTINA';
    } else {
      titularDiario = perdioPorPenales
        ? 'ELIMINACIÓN EN LOS PENALES'
        : resumen.esLocal
          ? 'DURA CAÍDA DE LOCAL'
          : 'TROPIEZO FUERA DE CASA';
    }
    colorTitular = 'bg-rose-500 text-white';
  }

  const golesLocales = (resumen.partido.goleadores ?? []).filter(
    (g) => g.clubId === local.id
  );
  const golesVisitantes = (resumen.partido.goleadores ?? []).filter(
    (g) => g.clubId === visitante.id
  );

  const clubFigura = resumen.partido.figura
    ? mapaClubes.get(resumen.partido.figura.clubId)
    : undefined;

  const { balance } = resumen;
  const saldoPositivo = balance.saldoNeto >= 0;

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-2 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative max-h-[96dvh] w-full max-w-3xl overflow-y-auto border-4 border-zinc-950 shadow-[8px_8px_0px_#18181b]">
        {/* Cabecera compacta estilo Diario Deportivo Retro */}
        <div className="border-b-3 border-zinc-950 bg-zinc-950 px-3 py-1.5 text-white sm:px-5 sm:py-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Newspaper className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="truncate font-arcade text-[8px] tracking-wider text-amber-300 sm:text-xs">
                DIARIO BARRO Y GLORIA
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="border border-amber-300 px-1.5 py-0.5 font-display text-[9px] font-bold uppercase text-amber-300 sm:border-2 sm:px-2 sm:text-xs">
                {resumen.partido.etiquetaInstancia
                  ? resumen.partido.etiquetaInstancia
                  : `FECHA ${resumen.fecha}`}
              </span>
              <button
                type="button"
                onClick={onCerrar}
                className="cursor-pointer border-2 border-white bg-zinc-800 p-0.5 text-white hover:bg-rose-600 sm:p-1"
                aria-label="Cerrar diario"
              >
                <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Titular principal de tapa */}
        <div className={`border-b-3 border-zinc-950 px-3 py-1.5 text-center sm:px-5 sm:py-2.5 ${colorTitular}`}>
          <h2 className="font-display text-base font-black uppercase tracking-tight sm:text-2xl">
            {titularDiario}
          </h2>
        </div>

        <div className="space-y-2.5 p-2.5 sm:space-y-4 sm:p-5">
          {/* BLOQUE 1: Resultado final (siempre horizontal, nunca se apilan los números) y goleadores */}
          <section className="retro-card-sm bg-[#fffdf7] p-2.5 sm:p-4">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center sm:gap-3">
              {/* Local */}
              <div className="flex min-w-0 flex-col items-center gap-0.5 sm:gap-1">
                <div className="scale-80 sm:scale-100">
                  <ClubCrest
                    sigla={local.sigla}
                    colorPrimario={local.colorPrimario}
                    colorSecundario={local.colorSecundario}
                    patron={local.patronEscudo}
                    escudoUrl={local.escudoUrl}
                    size={48}
                  />
                </div>
                <span className="w-full truncate font-display text-xs font-black uppercase leading-tight sm:text-base">
                  {local.nombre}
                </span>
                <span className="font-display text-[8px] font-bold uppercase text-zinc-500 sm:text-[10px]">
                  LOCAL {local.id === clubUsuarioId ? '(VOS)' : ''}
                </span>
              </div>

              {/* Marcador LED horizontal garantizado */}
              <div className="flex shrink-0 flex-col items-center">
                <div className="flex items-center justify-center whitespace-nowrap border-3 border-zinc-950 bg-zinc-950 px-3 py-1.5 font-score text-4xl leading-none font-bold tracking-wider text-amber-300 shadow-[3px_3px_0px_#d97706] sm:px-5 sm:py-2 sm:text-5xl">
                  <span>{gl}</span>
                  <span className="mx-1.5 text-amber-500">-</span>
                  <span>{gv}</span>
                </div>
                {huboPenales && (
                  <span className="mt-1 whitespace-nowrap border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-display text-[10px] font-black uppercase text-[#0b1528] sm:text-xs">
                    PEN: {pl} - {pv}
                  </span>
                )}
                <span className="mt-1 font-arcade text-[7px] uppercase text-zinc-500 sm:text-[8px]">
                  FINAL
                </span>
              </div>

              {/* Visitante */}
              <div className="flex min-w-0 flex-col items-center gap-0.5 sm:gap-1">
                <div className="scale-80 sm:scale-100">
                  <ClubCrest
                    sigla={visitante.sigla}
                    colorPrimario={visitante.colorPrimario}
                    colorSecundario={visitante.colorSecundario}
                    patron={visitante.patronEscudo}
                    escudoUrl={visitante.escudoUrl}
                    size={48}
                  />
                </div>
                <span className="w-full truncate font-display text-xs font-black uppercase leading-tight sm:text-base">
                  {visitante.nombre}
                </span>
                <span className="font-display text-[8px] font-bold uppercase text-zinc-500 sm:text-[10px]">
                  VISITA {visitante.id === clubUsuarioId ? '(VOS)' : ''}
                </span>
              </div>
            </div>

            {/* Goleadores compactos */}
            {(golesLocales.length > 0 || golesVisitantes.length > 0) && (
              <div className="mt-2 grid grid-cols-2 gap-3 border-t border-dashed border-zinc-300 pt-1.5 text-[10px] sm:mt-3 sm:pt-2.5 sm:text-xs">
                <div className="space-y-0.5 text-right">
                  {golesLocales.map((g, i) => (
                    <div key={`${g.jugadorId}-${i}`} className="truncate font-semibold text-zinc-800">
                      ⚽ {apellidoCorto(g.jugadorNombre)}{' '}
                      <span className="font-score text-sm font-bold text-zinc-600">
                        {g.minuto}&apos;
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-0.5 text-left">
                  {golesVisitantes.map((g, i) => (
                    <div key={`${g.jugadorId}-${i}`} className="truncate font-semibold text-zinc-800">
                      <span className="font-score text-sm font-bold text-zinc-600">
                        {g.minuto}&apos;
                      </span>{' '}
                      {apellidoCorto(g.jugadorNombre)} ⚽
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* BLOQUES 2 Y 3: En Libertadores mostramos resumen continental limpio; en el resto Figura + Parte Médico */}
          {esLibertadores ? (
            <section className="retro-card-sm bg-[#2c1f06] p-3 text-white sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-amber-300/40 pb-1.5">
                <span className="font-display text-[10px] font-black uppercase tracking-wider text-amber-300 sm:text-xs">
                  🌎 Copa CONMEBOL Libertadores
                </span>
                <span className="border border-amber-300 bg-[#0b1528] px-2 py-0.5 font-display text-[10px] font-black uppercase text-amber-200">
                  {resumen.partido.etiquetaInstancia?.replace('Libertadores • ', '') ?? 'Fase Continental'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="border-2 border-amber-300/50 bg-[#0b1528]/80 p-2.5">
                  <div className="font-display text-[9px] font-bold uppercase text-sky-300 sm:text-[10px]">
                    Resultado Deportivo
                  </div>
                  <div className="mt-0.5 font-display text-sm font-black uppercase text-amber-300 sm:text-base">
                    {resumen.partido.etiquetaInstancia?.includes('Grupo')
                      ? golesPropios > golesRival
                        ? '+3 PUNTOS EN EL GRUPO'
                        : golesPropios === golesRival
                          ? '+1 PUNTO EN EL GRUPO'
                          : 'SIN PUNTOS ESTA FECHA'
                      : resumen.partido.etiquetaInstancia?.includes('(Ida)')
                        ? golesPropios > golesRival
                          ? 'VENTAJA EN LA IDA (FALTA LA VUELTA)'
                          : golesPropios === golesRival
                            ? 'SERIE EMPATADA PARA LA VUELTA'
                            : 'DESVENTAJA EN LA IDA (SE DEFINE EN LA VUELTA)'
                        : balance.recaudacionEntradas > 0 || ganoPorPenales
                          ? '¡AVANZASTE DE RONDA EN EL GLOBAL!'
                          : 'ELIMINADO EN EL GLOBAL'}
                  </div>
                </div>

                <div className="border-2 border-emerald-400/60 bg-[#0b1528]/80 p-2.5">
                  <div className="font-display text-[9px] font-bold uppercase text-emerald-300 sm:text-[10px]">
                    Premio CONMEBOL
                  </div>
                  <div className="mt-0.5 font-score text-2xl leading-none font-bold text-emerald-400 sm:text-3xl">
                    {balance.recaudacionEntradas > 0
                      ? `+${formatearPlata(balance.recaudacionEntradas)}`
                      : '$0'}
                  </div>
                </div>
              </div>
            </section>
          ) : (
          <div className="grid grid-cols-2 gap-2 sm:gap-4">
            {/* BLOQUE 2: Figura del partido */}
            <section className="retro-card-sm flex flex-col justify-between bg-[#fffdf7] p-2 sm:p-3.5">
              <div>
                <div className="mb-1.5 flex items-center gap-1 border-b border-zinc-950 pb-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-zinc-500 sm:mb-2 sm:border-b-2 sm:text-xs">
                  <Award className="h-3 w-3 shrink-0 text-amber-600 sm:h-4 sm:w-4" />
                  Figura
                </div>

                {resumen.partido.figura && (
                  <div className="flex items-center justify-between gap-1.5 border-2 border-zinc-950 bg-amber-100 p-1.5 sm:p-2.5">
                    <div className="min-w-0">
                      <div className="truncate font-display text-xs font-black text-zinc-950 sm:text-base">
                        {resumen.partido.figura.jugadorNombre}
                      </div>
                      <div className="truncate font-display text-[9px] font-bold uppercase text-zinc-600 sm:text-xs">
                        {clubFigura?.sigla ?? ''}
                      </div>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center border-2 border-zinc-950 bg-zinc-950 text-amber-300 sm:h-12 sm:w-12">
                      <span className="font-score text-xl leading-none font-bold sm:text-2xl">
                        {resumen.partido.figura.puntaje.toFixed(1)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {resumen.progresiones.length > 0 && (
                <div className="mt-1.5 space-y-0.5 border-t border-dashed border-zinc-300 pt-1">
                  {resumen.progresiones.slice(0, 2).map((pr, idx) => (
                    <div
                      key={`${pr.jugadorNombre}-${idx}`}
                      className="flex items-center justify-between gap-1 text-[10px] font-semibold sm:text-xs"
                    >
                      <span className="truncate">{apellidoCorto(pr.jugadorNombre)}</span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-0.5 font-display font-bold ${
                          pr.delta > 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {pr.delta > 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {pr.delta > 0 ? `+${pr.delta.toFixed(1)}` : pr.delta.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* BLOQUE 3: Parte Médico */}
            <section className="retro-card-sm bg-[#fffdf7] p-2 sm:p-3.5">
              <div className="mb-1.5 flex items-center gap-1 border-b border-zinc-950 pb-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-zinc-500 sm:mb-2 sm:border-b-2 sm:text-xs">
                <HeartPulse className="h-3 w-3 shrink-0 text-rose-600 sm:h-4 sm:w-4" />
                Parte Médico
              </div>

              {resumen.eventosMedicos.length === 0 ? (
                <div className="flex items-center gap-1.5 border border-dashed border-emerald-400 bg-emerald-50 p-1.5 text-emerald-900 sm:border-2 sm:p-2.5">
                  <Activity className="h-4 w-4 shrink-0" />
                  <p className="text-[10px] font-semibold leading-tight sm:text-xs">
                    Sin bajas nuevas. Plantel sano.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {resumen.eventosMedicos.slice(0, 3).map((ev, i) => (
                    <div
                      key={`${ev.jugadorId}-${i}`}
                      className={`border border-zinc-950 p-1 text-[10px] sm:border-2 sm:p-2 sm:text-xs ${
                        ev.tipo === 'NUEVA_LESION'
                          ? 'bg-rose-100 text-rose-950'
                          : 'bg-emerald-100 text-emerald-950'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-display font-bold uppercase">
                        <span className="truncate">{apellidoCorto(ev.jugadorNombre)}</span>
                        <span
                          className={`shrink-0 px-1 py-0.2 text-[8px] sm:text-[10px] ${
                            ev.tipo === 'NUEVA_LESION'
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {ev.tipo === 'NUEVA_LESION' ? `-${ev.semanas}s` : 'ALTA'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
          )}

          {/* BLOQUE 4: Balance Económico compacto en 1 vista */}
          <section className="retro-card-sm bg-[#fffdf7] p-2.5 sm:p-4">
            <div className="mb-1.5 flex items-center justify-between border-b border-zinc-950 pb-0.5 sm:mb-2 sm:border-b-2">
              <span className="flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-wider text-zinc-500 sm:text-xs">
                <Wallet className="h-3.5 w-3.5 text-emerald-700" />
                Balance de la Fecha
              </span>
              <span className="border border-zinc-950 bg-zinc-100 px-1.5 py-0.2 font-display text-[9px] font-bold uppercase text-zinc-700">
                {balance.esLocal
                  ? `LOCAL (${balance.espectadoresEstimados.toLocaleString('es-AR')} esp.)`
                  : 'VISITANTE'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] sm:text-sm">
              {balance.esLocal ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-700">Entradas</span>
                    <span className="font-score text-base font-bold text-emerald-700 sm:text-lg">
                      +{formatearPlata(balance.recaudacionEntradas)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-700">Operativo</span>
                    <span className="font-score text-base font-bold text-rose-700 sm:text-lg">
                      -{formatearPlata(balance.operativoPolicial)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-700">Viaje</span>
                  <span className="font-score text-base font-bold text-rose-700 sm:text-lg">
                    -{formatearPlata(balance.costoViaje)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="font-semibold text-zinc-700">Sueldos</span>
                <span className="font-score text-base font-bold text-rose-700 sm:text-lg">
                  -{formatearPlata(balance.masaSalarial)}
                </span>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 border-t-2 border-zinc-950 pt-1.5 sm:pt-2">
              <div>
                <div className="font-display text-[9px] font-bold uppercase text-zinc-500 sm:text-xs">
                  Saldo Neto
                </div>
                <div
                  className={`font-score text-2xl leading-none font-bold sm:text-3xl ${
                    saldoPositivo ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {saldoPositivo ? '+' : ''}
                  {formatearPlata(balance.saldoNeto)}
                </div>
              </div>

              <div className="border-2 border-zinc-950 bg-zinc-950 px-3 py-1 text-right text-white sm:px-4 sm:py-1.5">
                <div className="font-display text-[8px] font-bold uppercase text-zinc-400 sm:text-[10px]">
                  Fichajes
                </div>
                <div className="font-score text-xl leading-none font-bold text-amber-300 sm:text-2xl">
                  {formatearPlata(balance.presupuestoNuevo)}
                </div>
              </div>
            </div>
          </section>

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-2.5 font-display text-xs font-black uppercase tracking-wider text-zinc-950 sm:py-3 sm:text-base"
          >
            VOLVER AL VESTUARIO
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
