import React from 'react';
import { ArrowLeft, Briefcase, Flame, Shield, Sparkles, Trophy } from 'lucide-react';

export type ModoDificultad = 'ELEGIR_CLUB' | 'OFERTAS_ASCENSO';

interface DifficultyScreenProps {
  nombreDT: string;
  fotoDT?: string;
  onElegirModo: (modo: ModoDificultad) => void;
  onVolverDT: () => void;
}

export const DifficultyScreen: React.FC<DifficultyScreenProps> = ({
  nombreDT,
  fotoDT,
  onElegirModo,
  onVolverDT,
}) => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-3 py-6 sm:px-4 sm:py-8">
      <div className="w-full max-w-3xl">
        <div className="trapo-ascenso h-4 w-full border-3 border-b-0 border-[#0b1528]" />

        <div className="retro-card animate-fade-up overflow-hidden">
          {/* Cabecera */}
          <div className="bg-navy-retro border-b-4 border-[#0b1528] px-3.5 py-3.5 text-white sm:px-8 sm:py-6">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
              <div className="flex items-center gap-2.5 sm:gap-3">
                {fotoDT && (
                  <img
                    src={fotoDT}
                    alt={nombreDT}
                    className="h-11 w-11 border-2 border-amber-300 object-cover shadow-[3px_3px_0px_#0b1528] sm:h-14 sm:w-14 sm:border-3"
                    style={{ imageRendering: 'pixelated' }}
                  />
                )}
                <div>
                  <span className="inline-flex items-center gap-1 border border-sky-400 bg-[#0b1528] px-2 py-0.5 font-arcade text-[8px] text-sky-300">
                    DT: {nombreDT.toUpperCase()}
                  </span>
                  <h1 className="mt-1 font-display text-lg font-black uppercase tracking-wide text-amber-300 sm:text-3xl">
                    ELEGÍ LA DIFICULTAD
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={onVolverDT}
                className="inline-flex cursor-pointer items-center gap-1 font-display text-xs font-bold uppercase text-sky-200 underline decoration-2 underline-offset-4 hover:text-amber-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Cambiar DT
              </button>
            </div>
          </div>

          {/* Dos opciones de dificultad */}
          <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 sm:gap-5 sm:p-7">
            {/* Opción 1: Elegir cualquier equipo (incluye Primera) */}
            <article className="flex flex-col border-3 border-[#0b1528] bg-[#efe4c6] shadow-[4px_4px_0px_#0b1528] sm:shadow-[5px_5px_0px_#0b1528]">
              <div className="flex items-center justify-between border-b-3 border-[#0b1528] bg-sky-400 px-3 py-2 text-[#0b1528] sm:px-4 sm:py-3">
                <span className="flex items-center gap-1.5 font-display text-sm font-black uppercase sm:gap-2 sm:text-base">
                  <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />
                  Modo Libre
                </span>
                <span className="border-2 border-[#0b1528] bg-white px-2 py-0.5 font-arcade text-[8px]">
                  NORMAL
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-4">
                <h2 className="font-display text-base font-black uppercase leading-tight text-[#0f2143] sm:text-lg">
                  Elegí el club que quieras dirigir
                </h2>
                <p className="text-xs font-semibold leading-snug text-slate-800 sm:text-sm sm:leading-relaxed">
                  Puertas abiertas en todo el fútbol argentino: desde un grande de{' '}
                  <strong>Primera División</strong> hasta cualquier club del ascenso.
                </p>

                <ul className="hidden space-y-1.5 border-t-2 border-dashed border-slate-400 pt-2.5 text-xs font-bold text-slate-800 sm:block">
                  <li className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sky-700" />
                    Incluye los 30 clubes de Primera División
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-sky-700" />
                    También disponibles B Nacional, B Metro y Federal A
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={() => onElegirModo('ELEGIR_CLUB')}
                  className="retro-btn mt-auto w-full cursor-pointer bg-sky-400 py-2.5 font-display text-xs font-black uppercase tracking-wider text-[#0b1528] sm:py-3 sm:text-sm"
                >
                  ELEGIR EQUIPO LIBREMENTE
                </button>
              </div>
            </article>

            {/* Opción 2: 5 ofertas al azar del ascenso */}
            <article className="flex flex-col border-3 border-[#0b1528] bg-[#efe4c6] shadow-[4px_4px_0px_#0b1528] sm:shadow-[5px_5px_0px_#0b1528]">
              <div className="flex items-center justify-between border-b-3 border-[#0b1528] bg-amber-400 px-3 py-2 text-[#0b1528] sm:px-4 sm:py-3">
                <span className="flex items-center gap-1.5 font-display text-sm font-black uppercase sm:gap-2 sm:text-base">
                  <Flame className="h-4 w-4 text-rose-600 sm:h-5 sm:w-5" />
                  Barro y Gloria
                </span>
                <span className="border-2 border-[#0b1528] bg-rose-600 px-2 py-0.5 font-arcade text-[8px] text-white">
                  DESAFÍO
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-4">
                <h2 className="font-display text-base font-black uppercase leading-tight text-[#0f2143] sm:text-lg">
                  Recibí 6 ofertas del Ascenso al azar
                </h2>
                <p className="text-xs font-semibold leading-snug text-slate-800 sm:text-sm sm:leading-relaxed">
                  Arrancás bien desde abajo: te llegan{' '}
                  <strong>6 ofertas aleatorias del ascenso</strong> (B Nacional, B Metro o Federal
                  A) y elegís cuál aceptar.
                </p>

                <ul className="hidden space-y-1.5 border-t-2 border-dashed border-slate-400 pt-2.5 text-xs font-bold text-slate-800 sm:block">
                  <li className="flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-rose-600" />
                    Solo clubes del ascenso (sin Primera División)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-rose-600" />
                    6 propuestas al azar para ganarte tu lugar
                  </li>
                </ul>

                <button
                  type="button"
                  onClick={() => onElegirModo('OFERTAS_ASCENSO')}
                  className="retro-btn animate-sim-pulse mt-auto w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528]"
                >
                  VER MIS 5 OFERTAS DEL ASCENSO
                </button>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
};
