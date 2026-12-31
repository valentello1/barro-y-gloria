import React, { useState } from 'react';
import { ArrowRight, Check, Flag, Megaphone, Shield, Ticket, User, Users } from 'lucide-react';
import { TECNICOS_REALES } from '../data/tecnicos';

export interface DatosDT {
  nombre: string;
  fotoUrl?: string;
}

interface WelcomeScreenProps {
  dtInicial?: DatosDT;
  onContinuar: (dt: DatosDT) => void;
}

const APODOS_SUGERIDOS = [
  'El Ruso',
  'El Tano',
  'El Flaco',
  'El Bichi',
  'El Huevo',
  'El Vasco',
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  dtInicial,
  onContinuar,
}) => {
  const hayTecnicosReales = TECNICOS_REALES.length > 0;
  const [modo, setModo] = useState<'REAL' | 'PROPIO'>(
    dtInicial?.fotoUrl ? 'REAL' : hayTecnicosReales ? 'REAL' : 'PROPIO'
  );
  const [tecnicoSeleccionadoId, setTecnicoSeleccionadoId] = useState<string>(
    () =>
      TECNICOS_REALES.find((t) => t.nombre === dtInicial?.nombre)?.id ??
      TECNICOS_REALES[0]?.id ??
      ''
  );
  const [nombreDT, setNombreDT] = useState(dtInicial?.fotoUrl ? '' : dtInicial?.nombre ?? '');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (modo === 'REAL') {
      const elegido = TECNICOS_REALES.find((t) => t.id === tecnicoSeleccionadoId);
      if (!elegido) return;
      onContinuar({ nombre: elegido.nombre, fotoUrl: elegido.fotoUrl });
      return;
    }

    const limpio = nombreDT.trim();
    if (!limpio) {
      setError(true);
      return;
    }
    onContinuar({ nombre: limpio, fotoUrl: undefined });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-3 py-6 sm:px-4 sm:py-8">
      <div className="w-full max-w-3xl">
        {/* Tira superior estilo trapo/banderín de tribuna argentina */}
        <div className="trapo-ascenso h-4 w-full border-3 border-b-0 border-[#0b1528]" />

        <div className="retro-card animate-fade-up overflow-hidden">
          {/* Cabecera azul oscuro estilo cartel de estadio del ascenso */}
          <div className="bg-navy-retro relative border-b-4 border-[#0b1528] px-5 py-6 text-center text-white sm:px-8 sm:py-7">
            <div className="mb-3 inline-flex items-center gap-2 border-2 border-[#0b1528] bg-sky-400 px-3 py-1 font-arcade text-[9px] text-[#0b1528] shadow-[3px_3px_0px_#facc15]">
              <Ticket className="h-3.5 w-3.5" />
              SÁBADOS 15:30 HS • FÚTBOL DEL ASCENSO ARGENTINO
            </div>

            <h1 className="font-arcade text-3xl leading-snug tracking-tight text-amber-300 drop-shadow-[4px_4px_0px_#dc2626] sm:text-5xl">
              BARRO Y GLORIA
            </h1>

            <p className="mx-auto mt-3 max-w-lg font-display text-sm font-bold uppercase tracking-wider text-sky-100 sm:text-base">
              Tribunas de tablón, viajes largos en micro, piernas raspadas y la obsesión de subir a
              Primera.
            </p>
          </div>

          {/* Cuerpo: Bienvenida + Elección de DT Real o DT Propio */}
          <div className="p-4 sm:p-7">
            {/* 3 guiños de la mística del ascenso */}
            <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
              <div className="border-2 border-[#0b1528] bg-amber-100 p-2.5 text-center sm:p-3">
                <Flag className="mx-auto mb-1 h-4 w-4 text-sky-700 sm:h-5 sm:w-5" />
                <div className="font-display text-[10px] font-black uppercase sm:text-xs">
                  4 Categorías
                </div>
                <p className="mt-0.5 hidden text-[11px] font-medium text-slate-700 sm:block">
                  Primera, B Nacional, B Metro y Federal A.
                </p>
              </div>
              <div className="border-2 border-[#0b1528] bg-emerald-100 p-2.5 text-center sm:p-3">
                <Shield className="mx-auto mb-1 h-4 w-4 text-emerald-800 sm:h-5 sm:w-5" />
                <div className="font-display text-[10px] font-black uppercase sm:text-xs">
                  Pizarrón Real
                </div>
                <p className="mt-0.5 hidden text-[11px] font-medium text-slate-700 sm:block">
                  6 esquemas, scouting, compras y préstamos.
                </p>
              </div>
              <div className="border-2 border-[#0b1528] bg-rose-100 p-2.5 text-center sm:p-3">
                <Megaphone className="mx-auto mb-1 h-4 w-4 text-rose-700 sm:h-5 sm:w-5" />
                <div className="font-display text-[10px] font-black uppercase sm:text-xs">
                  Puro Ascenso
                </div>
                <p className="mt-0.5 hidden text-[11px] font-medium text-slate-700 sm:block">
                  Eventos, vestuario, operativos y billete corto.
                </p>
              </div>
            </div>

            {/* Selector de modo: DT Real vs Crear tu DT */}
            {hayTecnicosReales && (
              <div className="mb-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModo('REAL')}
                  className={`retro-btn flex cursor-pointer items-center justify-center gap-2 py-2.5 font-display text-xs font-black uppercase sm:text-sm ${
                    modo === 'REAL'
                      ? 'bg-[#0f2143] text-amber-300'
                      : 'bg-[#efe4c6] text-[#0b1528] hover:bg-amber-100'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Elegir DT Real ({TECNICOS_REALES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModo('PROPIO')}
                  className={`retro-btn flex cursor-pointer items-center justify-center gap-2 py-2.5 font-display text-xs font-black uppercase sm:text-sm ${
                    modo === 'PROPIO'
                      ? 'bg-[#0f2143] text-amber-300'
                      : 'bg-[#efe4c6] text-[#0b1528] hover:bg-amber-100'
                  }`}
                >
                  <User className="h-4 w-4" />
                  Crear tu propio DT
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {modo === 'REAL' && hayTecnicosReales ? (
                <div className="border-3 border-[#0b1528] bg-[#efe4c6] p-3.5 shadow-[4px_4px_0px_#0b1528] sm:p-4">
                  <div className="mb-3 font-display text-xs font-black uppercase tracking-wide text-[#0f2143] sm:text-sm">
                    Elegí un Director Técnico oficial para tu carrera:
                  </div>

                  <div className="grid max-h-[430px] grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                    {TECNICOS_REALES.map((dt) => {
                      const seleccionado = tecnicoSeleccionadoId === dt.id;
                      return (
                        <button
                          key={dt.id}
                          type="button"
                          onClick={() => setTecnicoSeleccionadoId(dt.id)}
                          className={`retro-btn relative flex cursor-pointer flex-col overflow-hidden text-left transition-transform ${
                            seleccionado
                              ? 'bg-amber-300 text-[#0b1528] ring-3 ring-[#0f2143]'
                              : 'bg-[#f6eed8] text-[#0b1528] hover:bg-amber-100'
                          }`}
                        >
                          {seleccionado && (
                            <span className="absolute top-2 right-2 z-10 flex h-6 w-6 items-center justify-center border-2 border-[#0b1528] bg-emerald-400 text-[#0b1528]">
                              <Check className="h-4 w-4 stroke-[3]" />
                            </span>
                          )}

                          <div className="aspect-square w-full overflow-hidden border-b-3 border-[#0b1528] bg-[#0f2143]">
                            <img
                              src={dt.fotoUrl}
                              alt={dt.nombre}
                              className="h-full w-full object-cover"
                              style={{ imageRendering: 'pixelated' }}
                            />
                          </div>

                          <div className="p-2.5">
                            <div className="font-display text-base font-black uppercase leading-tight">
                              {dt.nombre}
                            </div>
                            <p className="mt-0.5 text-[11px] font-semibold leading-snug text-slate-700">
                              {dt.perfil}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="border-3 border-[#0b1528] bg-[#efe4c6] p-4 shadow-[4px_4px_0px_#0b1528]">
                  <label
                    htmlFor="nombre-dt"
                    className="mb-2 flex items-center gap-2 font-display text-sm font-black uppercase tracking-wide text-[#0b1528]"
                  >
                    <User className="h-4 w-4 text-rose-600" />
                    Firmá tu carnet de Director Técnico (ATFA)
                  </label>

                  <input
                    id="nombre-dt"
                    type="text"
                    maxLength={28}
                    value={nombreDT}
                    onChange={(e) => {
                      setNombreDT(e.target.value);
                      if (error) setError(false);
                    }}
                    placeholder="Ej: Ricardo Caruso, El Ruso, Tu Nombre..."
                    autoFocus
                    className="w-full border-3 border-[#0b1528] bg-white px-4 py-3 font-display text-lg font-bold text-[#0b1528] placeholder:font-normal placeholder:text-zinc-400 focus:bg-amber-50 focus:outline-none"
                  />

                  {error && (
                    <p className="mt-2 font-display text-xs font-bold uppercase text-rose-600">
                      ¡Escribí tu nombre o apodo de DT para entrar al vestuario!
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-[11px] font-bold uppercase text-slate-600">
                      Apodos clásicos:
                    </span>
                    {APODOS_SUGERIDOS.map((apodo) => (
                      <button
                        key={apodo}
                        type="button"
                        onClick={() => {
                          setNombreDT(apodo);
                          setError(false);
                        }}
                        className="cursor-pointer border-2 border-[#0b1528] bg-white px-2 py-0.5 font-display text-[11px] font-bold text-[#0b1528] hover:bg-amber-300"
                      >
                        {apodo}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-3 bg-amber-400 px-6 py-4 font-display text-base font-black uppercase tracking-wider text-[#0b1528] sm:text-xl"
              >
                ELEGIR CLUB Y SALIR A LA CANCHA
                <ArrowRight className="h-6 w-6" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
