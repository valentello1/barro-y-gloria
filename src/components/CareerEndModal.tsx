import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Award, Flame, Newspaper, RotateCcw, Trophy, User } from 'lucide-react';
import { MAX_TEMPORADAS_CARRERA, type RegistroTemporadaDT } from '../models';
import { nombreCategoria } from '../engine';

interface CareerEndModalProps {
  nombreDT: string;
  fotoDT?: string;
  historial: RegistroTemporadaDT[];
  partidosGanados: number;
  partidosEmpatados: number;
  partidosPerdidos: number;
  onNuevaPartida: () => void;
}

export const CareerEndModal: React.FC<CareerEndModalProps> = ({
  nombreDT,
  fotoDT,
  historial,
  partidosGanados,
  partidosEmpatados,
  partidosPerdidos,
  onNuevaPartida,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const titulos =
    historial.filter((h) => h.campeon).length +
    historial.filter((h) => h.copaArgentina).length +
    historial.filter((h) => h.libertadores).length;
  const ascensos = historial.filter((h) => h.ascendio).length;
  const descensos = historial.filter((h) => h.descendio).length;
  const despidos = historial.filter((h) => h.despedido).length;
  const clubesUnicos = [...new Set(historial.map((h) => h.clubNombre))];

  let apodoLeyenda = 'SOBREVIVIENTE DEL BARRO';
  if (titulos >= 3 || (titulos >= 2 && ascensos >= 2)) {
    apodoLeyenda = 'LEYENDA INMORTAL DEL FÚTBOL ARGENTINO';
  } else if (titulos >= 1 || ascensos >= 2) {
    apodoLeyenda = 'PRÓCER DE BARRO Y GLORIA';
  } else if (ascensos >= 1) {
    apodoLeyenda = 'TÉCNICO CON MÍSTICA DE ASCENSO';
  } else if (despidos >= 3) {
    apodoLeyenda = 'TROTA-BANCOS INCANSABLE';
  }

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-2.5 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        <div className="trapo-ascenso h-2.5 w-full border-b-3 border-[#0b1528]" />

        {/* Cabecera */}
        <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-2.5 text-white sm:px-5">
          <span className="inline-flex items-center gap-2 font-arcade text-[8px] text-amber-300 sm:text-[10px]">
            <Newspaper className="h-4 w-4" />
            FIN DE CARRERA • {MAX_TEMPORADAS_CARRERA} TEMPORADAS COMPLETADAS
          </span>
          <Trophy className="h-5 w-5 text-amber-300" />
        </div>

        {/* Hero del DT */}
        <div className="flex flex-col items-center gap-3 border-b-4 border-[#0b1528] bg-amber-300 px-4 py-3 text-center text-[#0b1528] sm:flex-row sm:px-6 sm:text-left">
          {fotoDT ? (
            <img
              src={fotoDT}
              alt={nombreDT}
              className="h-16 w-16 shrink-0 border-3 border-[#0b1528] object-cover shadow-[4px_4px_0px_#0b1528]"
              style={{ imageRendering: 'pixelated' }}
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center border-3 border-[#0b1528] bg-[#0f2143] text-amber-300">
              <User className="h-8 w-8" />
            </div>
          )}
          <div className="min-w-0">
            <span className="inline-block border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
              {apodoLeyenda}
            </span>
            <h2 className="mt-1 font-display text-2xl font-black uppercase leading-none sm:text-3xl">
              {nombreDT}
            </h2>
            <p className="mt-0.5 text-xs font-bold text-[#0f2143]">
              Clubes dirigidos ({clubesUnicos.length}): {clubesUnicos.join(', ') || '—'}
            </p>
          </div>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:p-5">
          {/* Estadísticas globales de carrera */}
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="font-display text-[9px] font-bold uppercase text-slate-600">
                Títulos
              </div>
              <div className="font-score text-3xl leading-none font-bold text-amber-600">
                {titulos}
              </div>
            </div>
            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="font-display text-[9px] font-bold uppercase text-slate-600">
                Ascensos
              </div>
              <div className="font-score text-3xl leading-none font-bold text-emerald-700">
                {ascensos}
              </div>
            </div>
            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="font-display text-[9px] font-bold uppercase text-slate-600">
                Descensos
              </div>
              <div className="font-score text-3xl leading-none font-bold text-rose-700">
                {descensos}
              </div>
            </div>
            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="font-display text-[9px] font-bold uppercase text-slate-600">
                Despidos
              </div>
              <div className="font-score text-3xl leading-none font-bold text-slate-800">
                {despidos}
              </div>
            </div>
            <div className="col-span-2 border-2 border-[#0b1528] bg-[#0f2143] p-2 text-white sm:col-span-1">
              <div className="font-display text-[9px] font-bold uppercase text-sky-300">
                Partidos (G-E-P)
              </div>
              <div className="font-score text-2xl leading-none font-bold text-amber-300">
                {partidosGanados}-{partidosEmpatados}-{partidosPerdidos}
              </div>
            </div>
          </div>

          {/* Línea de tiempo completa de las 10 temporadas */}
          <section className="border-2 border-[#0b1528] bg-[#fffdf7] p-3">
            <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
              <Award className="h-4 w-4 text-amber-600" />
              Trayectoria Completa del DT
            </div>

            <div className="space-y-1.5">
              {historial.map((reg, idx) => (
                <div
                  key={`${reg.temporada}-${reg.etiquetaTorneo}-${reg.clubId}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 border border-[#0b1528]/30 bg-[#f6eed8] px-2.5 py-1.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 bg-[#0f2143] px-1.5 py-0.5 font-display text-[10px] font-black uppercase text-amber-300">
                      {reg.etiquetaTorneo}
                    </span>
                    <span className="truncate font-display font-black text-[#0b1528]">
                      {reg.clubNombre}
                    </span>
                    <span className="hidden text-[10px] font-bold text-slate-600 sm:inline">
                      ({nombreCategoria(reg.categoria)} • {reg.posicionFinal}°)
                    </span>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    {reg.campeon && (
                      <span className="border border-[#0b1528] bg-amber-400 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528]">
                        🏆 CAMPEÓN
                      </span>
                    )}
                    {reg.copaArgentina && (
                      <span className="border border-[#0b1528] bg-sky-400 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528]">
                        🏆 COPA ARG.
                      </span>
                    )}
                    {reg.libertadores && (
                      <span className="border border-[#0b1528] bg-amber-300 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528]">
                        🏆 LIBERTADORES
                      </span>
                    )}
                    {reg.ascendio && (
                      <span className="border border-[#0b1528] bg-emerald-400 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528]">
                        ⬆ ASCENSO
                      </span>
                    )}
                    {reg.descendio && (
                      <span className="border border-[#0b1528] bg-rose-600 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-white">
                        ⬇ DESCENSO
                      </span>
                    )}
                    {reg.despedido && (
                      <span className="inline-flex items-center gap-0.5 border border-[#0b1528] bg-rose-700 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-white">
                        <Flame className="h-2.5 w-2.5" /> DESPEDIDO
                      </span>
                    )}
                    {!reg.campeon && !reg.ascendio && !reg.descendio && !reg.despedido && (
                      <span className="font-display text-[10px] font-bold text-slate-600">
                        {reg.posicionFinal}° puesto
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Botón nueva carrera */}
        <div className="border-t-3 border-[#0b1528] bg-[#efe4c6] p-3.5 sm:p-4">
          <button
            type="button"
            onClick={onNuevaPartida}
            className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            <RotateCcw className="h-5 w-5" />
            EMPEZAR UNA NUEVA CARRERA
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
