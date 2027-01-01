import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Banknote, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import type { Categoria } from '../models';
import { FOTO_TOVIGGINO } from '../data/tecnicos';
import { formatearPlata } from './uiHelpers';

interface TovigginoFinalModalProps {
  categoria: Categoria;
  etiquetaFinal: string;
  rivalNombre: string;
  presupuestoActual: number;
  costoSoborno: number;
  onDecidir: (ponerPlata: boolean) => void;
}

export const TovigginoFinalModal: React.FC<TovigginoFinalModalProps> = ({
  etiquetaFinal,
  rivalNombre,
  presupuestoActual,
  costoSoborno,
  onDecidir,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const alcanza = presupuestoActual >= costoSoborno;

  const content = (
    <div
      className="fixed inset-0 z-[105] flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[94dvh] w-full max-w-lg overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera */}
        <div className="bg-navy-retro flex items-center justify-between border-b-4 border-[#0b1528] px-4 py-2.5 text-white">
          <span className="flex items-center gap-2 font-arcade text-[9px] text-amber-300">
            <Scale className="h-4 w-4" />
            LLAMADO RESERVADO • PREVIA DE LA FINAL
          </span>
          <Sparkles className="h-4 w-4 text-sky-400" />
        </div>

        <div className="border-b-4 border-[#0b1528] bg-amber-400 px-4 py-3 text-[#0b1528]">
          <div className="font-display text-[10px] font-black uppercase tracking-wider opacity-90">
            {etiquetaFinal} vs {rivalNombre}
          </div>
          <h2 className="font-display text-xl font-black uppercase leading-tight sm:text-2xl">
            ¿PONER PLATA EN LA FINAL?
          </h2>
        </div>

        <div className="space-y-3.5 p-4 sm:p-5">
          {/* Bloque azul grande con la foto de Pablo Toviggino */}
          <div className="bg-navy-retro flex items-center gap-4 border-3 border-[#0b1528] p-3.5 text-white shadow-[4px_4px_0px_#facc15] sm:p-4">
            {FOTO_TOVIGGINO && (
              <img
                src={FOTO_TOVIGGINO}
                alt="Pablo Toviggino"
                className="h-28 w-28 shrink-0 border-3 border-amber-300 object-cover shadow-[3px_3px_0px_#0b1528] sm:h-32 sm:w-32"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
            <div className="min-w-0">
              <span className="inline-block border border-amber-300 bg-[#0b1528] px-2 py-0.5 font-arcade text-[8px] uppercase text-amber-300">
                PABLO TOVIGGINO • AFA
              </span>
              <p className="mt-2 font-display text-sm font-black italic leading-snug text-sky-100 sm:text-base">
                &ldquo;Una final no se juega, se gana. Si ponés{' '}
                <span className="text-amber-300">{formatearPlata(costoSoborno)}</span>, nos
                aseguramos de inclinar un poquito la cancha a tu favor...&rdquo;
              </p>
            </div>
          </div>

          {/* Presupuesto actual */}
          <div className="flex items-center justify-between border-2 border-dashed border-[#0b1528] bg-amber-100 px-3.5 py-2 text-xs font-black uppercase text-[#0f2143]">
            <span>Tu presupuesto de Fichajes:</span>
            <span
              className={`font-score text-xl leading-none font-bold ${
                alcanza ? 'text-emerald-800' : 'text-rose-700'
              }`}
            >
              {formatearPlata(presupuestoActual)}
            </span>
          </div>

          {/* Opciones */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!alcanza}
              onClick={() => onDecidir(true)}
              className={`retro-btn flex w-full flex-col items-start px-4 py-3 text-left ${
                alcanza
                  ? 'cursor-pointer bg-rose-600 text-white'
                  : 'cursor-not-allowed bg-slate-300 text-slate-500'
              }`}
            >
              <span className="flex items-center gap-1.5 font-display text-sm font-black uppercase sm:text-base">
                <Banknote className="h-4 w-4" />
                {alcanza
                  ? `Poner la plata (${formatearPlata(costoSoborno)})`
                  : `No te alcanza (${formatearPlata(costoSoborno)})`}
              </span>
              <span
                className={`mt-0.5 text-xs font-semibold ${
                  alcanza ? 'text-rose-100' : 'text-slate-600'
                }`}
              >
                Descuenta de Fichajes y recibís fuerte ayuda arbitral para inclinar la final.
              </span>
            </button>

            <button
              type="button"
              onClick={() => onDecidir(false)}
              className="retro-btn flex w-full cursor-pointer flex-col items-start bg-emerald-400 px-4 py-3 text-left text-[#0b1528]"
            >
              <span className="flex items-center gap-1.5 font-display text-sm font-black uppercase sm:text-base">
                <ShieldCheck className="h-4 w-4" />
                Rechazar y jugar limpio
              </span>
              <span className="mt-0.5 text-xs font-semibold text-[#0f2143]">
                No gastás un peso y definís la final en la cancha sin ayudas.
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
