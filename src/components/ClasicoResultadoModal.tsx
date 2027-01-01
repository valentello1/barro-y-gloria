import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Flame, Trophy, Zap } from 'lucide-react';
import { Club } from '../models';
import { ClubCrest } from './ClubCrest';

export interface ConsecuenciaClasico {
  gano: boolean;
  rivalNombre: string;
  rivalSigla: string;
  rivalColorPrimario: string;
  rivalColorSecundario: string;
  rivalPatronEscudo: Club['patronEscudo'];
  rivalEscudoUrl?: string;
  marcador: string;
  esLocal: boolean;
}

interface ClasicoResultadoModalProps {
  clubUsuario: Club;
  consecuencia: ConsecuenciaClasico;
  onCerrar: () => void;
}

export const ClasicoResultadoModal: React.FC<ClasicoResultadoModalProps> = ({
  clubUsuario,
  consecuencia,
  onCerrar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const { gano } = consecuencia;

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative max-h-[95dvh] w-full max-w-lg overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera */}
        <div
          className={`flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-2.5 text-white ${
            gano ? 'bg-emerald-600' : 'bg-rose-700'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-arcade text-[9px] text-amber-300 sm:text-[10px]">
            {gano ? <Trophy className="h-4 w-4" /> : <Flame className="h-4 w-4" />}
            REPERCUSIÓN DEL CLÁSICO
          </span>
          <span className="border border-white bg-[#0b1528] px-2 py-0.5 font-score text-base leading-none font-bold text-amber-300">
            {consecuencia.marcador}
          </span>
        </div>

        {/* Titular */}
        <div
          className={`border-b-3 border-[#0b1528] px-4 py-3 text-center ${
            gano ? 'bg-amber-300 text-[#0b1528]' : 'bg-rose-600 text-white'
          }`}
        >
          <h2 className="font-display text-lg font-black uppercase tracking-tight sm:text-2xl">
            {gano
              ? '¡FIESTA EN LA TRIBUNA! EL CLÁSICO ES TUYO'
              : '¡BRONCA Y DECEPCIÓN TOTAL DE LA HINCHADA!'}
          </h2>
        </div>

        <div className="space-y-3 p-4 text-center sm:p-5">
          {/* Escudos */}
          <div className="bg-navy-retro flex items-center justify-center gap-4 border-2 border-[#0b1528] px-3 py-2.5 text-white">
            <ClubCrest
              sigla={clubUsuario.sigla}
              colorPrimario={clubUsuario.colorPrimario}
              colorSecundario={clubUsuario.colorSecundario}
              patron={clubUsuario.patronEscudo}
              escudoUrl={clubUsuario.escudoUrl}
              size={44}
            />
            <span className="font-score text-3xl leading-none font-bold text-amber-300">
              {consecuencia.marcador}
            </span>
            <ClubCrest
              sigla={consecuencia.rivalSigla}
              colorPrimario={consecuencia.rivalColorPrimario}
              colorSecundario={consecuencia.rivalColorSecundario}
              patron={consecuencia.rivalPatronEscudo}
              escudoUrl={consecuencia.rivalEscudoUrl}
              size={44}
            />
          </div>

          <p className="text-xs font-bold leading-relaxed text-[#0f2143] sm:text-sm">
            {gano
              ? `Ganarle a ${consecuencia.rivalNombre} desató una locura total en la ciudad. Los hinchas despidieron al equipo con ovación y el vestuario está con la moral por las nubes.`
              : `La derrota ante ${consecuencia.rivalNombre} dolió muchísimo. Hubo silbidos fuertes, banderas dadas vuelta y un clima muy tenso en el vestuario que golpea el ánimo del plantel.`}
          </p>

          {/* Consecuencia concreta */}
          {gano ? (
            <div className="space-y-1.5 border-3 border-[#0b1528] bg-emerald-300 p-3 text-left text-xs font-black text-[#0b1528] shadow-[3px_3px_0px_#0b1528]">
              <div className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 shrink-0 fill-amber-300" />
                +15% de energía a todo el plantel sano
              </div>
              <div className="flex items-center gap-1.5">
                <Trophy className="h-4 w-4 shrink-0" />
                +0.25 de envión anímico en la próxima fecha (+2 popularidad)
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 border-3 border-[#0b1528] bg-rose-100 p-3 text-left text-xs font-black text-rose-950 shadow-[3px_3px_0px_#0b1528]">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                -12% de energía al plantel por el golpe anímico
              </div>
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 shrink-0 text-rose-600" />
                -0.20 de rendimiento en la próxima fecha por la presión de la tribuna
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            {gano ? '¡A SEGUIR CON ESTE ENVIÓN!' : 'A LEVANTAR CABEZA EN LA SEMANA'}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
