import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Users } from 'lucide-react';
import type { JuvenilSubidoInfo } from '../engine';
import { badgePosicion, formatearPlata } from './uiHelpers';

interface YouthPromotionModalProps {
  clubNombre: string;
  temporada: number;
  juveniles: JuvenilSubidoInfo[];
  onCerrar: () => void;
}

export const YouthPromotionModal: React.FC<YouthPromotionModalProps> = ({
  clubNombre,
  temporada,
  juveniles,
  onCerrar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative max-h-[94dvh] w-full max-w-xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera */}
        <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-2.5 text-white">
          <span className="inline-flex items-center gap-1.5 font-arcade text-[9px] text-amber-300 sm:text-[10px]">
            <Users className="h-4 w-4 text-sky-400" />
            INFERIORES • TEMPORADA {temporada}
          </span>
          <Sparkles className="h-4 w-4 text-amber-300" />
        </div>

        {/* Titular */}
        <div className="border-b-3 border-[#0b1528] bg-sky-300 px-4 py-2.5 text-center text-[#0b1528]">
          <h2 className="font-display text-lg font-black uppercase tracking-tight sm:text-2xl">
            SUBEN JUVENILES DE LA RESERVA
          </h2>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <p className="text-xs font-bold leading-relaxed text-[#0f2143] sm:text-sm">
            Tras las salidas libres y fin de contratos, <strong>{clubNombre}</strong> quedó corto de
            jugadores para arrancar el año. La coordinación de inferiores promovió a{' '}
            <strong>{juveniles.length} pibe(s)</strong> al plantel profesional para completar la
            nómina mientras buscás refuerzos en el mercado:
          </p>

          {/* Listado de juveniles promovidos */}
          <div className="max-h-[42vh] space-y-1.5 overflow-y-auto border-2 border-[#0b1528] bg-[#fffdf7] p-2.5">
            {juveniles.map((j) => (
              <div
                key={j.id}
                className="flex items-center justify-between gap-2 border border-[#0b1528]/30 bg-[#f6eed8] px-2.5 py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`w-9 shrink-0 border border-[#0b1528] py-0.2 text-center font-display text-[10px] font-bold ${badgePosicion(
                      j.posicion
                    )}`}
                  >
                    {j.posicion}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-black text-[#0b1528]">
                      {j.nombre}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-600">
                      {j.edad} años • {formatearPlata(j.salarioSemanal)}/sem
                    </div>
                  </div>
                </div>
                <span className="shrink-0 border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-score text-lg leading-none font-bold text-[#0b1528]">
                  {j.valoracion.toFixed(1)}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            ¡BIENVENIDOS AL PLANTEL DE PRIMERA!
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
