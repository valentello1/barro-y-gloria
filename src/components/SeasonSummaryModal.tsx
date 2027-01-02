import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowRight, ArrowUp, Award, Newspaper, Sparkles, Trophy } from 'lucide-react';
import {
  MAX_TEMPORADAS_CARRERA,
  TEMPORADA_INICIAL,
  type ResumenFinTemporada,
} from '../models';
import { nombreCategoria } from '../engine';
import { ConfettiRain } from './ConfettiRain';

interface SeasonSummaryModalProps {
  resumen: ResumenFinTemporada;
  onSiguienteTemporada: () => void;
}

export const SeasonSummaryModal: React.FC<SeasonSummaryModalProps> = ({
  resumen,
  onSiguienteTemporada,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const esApertura = Boolean(resumen.esCierreApertura);
  const hayFestejoGrande =
    resumen.usuarioAscendio ||
    resumen.usuarioSalioCampeon ||
    Boolean(resumen.usuarioGanoCopaArgentina) ||
    Boolean(resumen.usuarioGanoLibertadores) ||
    Boolean(resumen.usuarioClasificoLibertadores);

  let titular = esApertura
    ? `FIN DEL TORNEO APERTURA ${resumen.temporada}`
    : `FIN DE TEMPORADA ${resumen.temporada}`;
  let colorTitular = 'bg-amber-400 text-[#0b1528]';

  if (esApertura) {
    if (resumen.usuarioSalioCampeon) {
      titular = `¡${resumen.clubUsuarioNombre.toUpperCase()} CAMPEÓN DEL APERTURA ${resumen.temporada}!`;
      colorTitular = 'bg-emerald-400 text-[#0b1528]';
    }
  } else if (resumen.usuarioAscendio) {
    titular = `¡ASCENSO HISTÓRICO DE ${resumen.clubUsuarioNombre.toUpperCase()}!`;
    colorTitular = 'bg-emerald-400 text-[#0b1528]';
  } else if (resumen.usuarioSalioCampeon) {
    titular = `¡${resumen.clubUsuarioNombre.toUpperCase()} CAMPEÓN ${resumen.temporada}!`;
    colorTitular = 'bg-amber-400 text-[#0b1528]';
  } else if (resumen.usuarioDescendio) {
    titular = `DESCENSO DE ${resumen.clubUsuarioNombre.toUpperCase()}`;
    colorTitular = 'bg-rose-600 text-white';
  }

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2.5 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      {hayFestejoGrande && <ConfettiRain />}

      <div className="newspaper-bg relative max-h-[95dvh] w-full max-w-3xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        <div className="trapo-ascenso h-2.5 w-full border-b-3 border-[#0b1528]" />

        <div className="bg-navy-retro flex items-center justify-between border-b-4 border-[#0b1528] px-4 py-2.5 text-white sm:px-5">
          <span className="flex items-center gap-2 font-arcade text-[9px] text-amber-300 sm:text-xs">
            <Newspaper className="h-4 w-4" />
            {esApertura
              ? `CIERRE TORNEO APERTURA ${resumen.temporada}`
              : `CAMPEONES Y ASCENSOS • ${resumen.temporada}`}
          </span>
          <Trophy className="h-5 w-5 text-amber-300" />
        </div>

        <div className={`border-b-4 border-[#0b1528] px-4 py-4 text-center sm:px-5 sm:py-5 ${colorTitular}`}>
          {hayFestejoGrande && (
            <div className="mb-2 flex items-center justify-center gap-2">
              <Sparkles className="h-6 w-6 text-[#0b1528]" />
              <div className="animate-trophy-bounce flex h-14 w-14 items-center justify-center border-3 border-[#0b1528] bg-[#0f2143] text-amber-300 shadow-[4px_4px_0px_#0b1528]">
                <Trophy className="h-8 w-8" />
              </div>
              <Sparkles className="h-6 w-6 text-[#0b1528]" />
            </div>
          )}
          <h2 className="font-display text-2xl font-black uppercase tracking-tight sm:text-3xl">
            {titular}
          </h2>
          <p className="mt-1 font-display text-xs font-bold uppercase sm:text-sm">
            {hayFestejoGrande
              ? '¡VUELTA OLÍMPICA, PAPELITOS Y FIESTA ETERNA EN LA TRIBUNA!'
              : resumen.usuarioDescendio &&
                  (resumen.categoriaUsuario === 'B_METRO' ||
                    resumen.categoriaUsuario === 'FEDERAL_A')
                ? `${resumen.clubUsuarioNombre} terminó último y descendió a ${
                    resumen.categoriaUsuario === 'B_METRO'
                      ? 'Primera C'
                      : 'Torneo Regional Amateur'
                  } • Fin de ciclo`
                : `${resumen.clubUsuarioNombre} terminó ${resumen.posicionFinalUsuario}° en fase regular de ${nombreCategoria(resumen.categoriaUsuario)}`}
          </p>
        </div>

        <div className="space-y-3.5 p-3.5 sm:space-y-4 sm:p-6">
          {esApertura ? (
            <>
              <div className="border-3 border-[#0b1528] bg-[#f6eed8] p-4 text-center">
                <div className="mb-2 inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-amber-300 px-3 py-0.5 font-display text-xs font-black uppercase text-[#0b1528]">
                  <Award className="h-4 w-4" />
                  Campeón Torneo Apertura {resumen.temporada}
                </div>
                <div className="font-display text-2xl font-black uppercase text-emerald-800 sm:text-3xl">
                  🏆 {resumen.campeonPrimera}
                </div>
                <p className="mt-2 text-xs font-semibold text-slate-700 sm:text-sm">
                  Finalizó la primera mitad del año. Los ascensos y descensos se definen al cierre
                  del <strong>Torneo Clausura {resumen.temporada}</strong>.
                </p>
              </div>

              <div className="border-2 border-dashed border-[#0b1528] bg-sky-100 px-3.5 py-2.5 text-xs font-bold text-[#0f2143]">
                Se abre el <strong>Mercado de Pases de Invierno (5 semanas)</strong> para reforzar
                tu plantel antes de arrancar el{' '}
                <strong>Torneo Clausura {resumen.temporada}</strong>.
              </div>

              <button
                type="button"
                onClick={onSiguienteTemporada}
                className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 py-3.5 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:py-4 sm:text-lg"
              >
                MERCADO DE INVIERNO Y CLAUSURA {resumen.temporada}
                <ArrowRight className="h-5 w-5" />
              </button>
            </>
          ) : (
            <>
              {/* Cartel especial de felicitación si el usuario clasificó a la Copa Libertadores */}
              {resumen.usuarioClasificoLibertadores && (
                <div className="border-3 border-[#0b1528] bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 px-4 py-3 text-center shadow-[4px_4px_0px_#0b1528]">
                  <div className="font-arcade text-[9px] uppercase text-[#0f2143] sm:text-[10px]">
                    🌎 ¡OBJETIVO CONTINENTAL CUMPLIDO!
                  </div>
                  <div className="mt-1 font-display text-lg font-black uppercase text-[#0b1528] sm:text-2xl">
                    ¡FELICITACIONES! CLASIFICASTE A LA LIBERTADORES {resumen.temporada + 1}
                  </div>
                  <p className="mt-0.5 text-xs font-bold text-[#0f2143] sm:text-sm">
                    {resumen.clubUsuarioNombre} representará a Argentina en América la próxima
                    temporada. ¡Prepará un plantel largo para jugar doble competencia!
                  </p>
                </div>
              )}

              {/* BLOQUE PROTAGONISTA: CAMPEONES Y ASCENSOS BIEN GRANDES */}
              {(resumen.campeonCopaArgentina || resumen.campeonLibertadores) && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {resumen.campeonLibertadores && (
                    <div className="border-3 border-[#0b1528] bg-amber-300 px-3.5 py-2.5 text-center shadow-[4px_4px_0px_#0b1528]">
                      <div className="font-display text-[10px] font-black uppercase tracking-wider text-[#0f2143]">
                        🏆 CAMPEÓN COPA LIBERTADORES {resumen.temporada}
                      </div>
                      <div className="font-display text-lg font-black uppercase text-[#0b1528] sm:text-xl">
                        {resumen.campeonLibertadores}
                      </div>
                    </div>
                  )}
                  {resumen.campeonCopaArgentina && (
                    <div className="border-3 border-[#0b1528] bg-sky-300 px-3.5 py-2.5 text-center shadow-[4px_4px_0px_#0b1528]">
                      <div className="font-display text-[10px] font-black uppercase tracking-wider text-[#0f2143]">
                        🏆 CAMPEÓN COPA ARGENTINA {resumen.temporada}
                      </div>
                      <div className="font-display text-lg font-black uppercase text-[#0b1528] sm:text-xl">
                        {resumen.campeonCopaArgentina}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {resumen.clasificadosLibertadoresSiguiente &&
                resumen.clasificadosLibertadoresSiguiente.length > 0 && (
                  <div className="border-2 border-[#0b1528] bg-[#efe4c6] px-3 py-2 text-center text-xs font-bold text-[#0f2143]">
                    <strong>🌎 Clasificados a Libertadores {resumen.temporada + 1}:</strong>{' '}
                    {resumen.clasificadosLibertadoresSiguiente.join(' • ')}
                  </div>
                )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Primera División */}
                <div className="border-3 border-[#0b1528] bg-[#fffdf7] p-3.5 shadow-[4px_4px_0px_#0b1528]">
                  <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                    <Award className="h-4 w-4 text-amber-600" />
                    Liga Profesional (Primera)
                  </div>
                  <div className="space-y-1.5">
                    <div className="border-2 border-[#0b1528] bg-amber-200 px-2.5 py-1.5">
                      <div className="font-display text-[10px] font-black uppercase text-slate-700">
                        🏆 Campeón Apertura
                      </div>
                      <div className="font-display text-base font-black uppercase text-[#0b1528] sm:text-lg">
                        {resumen.campeonAperturaPrimera ?? resumen.campeonPrimera}
                      </div>
                    </div>
                    <div className="border-2 border-[#0b1528] bg-amber-300 px-2.5 py-1.5">
                      <div className="font-display text-[10px] font-black uppercase text-slate-700">
                        🏆 Campeón Clausura
                      </div>
                      <div className="font-display text-base font-black uppercase text-[#0b1528] sm:text-lg">
                        {resumen.campeonClausuraPrimera ?? resumen.campeonPrimera}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] font-bold text-rose-700">
                    <ArrowDown className="mr-0.5 inline h-3.5 w-3.5" />
                    Bajan a B Nacional: {resumen.descendidosPrimera.map((c) => c.nombre).join(', ') || '—'}
                  </div>
                </div>

                {/* Primera Nacional */}
                <div className="border-3 border-[#0b1528] bg-[#fffdf7] p-3.5 shadow-[4px_4px_0px_#0b1528]">
                  <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                    <Trophy className="h-4 w-4 text-emerald-700" />
                    Primera Nacional (B Nacional)
                  </div>
                  <div className="border-2 border-[#0b1528] bg-emerald-300 px-2.5 py-2">
                    <div className="inline-flex items-center gap-1 font-display text-[10px] font-black uppercase text-[#0b1528]">
                      <ArrowUp className="h-3.5 w-3.5" />
                      ASCIENDEN A PRIMERA DIVISIÓN
                    </div>
                    <div className="mt-0.5 font-display text-base font-black uppercase text-[#0b1528] sm:text-lg">
                      {resumen.ascendidosBNacional.map((c) => c.nombre).join(' • ') || '—'}
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] font-bold text-rose-700">
                    <ArrowDown className="mr-0.5 inline h-3.5 w-3.5" />
                    Descienden (4):{' '}
                    {resumen.descendidosBNacional
                      .map((c) => `${c.nombre} (${c.destino === 'B_METRO' ? 'B Metro' : 'Fed. A'})`)
                      .join(', ') || '—'}
                  </div>
                </div>

                {/* B Metropolitana */}
                <div className="border-3 border-[#0b1528] bg-[#fffdf7] p-3 shadow-[4px_4px_0px_#0b1528]">
                  <div className="mb-1.5 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                    <Trophy className="h-4 w-4 text-sky-700" />
                    Primera B Metropolitana
                  </div>
                  <div className="border-2 border-[#0b1528] bg-sky-200 px-2.5 py-1.5">
                    <div className="inline-flex items-center gap-1 font-display text-[10px] font-black uppercase text-[#0f2143]">
                      <ArrowUp className="h-3.5 w-3.5" />
                      Ascienden a B Nacional
                    </div>
                    <div className="font-display text-base font-black uppercase text-[#0b1528]">
                      {resumen.ascendidosBMetro.map((c) => c.nombre).join(' • ') || '—'}
                    </div>
                  </div>
                </div>

                {/* Torneo Federal A */}
                <div className="border-3 border-[#0b1528] bg-[#fffdf7] p-3 shadow-[4px_4px_0px_#0b1528]">
                  <div className="mb-1.5 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                    <Trophy className="h-4 w-4 text-amber-600" />
                    Torneo Federal A
                  </div>
                  <div className="border-2 border-[#0b1528] bg-amber-200 px-2.5 py-1.5">
                    <div className="inline-flex items-center gap-1 font-display text-[10px] font-black uppercase text-[#0f2143]">
                      <ArrowUp className="h-3.5 w-3.5" />
                      Ascienden a B Nacional
                    </div>
                    <div className="font-display text-base font-black uppercase text-[#0b1528]">
                      {resumen.ascendidosFederalA.map((c) => c.nombre).join(' • ') || '—'}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onSiguienteTemporada}
                className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 py-3.5 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:py-4 sm:text-lg"
              >
                {resumen.temporada >= TEMPORADA_INICIAL + MAX_TEMPORADAS_CARRERA - 1
                  ? `VER RECORRIDO FINAL DE CARRERA (${MAX_TEMPORADAS_CARRERA} TEMPORADAS)`
                  : `ARRANCAR TEMPORADA ${resumen.temporada + 1}`}
                <ArrowRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
