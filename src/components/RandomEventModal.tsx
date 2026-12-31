import React from 'react';
import {
  AlertTriangle,
  CloudRain,
  Flame,
  Newspaper,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { EventoAleatorio } from '../models';
import { badgePosicion } from './uiHelpers';

interface RandomEventModalProps {
  evento: EventoAleatorio;
  onResolver: (opcionId?: string) => void;
}

export const RandomEventModal: React.FC<RandomEventModalProps> = ({
  evento,
  onResolver,
}) => {
  const estilosHeader = {
    VESTUARIO: {
      bg: 'bg-rose-600 text-white',
      badge: 'VESTUARIO',
      icono: <AlertTriangle className="h-6 w-6 text-amber-300" />,
    },
    CLIMA: {
      bg: 'bg-sky-500 text-[#0b1528]',
      badge: 'CLIMA Y VIAJE',
      icono: <CloudRain className="h-6 w-6 text-[#0b1528]" />,
    },
    ECONOMIA: {
      bg: 'bg-amber-400 text-[#0b1528]',
      badge: 'CLUB Y CAJA',
      icono: <Wallet className="h-6 w-6 text-[#0b1528]" />,
    },
    MISTICA: {
      bg: 'bg-emerald-400 text-[#0b1528]',
      badge: 'MÍSTICA',
      icono: <Flame className="h-6 w-6 text-[#0b1528]" />,
    },
  }[evento.categoriaVisual];

  const protagonista = evento.juvenilPropuesto
    ? {
        nombre: evento.juvenilPropuesto.nombre,
        posicion: evento.juvenilPropuesto.posicion,
        extra: `${evento.juvenilPropuesto.edad} años • Val. ${evento.juvenilPropuesto.valoracion.toFixed(1)}`,
      }
    : evento.jugadorAfectadoNombre
      ? {
          nombre: evento.jugadorAfectadoNombre,
          posicion: evento.jugadorAfectadoPosicion,
          extra: 'Jugador involucrado',
        }
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[92vh] w-full max-w-lg overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Barra superior compacta */}
        <div className="bg-navy-retro flex items-center justify-between border-b-4 border-[#0b1528] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-amber-300" />
            <span className="font-arcade text-[9px] text-amber-300">
              FLASH • {estilosHeader.badge}
            </span>
          </div>
          <Sparkles className="h-4 w-4 text-sky-400" />
        </div>

        {/* Titular principal */}
        <div className={`border-b-4 border-[#0b1528] px-4 py-3.5 sm:px-5 ${estilosHeader.bg}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-white/20">
              {estilosHeader.icono}
            </div>
            <div>
              <div className="font-display text-[10px] font-black uppercase tracking-wider opacity-90">
                {evento.subtitulo}
              </div>
              <h2 className="font-display text-xl font-black uppercase leading-tight sm:text-2xl">
                {evento.titulo}
              </h2>
            </div>
          </div>
        </div>

        {/* Cuerpo con jerarquía visual clara */}
        <div className="space-y-3.5 p-4 sm:p-5">
          {/* Protagonista bien grande si el evento habla de un jugador */}
          {protagonista && (
            <div className="bg-navy-retro flex items-center justify-between gap-3 border-3 border-[#0b1528] px-4 py-3 text-white shadow-[4px_4px_0px_#facc15]">
              <div className="min-w-0">
                <div className="font-display text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  {protagonista.extra}
                </div>
                <div className="truncate font-display text-2xl font-black uppercase leading-tight text-amber-300 sm:text-3xl">
                  {protagonista.nombre}
                </div>
              </div>
              {protagonista.posicion && (
                <span
                  className={`shrink-0 border-2 px-2.5 py-1 font-display text-sm font-black ${badgePosicion(
                    protagonista.posicion
                  )}`}
                >
                  {protagonista.posicion}
                </span>
              )}
            </div>
          )}

          {/* Descripción breve */}
          <p className="border-2 border-[#0b1528] bg-[#f6eed8] px-3.5 py-3 text-sm font-bold leading-snug text-[#0b1528]">
            {evento.descripcion}
          </p>

          {/* Efecto concreto */}
          <div className="border-2 border-dashed border-[#0b1528] bg-amber-200/80 px-3 py-2 text-xs font-black uppercase tracking-wide text-[#0f2143]">
            {evento.detalleEfecto}
          </div>

          {evento.opciones && evento.opciones.length > 0 ? (
            <div className="space-y-2">
              {evento.opciones.map((op) => {
                const colorBtn =
                  op.estilo === 'PRIMARIO'
                    ? 'bg-emerald-400 text-[#0b1528]'
                    : op.estilo === 'PELIGRO'
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#efe4c6] text-[#0b1528]';
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => onResolver(op.id)}
                    className={`retro-btn flex w-full cursor-pointer flex-col items-start px-4 py-2.5 text-left ${colorBtn}`}
                  >
                    <span className="font-display text-sm font-black uppercase sm:text-base">
                      {op.label}
                    </span>
                    <span
                      className={`mt-0.5 text-xs font-semibold ${
                        op.estilo === 'PELIGRO' ? 'text-rose-100' : 'text-slate-800'
                      }`}
                    >
                      {op.descripcion}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onResolver()}
              className="retro-btn w-full cursor-pointer bg-amber-400 py-3 font-display text-base font-black uppercase tracking-wider text-[#0b1528]"
            >
              ENTENDIDO
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
