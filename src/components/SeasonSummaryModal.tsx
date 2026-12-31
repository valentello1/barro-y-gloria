import React from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Award, Newspaper, Trophy } from 'lucide-react';
import type { ResumenFinTemporada } from '../models';
import { nombreCategoria } from '../engine';

interface SeasonSummaryModalProps {
  resumen: ResumenFinTemporada;
  onSiguienteTemporada: () => void;
}

export const SeasonSummaryModal: React.FC<SeasonSummaryModalProps> = ({
  resumen,
  onSiguienteTemporada,
}) => {
  let titular = `FIN DE TEMPORADA ${resumen.temporada}`;
  let colorTitular = 'bg-amber-400 text-[#0b1528]';

  if (resumen.usuarioAscendio) {
    titular = `¡ASCENSO HISTÓRICO DE ${resumen.clubUsuarioNombre.toUpperCase()}!`;
    colorTitular = 'bg-emerald-400 text-[#0b1528]';
  } else if (resumen.usuarioSalioCampeon) {
    titular = `¡${resumen.clubUsuarioNombre.toUpperCase()} CAMPEÓN ${resumen.temporada}!`;
    colorTitular = 'bg-amber-400 text-[#0b1528]';
  } else if (resumen.usuarioDescendio) {
    titular = `DESCENSO DE ${resumen.clubUsuarioNombre.toUpperCase()}`;
    colorTitular = 'bg-rose-600 text-white';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[92vh] w-full max-w-3xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        <div className="trapo-ascenso h-3 w-full border-b-3 border-[#0b1528]" />

        <div className="bg-navy-retro flex items-center justify-between border-b-4 border-[#0b1528] px-4 py-3 text-white sm:px-5">
          <span className="flex items-center gap-2 font-arcade text-[9px] text-amber-300 sm:text-xs">
            <Newspaper className="h-4 w-4" />
            SUPLEMENTO ESPECIAL • BALANCE {resumen.temporada}
          </span>
          <Trophy className="h-5 w-5 text-amber-300" />
        </div>

        <div className={`border-b-4 border-[#0b1528] px-5 py-4 text-center ${colorTitular}`}>
          <h2 className="font-display text-2xl font-black uppercase tracking-tight sm:text-3xl">
            {titular}
          </h2>
          <p className="mt-1 font-display text-xs font-bold uppercase sm:text-sm">
            {resumen.clubUsuarioNombre} terminó {resumen.posicionFinalUsuario}° en{' '}
            {nombreCategoria(resumen.categoriaUsuario)}
          </p>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {/* Resumen de ascensos y descensos de todas las categorías */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Primera División */}
            <div className="border-2 border-[#0b1528] bg-[#f6eed8] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                <Award className="h-4 w-4 text-amber-600" />
                Liga Profesional (Primera)
              </div>
              <div className="text-xs font-bold text-[#0b1528]">
                🏆 Campeón: <span className="text-emerald-800">{resumen.campeonPrimera}</span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-rose-700">
                <span className="inline-flex items-center gap-1 font-bold">
                  <ArrowDown className="h-3.5 w-3.5" /> Descienden a B Nacional:
                </span>{' '}
                {resumen.descendidosPrimera.map((c) => c.nombre).join(', ') || '—'}
              </div>
            </div>

            {/* Primera Nacional */}
            <div className="border-2 border-[#0b1528] bg-[#f6eed8] p-3.5">
              <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                <Trophy className="h-4 w-4 text-emerald-700" />
                Primera Nacional (B Nacional)
              </div>
              <div className="text-xs font-bold text-emerald-800">
                <span className="inline-flex items-center gap-1">
                  <ArrowUp className="h-3.5 w-3.5" /> Ascienden a Primera:
                </span>{' '}
                {resumen.ascendidosBNacional.map((c) => c.nombre).join(' y ') || '—'}
              </div>
              <div className="mt-1.5 text-xs font-semibold text-rose-700">
                <span className="inline-flex items-center gap-1 font-bold">
                  <ArrowDown className="h-3.5 w-3.5" /> Descienden a B Metro:
                </span>{' '}
                {resumen.descendidosBNacional.map((c) => c.nombre).join(', ') || '—'}
              </div>
            </div>

            {/* B Metropolitana */}
            <div className="border-2 border-[#0b1528] bg-[#f6eed8] p-3.5 sm:col-span-2">
              <div className="mb-1.5 flex items-center gap-1.5 border-b-2 border-[#0b1528] pb-1 font-display text-xs font-black uppercase text-[#0f2143]">
                <Trophy className="h-4 w-4 text-sky-700" />
                Primera B Metropolitana
              </div>
              <div className="text-xs font-bold text-emerald-800">
                <span className="inline-flex items-center gap-1">
                  <ArrowUp className="h-3.5 w-3.5" /> Ascienden a Primera Nacional:
                </span>{' '}
                {resumen.ascendidosBMetro.map((c) => c.nombre).join(' y ') || '—'}
              </div>
            </div>
          </div>

          <div className="border-2 border-dashed border-[#0b1528] bg-sky-100 px-3.5 py-2.5 text-xs font-bold text-[#0f2143]">
            Al iniciar la <strong>Temporada {resumen.temporada + 1}</strong>, se aplican todos los
            ascensos y descensos, los jugadores cumplen 1 año más, vencen los préstamos y se abre
            una nueva ventana de 5 semanas de Mercado de Pases.
          </div>

          <button
            type="button"
            onClick={onSiguienteTemporada}
            className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-2.5 bg-amber-400 py-4 font-display text-base font-black uppercase tracking-wider text-[#0b1528] sm:text-lg"
          >
            ARRANCAR TEMPORADA {resumen.temporada + 1}
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
