import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Flame, ShieldAlert, Swords, Trophy, X } from 'lucide-react';
import { Club, type EstadoPostTemporada } from '../models';
import { ClubCrest } from './ClubCrest';

interface PlayoffsBracketModalProps {
  estadoPost: EstadoPostTemporada;
  clubes: Club[];
  clubUsuarioId: string;
  onCerrar: () => void;
}

function textoTensionPorFase(estado: EstadoPostTemporada): {
  chapa: string;
  titular: string;
  bajada: string;
} {
  const etq = estado.etiquetaFase.toUpperCase();
  if (etq.includes('FINAL') && !etq.includes('OCTAVOS') && !etq.includes('CUARTOS') && !etq.includes('SEMI')) {
    return {
      chapa: '🔥 LA GRAN FINAL • PARTIDO ÚNICO',
      titular: '¡90 MINUTOS POR LA GLORIA ETERNA!',
      bajada: 'No hay revancha ni margen de error. Si terminan empatados, se define en los penales.',
    };
  }
  if (estado.fase === 'SEMIS') {
    return {
      chapa: '🔥 SEMIFINALES • A UN PASO DE LA FINAL',
      titular: '¡CORAZÓN CALIENTE Y CABEZA FRÍA!',
      bajada: 'Quedan cuatro equipos en pie. Un partido único separa el sueño de la eliminación.',
    };
  }
  if (estado.fase === 'CUARTOS') {
    return {
      chapa: '🔥 CUARTOS DE FINAL • MATA-MATA',
      titular: '¡SE TERMINÓ EL MARGEN DE ERROR!',
      bajada: 'Partidos a todo o nada en cancha caliente. Empate en los 90 = tanda de penales.',
    };
  }
  return {
    chapa: '🔥 ARRANCAN LOS PLAYOFFS • MATA-MATA',
    titular: '¡EMPIEZA LO MÁS CALIENTE DEL TORNEO!',
    bajada: 'Comienza la fase eliminatoria a partido único. El que pierde se queda afuera hoy mismo.',
  };
}

