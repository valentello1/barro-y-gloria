import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertOctagon, Newspaper, RotateCcw } from 'lucide-react';
import { Club, type MotivoDespido } from '../models';
import { ClubCrest } from './ClubCrest';

interface SackedModalProps {
  nombreDT: string;
  club: Club;
  motivo: MotivoDespido;
  onNuevaCarrera: () => void;
}

export const SackedModal: React.FC<SackedModalProps> = ({
  nombreDT,
  club,
  motivo,
  onNuevaCarrera,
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper w-full max-w-xl border-4 border-zinc-950 shadow-[10px_10px_0px_#dc2626]">
        <div className="flex items-center justify-between border-b-4 border-zinc-950 bg-zinc-950 px-5 py-3 text-white">
          <span className="flex items-center gap-2 font-arcade text-[10px] text-amber-300">
            <Newspaper className="h-4 w-4" />
            ÚLTIMO MOMENTO • DIARIO BARRO Y GLORIA
          </span>
          <AlertOctagon className="h-5 w-5 text-rose-500" />
        </div>

        <div className="border-b-4 border-zinc-950 bg-rose-600 px-5 py-4 text-center text-white">
          <div className="font-arcade text-xs text-amber-300">¡AFUERA!</div>
          <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-tight sm:text-3xl">
            {motivo.titulo}
          </h2>
        </div>

        <div className="space-y-5 p-6 text-center">
          <div className="flex flex-col items-center gap-2">
            <ClubCrest
              sigla={club.sigla}
              colorPrimario={club.colorPrimario}
              colorSecundario={club.colorSecundario}
              patron={club.patronEscudo}
              escudoUrl={club.escudoUrl}
              size={64}
            />
            <p className="font-display text-base font-black uppercase text-zinc-950">
              {club.nombre} despidió a {nombreDT}
            </p>
          </div>

          <p className="border-2 border-zinc-950 bg-[#fffdf7] p-4 text-sm font-semibold text-zinc-800">
            {motivo.detalle}
          </p>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="border-2 border-zinc-950 bg-rose-100 p-2.5">
              <div className="font-display font-bold uppercase text-rose-900">
                Derrotas seguidas
              </div>
              <div className="font-score text-3xl font-bold text-rose-700">
                {motivo.derrotasConsecutivas}
              </div>
            </div>
            <div className="border-2 border-zinc-950 bg-amber-100 p-2.5">
              <div className="font-display font-bold uppercase text-zinc-700">
                Posición al salir
              </div>
              <div className="font-score text-3xl font-bold text-zinc-950">
                {motivo.posicionFinal}°
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onNuevaCarrera}
            className="retro-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 py-3.5 font-display text-base font-black uppercase tracking-wider text-zinc-950"
          >
            <RotateCcw className="h-5 w-5" />
            BUSCAR NUEVO CLUB
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
