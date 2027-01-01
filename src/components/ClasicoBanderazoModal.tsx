import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Flame, Megaphone, Zap } from 'lucide-react';
import { Club } from '../models';
import { ClubCrest } from './ClubCrest';

interface ClasicoBanderazoModalProps {
  clubUsuario: Club;
  rivalClasico: Club;
  fechaClasico: number;
  esLocal: boolean;
  onAceptarBanderazo: () => void;
}

export const ClasicoBanderazoModal: React.FC<ClasicoBanderazoModalProps> = ({
  clubUsuario,
  rivalClasico,
  fechaClasico,
  esLocal,
  onAceptarBanderazo,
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
      <div className="newspaper-bg relative max-h-[95dvh] w-full max-w-lg overflow-y-auto border-4 border-[#0b1528] shadow-[8px_8px_0px_#0b1528]">
        <div className="trapo-ascenso h-2.5 w-full border-b-3 border-[#0b1528]" />

        {/* Cabecera */}
        <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-2.5 text-white">
          <span className="inline-flex items-center gap-1.5 font-arcade text-[9px] text-amber-300 sm:text-[10px]">
            <Flame className="animate-badge-pulse h-4 w-4 text-rose-500" />
            SEMANA DE CLÁSICO • FECHA {fechaClasico}
          </span>
          <span className="border border-amber-300 bg-rose-600 px-2 py-0.5 font-display text-[10px] font-black uppercase text-white">
            BANDERAZO
          </span>
        </div>

        {/* Titular */}
        <div className="border-b-3 border-[#0b1528] bg-amber-300 px-4 py-2.5 text-center text-[#0b1528]">
          <h2 className="font-display text-lg font-black uppercase tracking-tight sm:text-2xl">
            ¡BANDERAZO DE LA HINCHADA ANTES DEL CLÁSICO!
          </h2>
        </div>

        <div className="space-y-3 p-4 text-center sm:p-5">
          {/* Cruce de escudos */}
          <div className="bg-navy-retro flex items-center justify-center gap-4 border-3 border-[#0b1528] px-3 py-3 text-white">
            <div className="flex flex-col items-center gap-1">
              <ClubCrest
                sigla={clubUsuario.sigla}
                colorPrimario={clubUsuario.colorPrimario}
                colorSecundario={clubUsuario.colorSecundario}
                patron={clubUsuario.patronEscudo}
                escudoUrl={clubUsuario.escudoUrl}
                size={48}
                className="animate-crest-float"
              />
              <span className="max-w-[110px] truncate font-display text-xs font-black uppercase">
                {clubUsuario.nombre}
              </span>
            </div>

            <span className="animate-badge-pulse font-arcade text-sm text-amber-300">VS</span>

            <div className="flex flex-col items-center gap-1">
              <ClubCrest
                sigla={rivalClasico.sigla}
                colorPrimario={rivalClasico.colorPrimario}
                colorSecundario={rivalClasico.colorSecundario}
                patron={rivalClasico.patronEscudo}
                escudoUrl={rivalClasico.escudoUrl}
                size={48}
                className="animate-crest-float"
              />
              <span className="max-w-[110px] truncate font-display text-xs font-black uppercase">
                {rivalClasico.nombre}
              </span>
            </div>
          </div>

          <p className="text-xs font-bold leading-relaxed text-[#0f2143] sm:text-sm">
            <Megaphone className="mr-1 inline h-4 w-4 text-rose-600" />
            La gente copó la sede con bombos y banderas antes de enfrentar a{' '}
            <strong className="uppercase text-rose-700">{rivalClasico.nombre}</strong> (
            {esLocal ? 'de LOCAL en tu cancha' : 'de VISITANTE'}). ¡El plantel salió enchufadísimo!
          </p>

          <div className="flex items-center justify-center gap-2 border-3 border-[#0b1528] bg-emerald-400 px-3 py-2 text-[#0b1528] shadow-[3px_3px_0px_#0b1528]">
            <Zap className="h-5 w-5 shrink-0 fill-amber-300" />
            <span className="font-display text-xs font-black uppercase sm:text-sm">
              +18% DE ENERGÍA A TODO EL PLANTEL PARA EL CLÁSICO
            </span>
          </div>

          <button
            type="button"
            onClick={onAceptarBanderazo}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            ¡A DEJAR LA VIDA EN EL CLÁSICO!
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