export const PlayoffsBracketModal: React.FC<PlayoffsBracketModalProps> = ({
  estadoPost,
  clubes,
  clubUsuarioId,
  onCerrar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const mapa = new Map(clubes.map((c) => [c.id, c]));
  const tension = textoTensionPorFase(estadoPost);
  const todosCruces = [
    ...(estadoPost.cruceUsuario ? [estadoPost.cruceUsuario] : []),
    ...estadoPost.otrosCruces,
  ];

  const cruceU = estadoPost.cruceUsuario;
  const localU = cruceU ? mapa.get(cruceU.localId) : undefined;
  const visU = cruceU ? mapa.get(cruceU.visitanteId) : undefined;

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2.5 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative max-h-[95dvh] w-full max-w-2xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Franja roja y amarilla de máxima tensión */}
        <div className="flex items-center justify-between border-b-3 border-[#0b1528] bg-rose-600 px-3.5 py-2 text-white sm:px-5">
          <span className="animate-badge-pulse inline-flex items-center gap-1.5 font-arcade text-[8px] tracking-wider text-amber-300 sm:text-[10px]">
            <Flame className="h-4 w-4 shrink-0" />
            {tension.chapa}
          </span>
          <button
            type="button"
            onClick={onCerrar}
            className="cursor-pointer border-2 border-white bg-rose-800 p-0.5 text-white hover:bg-[#0b1528]"
            aria-label="Cerrar cuadro"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Titular dramático */}
        <div className="bg-navy-retro border-b-3 border-[#0b1528] px-4 py-3 text-center text-white">
          <div className="font-display text-[10px] font-black uppercase tracking-widest text-sky-300 sm:text-xs">
            {estadoPost.etiquetaFase}
          </div>
          <h2 className="mt-0.5 font-display text-lg font-black uppercase tracking-tight text-amber-300 sm:text-2xl">
            {tension.titular}
          </h2>
          <p className="mt-1 text-[11px] font-semibold text-sky-100 sm:text-xs">
            {tension.bajada}
          </p>
        </div>

        <div className="space-y-3 p-3 sm:space-y-4 sm:p-5">
          {/* TU CRUCE DESTACADO */}
          {cruceU && localU && visU && (
            <div className="border-3 border-[#0b1528] bg-amber-300 p-3 shadow-[4px_4px_0px_#0b1528]">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1 bg-[#0b1528] px-2 py-0.5 font-display text-[10px] font-black uppercase text-amber-300">
                  <Swords className="h-3 w-3" />
                  TU PARTIDO DECISIVO
                </span>
                <span className="inline-flex items-center gap-1 font-display text-[10px] font-black uppercase text-rose-800">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  SOLO IDA • PENALES SI EMPATAN
                </span>
              </div>

              <div className="bg-navy-retro grid grid-cols-[1fr_auto_1fr] items-center gap-2 border-2 border-[#0b1528] px-3 py-2.5 text-center text-white">
                <div className="flex min-w-0 flex-col items-center gap-1">
                  <ClubCrest
                    sigla={localU.sigla}
                    colorPrimario={localU.colorPrimario}
                    colorSecundario={localU.colorSecundario}
                    patron={localU.patronEscudo}
                    escudoUrl={localU.escudoUrl}
                    size={42}
                    className="animate-crest-float"
                  />
                  <span className="w-full truncate font-display text-xs font-black uppercase sm:text-sm">
                    {localU.nombre}
                  </span>
                </div>

                <span className="animate-badge-pulse font-arcade text-sm text-amber-300">VS</span>

                <div className="flex min-w-0 flex-col items-center gap-1">
                  <ClubCrest
                    sigla={visU.sigla}
                    colorPrimario={visU.colorPrimario}
                    colorSecundario={visU.colorSecundario}
                    patron={visU.patronEscudo}
                    escudoUrl={visU.escudoUrl}
                    size={42}
                    className="animate-crest-float"
                  />
                  <span className="w-full truncate font-display text-xs font-black uppercase sm:text-sm">
                    {visU.nombre}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TODOS LOS CRUCES DE LA LLAVE ACTUAL (separando Final 1° Ascenso de Octavos del Reducido) */}
          {todosCruces.length > 0 && (() => {
            const finalDirecta = todosCruces.find((c) =>
              c.etiqueta?.toUpperCase().includes('1° ASCENSO')
            );
            const crucesLlave = todosCruces.filter((c) => c !== finalDirecta);

            return (
              <div className="space-y-2.5">
                {finalDirecta && (
                  <section className="border-3 border-[#0b1528] bg-amber-100 p-2.5 sm:p-3">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 border-b-2 border-[#0b1528] pb-1">
                      <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-black uppercase text-[#0f2143] sm:text-xs">
                        <Trophy className="h-3.5 w-3.5 text-amber-600" />
                        FINAL DIRECTA POR EL 1° ASCENSO (1° ZONA A vs 1° ZONA B)
                      </span>
                      <span className="font-display text-[9px] font-bold uppercase text-rose-700">
                        El perdedor pasa a Cuartos del Reducido
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-2.5 border-2 border-[#0b1528] bg-amber-300 px-3 py-2 text-sm font-black text-[#0b1528]">
                      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
                        <span className="truncate font-display uppercase">
                          {mapa.get(finalDirecta.localId)?.nombre ?? finalDirecta.localId}
                        </span>
                        {mapa.get(finalDirecta.localId) && (
                          <ClubCrest
                            sigla={mapa.get(finalDirecta.localId)!.sigla}
                            colorPrimario={mapa.get(finalDirecta.localId)!.colorPrimario}
                            colorSecundario={mapa.get(finalDirecta.localId)!.colorSecundario}
                            patron={mapa.get(finalDirecta.localId)!.patronEscudo}
                            escudoUrl={mapa.get(finalDirecta.localId)!.escudoUrl}
                            size={24}
                          />
                        )}
                      </div>
                      <span className="shrink-0 bg-[#0f2143] px-2 py-0.5 font-arcade text-[9px] text-amber-300">
                        VS
                      </span>
                      <div className="flex min-w-0 flex-1 items-center justify-start gap-2 text-left">
                        {mapa.get(finalDirecta.visitanteId) && (
                          <ClubCrest
                            sigla={mapa.get(finalDirecta.visitanteId)!.sigla}
                            colorPrimario={mapa.get(finalDirecta.visitanteId)!.colorPrimario}
                            colorSecundario={mapa.get(finalDirecta.visitanteId)!.colorSecundario}
                            patron={mapa.get(finalDirecta.visitanteId)!.patronEscudo}
                            escudoUrl={mapa.get(finalDirecta.visitanteId)!.escudoUrl}
                            size={24}
                          />
                        )}
                        <span className="truncate font-display uppercase">
                          {mapa.get(finalDirecta.visitanteId)?.nombre ?? finalDirecta.visitanteId}
                        </span>
                      </div>
                    </div>
                  </section>
                )}

                {crucesLlave.length > 0 && (
                  <section className="border-2 border-[#0b1528] bg-[#fffdf7] p-2.5 sm:p-3.5">
                    <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                      <Trophy className="h-4 w-4 text-amber-600" />
                      {finalDirecta
                        ? `Reducido — Octavos de Final (2° a 8° • ${crucesLlave.length} cruces)`
                        : `Cuadro de Cruces de esta Ronda (${crucesLlave.length})`}
                    </div>
                    <div className="space-y-2">
                      {crucesLlave.map((c, idx) => {
                        const l = mapa.get(c.localId);
                        const v = mapa.get(c.visitanteId);
                        const esMio = c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId;
                        return (
                          <div
                            key={`${c.localId}-${c.visitanteId}-${idx}`}
                            className={`flex items-center justify-center gap-2 border-2 border-[#0b1528] px-2.5 py-2 text-xs font-bold sm:text-sm ${
                              esMio
                                ? 'bg-amber-200 text-[#0b1528] shadow-[3px_3px_0px_#0b1528]'
                                : 'bg-[#f6eed8] text-slate-900'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                              <span className="truncate font-display font-black">
                                {l?.nombre ?? c.localId}
                              </span>
                              {l && (
                                <ClubCrest
                                  sigla={l.sigla}
                                  colorPrimario={l.colorPrimario}
                                  colorSecundario={l.colorSecundario}
                                  patron={l.patronEscudo}
                                  escudoUrl={l.escudoUrl}
                                  size={22}
                                />
                              )}
                            </div>
                            <span className="shrink-0 bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
                              VS
                            </span>
                            <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                              {v && (
                                <ClubCrest
                                  sigla={v.sigla}
                                  colorPrimario={v.colorPrimario}
                                  colorSecundario={v.colorSecundario}
                                  patron={v.patronEscudo}
                                  escudoUrl={v.escudoUrl}
                                  size={22}
                                />
                              )}
                              <span className="truncate font-display font-black">
                                {v?.nombre ?? c.visitanteId}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            );
          })()}

          {/* Historial de rondas previas ya jugadas */}
          {estadoPost.historial.length > 0 && (
            <section className="border-2 border-[#0b1528] bg-[#efe4c6] p-2.5 sm:p-3">
              <div className="mb-1.5 font-display text-[10px] font-black uppercase text-[#0f2143]">
                Resultados anteriores en la llave:
              </div>
              <div className="max-h-28 space-y-1 overflow-y-auto text-[11px]">
                {estadoPost.historial.slice(-6).map((h, i) => (
                  <div
                    key={`${h.localId}-${h.visitanteId}-${i}`}
                    className="flex items-center justify-between gap-2 border-b border-dashed border-slate-400 pb-0.5 font-semibold"
                  >
                    <span className="truncate">
                      {h.localNombre} <strong>{h.golesLocal}-{h.golesVisitante}</strong>{' '}
                      {h.visitanteNombre}
                    </span>
                    {h.penalesLocal !== undefined && (
                      <span className="shrink-0 bg-[#0f2143] px-1.5 py-0.2 font-display text-[9px] font-bold text-amber-300">
                        PEN {h.penalesLocal}-{h.penalesVisitante}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            ¡A LA CANCHA! ARMAR EL 11 PARA EL MATA-MATA
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
