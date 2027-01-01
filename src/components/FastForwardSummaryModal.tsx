import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FastForward, HeartPulse, Newspaper, Trophy, Wallet, X } from 'lucide-react';
import { formatearPlata } from './uiHelpers';

export interface ResumenBloqueFechas {
  fechaDesde: number;
  fechaHasta: number;
  clubNombre: string;
  posicionActual: number;
  ganados: number;
  empatados: number;
  perdidos: number;
  saldoNetoTotal: number;
  presupuestoActual: number;
  motivoParada?: string;
  partidos: {
    fecha: number;
    rivalNombre: string;
    esLocal: boolean;
    golesPropios: number;
    golesRival: number;
  }[];
  lesionesNuevas: string[];
}

interface FastForwardSummaryModalProps {
  resumen: ResumenBloqueFechas;
  onCerrar: () => void;
}

export const FastForwardSummaryModal: React.FC<FastForwardSummaryModalProps> = ({
  resumen,
  onCerrar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const saldoPos = resumen.saldoNetoTotal >= 0;

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2.5 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative max-h-[95dvh] w-full max-w-2xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera */}
        <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-3.5 py-2.5 text-white sm:px-5">
          <span className="inline-flex items-center gap-1.5 font-arcade text-[8px] text-amber-300 sm:text-[10px]">
            <FastForward className="h-4 w-4 text-sky-400" />
            RESUMEN RÁPIDO • FECHAS {resumen.fechaDesde} A {resumen.fechaHasta}
          </span>
          <button
            type="button"
            onClick={onCerrar}
            className="cursor-pointer border-2 border-white bg-[#1c3b73] p-0.5 text-white hover:bg-rose-600"
            aria-label="Cerrar resumen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Titular */}
        <div className="border-b-3 border-[#0b1528] bg-amber-300 px-4 py-2 text-center text-[#0b1528]">
          <h2 className="font-display text-lg font-black uppercase sm:text-2xl">
            BALANCE DEL TRAMO — {resumen.clubNombre}
          </h2>
          {resumen.motivoParada && (
            <p className="mt-0.5 text-xs font-black text-rose-800">{resumen.motivoParada}</p>
          )}
        </div>

        <div className="space-y-3 p-3 sm:p-5">
          {/* 3 indicadores principales */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="flex items-center justify-center gap-1 font-display text-[9px] font-bold uppercase text-slate-600">
                <Newspaper className="h-3 w-3 text-sky-700" />
                Campaña
              </div>
              <div className="font-score text-2xl leading-none font-bold text-[#0b1528]">
                {resumen.ganados}G-{resumen.empatados}E-{resumen.perdidos}P
              </div>
            </div>

            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="flex items-center justify-center gap-1 font-display text-[9px] font-bold uppercase text-slate-600">
                <Trophy className="h-3 w-3 text-amber-600" />
                Posición
              </div>
              <div className="font-score text-2xl leading-none font-bold text-[#0b1528]">
                {resumen.posicionActual}°
              </div>
            </div>

            <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2">
              <div className="flex items-center justify-center gap-1 font-display text-[9px] font-bold uppercase text-slate-600">
                <Wallet className="h-3 w-3 text-emerald-700" />
                Caja tramo
              </div>
              <div
                className={`font-score text-xl leading-none font-bold sm:text-2xl ${
                  saldoPos ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {saldoPos ? '+' : ''}
                {formatearPlata(resumen.saldoNetoTotal)}
              </div>
            </div>
          </div>

          {/* Lista compacta de partidos del bloque */}
          <div className="border-2 border-[#0b1528] bg-[#fffdf7] p-2.5">
            <div className="mb-1.5 border-b border-[#0b1528] pb-0.5 font-display text-[10px] font-black uppercase text-[#0f2143]">
              Resultados del tramo ({resumen.partidos.length} partidos)
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {resumen.partidos.map((p) => {
                const gano = p.golesPropios > p.golesRival;
                const perdio = p.golesPropios < p.golesRival;
                return (
                  <div
                    key={p.fecha}
                    className={`flex items-center justify-between gap-2 border border-[#0b1528] px-2 py-1 text-xs font-bold ${
                      gano
                        ? 'bg-emerald-100 text-emerald-950'
                        : perdio
                          ? 'bg-rose-100 text-rose-950'
                          : 'bg-amber-100 text-amber-950'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-display text-[10px] opacity-70">F{p.fecha}</span>{' '}
                      {p.esLocal ? 'vs' : '@'} {p.rivalNombre}
                    </span>
                    <span className="shrink-0 font-score text-base leading-none font-bold">
                      {p.golesPropios}-{p.golesRival}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Lesiones nuevas en el tramo */}
          {resumen.lesionesNuevas.length > 0 && (
            <div className="flex items-start gap-2 border-2 border-[#0b1528] bg-rose-100 p-2 text-xs font-bold text-rose-950">
              <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>
                Bajas médicas en el tramo: {resumen.lesionesNuevas.join(', ')}.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-2.5 font-display text-sm font-black uppercase tracking-wider text-[#0b1528]"
          >
            VOLVER AL VESTUARIO
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
