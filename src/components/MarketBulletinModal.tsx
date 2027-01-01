import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Newspaper, Search, Wallet, X } from 'lucide-react';
import type { BoletinMercadoSemanal } from '../models';

interface MarketBulletinModalProps {
  boletin: BoletinMercadoSemanal;
  totalSemanasMercado?: number;
  totalOfertasDisponibles: number;
  onIrAScouting: () => void;
  onIrAOfertas: () => void;
  onCerrar: () => void;
}

export const MarketBulletinModal: React.FC<MarketBulletinModalProps> = ({
  boletin,
  totalSemanasMercado = 5,
  totalOfertasDisponibles,
  onIrAScouting,
  onIrAOfertas,
  onCerrar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const cantScouting = boletin.nuevosReportes.length;
  const cantOfertasNuevas = boletin.nuevasOfertas.length;
  const hayOfertasParaVer = totalOfertasDisponibles > 0 || cantOfertasNuevas > 0;

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative w-full max-w-md overflow-hidden border-4 border-[#0b1528] shadow-[8px_8px_0px_#0b1528]">
        {/* Cabecera azul oscuro */}
        <div className="bg-navy-retro flex items-center justify-between gap-2 border-b-3 border-[#0b1528] px-3.5 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-amber-300" />
            <span className="font-arcade text-[8px] text-amber-300 sm:text-[10px]">
              MERCADO • SEMANA {boletin.semanaMercado}/{totalSemanasMercado}
            </span>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="cursor-pointer border-2 border-white bg-[#1c3b73] p-1 text-white hover:bg-rose-600"
            aria-label="Cerrar boletín"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b-3 border-[#0b1528] bg-sky-400 px-3.5 py-2 text-center text-[#0b1528]">
          <h2 className="font-display text-base font-black uppercase sm:text-lg">
            Resumen Semanal • {boletin.etiquetaFecha}
          </h2>
        </div>

        <div className="space-y-3 p-3.5 sm:p-4">
          {/* Bloque 1: Cantidad encontrada por Scouting */}
          <div className="flex items-center justify-between gap-3 border-3 border-[#0b1528] bg-sky-100 px-3.5 py-3 shadow-[3px_3px_0px_#0b1528]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-[#0f2143] text-amber-300">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-[10px] font-black uppercase text-sky-900">
                  Informes de Scouting
                </div>
                <div className="font-display text-sm font-black text-[#0b1528]">
                  {cantScouting === 0
                    ? 'Sin jugadores nuevos'
                    : cantScouting === 1
                      ? '1 jugador encontrado'
                      : `${cantScouting} jugadores encontrados`}
                </div>
              </div>
            </div>
            <span className="border-2 border-[#0b1528] bg-amber-300 px-2.5 py-1 font-score text-2xl leading-none font-bold text-[#0b1528]">
              {cantScouting}
            </span>
          </div>

          {/* Bloque 2: Cantidad de Ofertas Recibidas */}
          <div className="flex items-center justify-between gap-3 border-3 border-[#0b1528] bg-emerald-100 px-3.5 py-3 shadow-[3px_3px_0px_#0b1528]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-emerald-600 text-white">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-[10px] font-black uppercase text-emerald-900">
                  Ofertas Recibidas
                </div>
                <div className="font-display text-sm font-black text-[#0b1528]">
                  {cantOfertasNuevas === 0
                    ? 'Sin ofertas nuevas esta semana'
                    : cantOfertasNuevas === 1
                      ? '1 oferta nueva en la sede'
                      : `${cantOfertasNuevas} ofertas nuevas en la sede`}
                </div>
              </div>
            </div>
            <span
              className={`border-2 border-[#0b1528] px-2.5 py-1 font-score text-2xl leading-none font-bold ${
                cantOfertasNuevas > 0
                  ? 'bg-emerald-400 text-[#0b1528]'
                  : 'bg-white text-slate-500'
              }`}
            >
              {cantOfertasNuevas}
            </span>
          </div>

          {/* Aviso de jugadores transferibles desde Plantel */}
          <div className="border-2 border-dashed border-[#0b1528] bg-amber-100 px-3 py-2 text-center text-[11px] font-bold leading-snug text-[#0f2143]">
            💡 <strong>Tip de mercado:</strong> Podés marcar hasta <strong>3 jugadores en venta</strong>{' '}
            desde la pestaña <strong>Plantel</strong> para recibir más ofertas por ellos.
          </div>

          {/* 3 botones de acción claros */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onIrAScouting}
              className="retro-btn flex cursor-pointer items-center justify-center gap-1.5 bg-sky-400 py-2.5 font-display text-xs font-black uppercase text-[#0b1528]"
            >
              <Search className="h-4 w-4" />
              Ir a Scouting
            </button>

            <button
              type="button"
              disabled={!hayOfertasParaVer}
              onClick={onIrAOfertas}
              className={`retro-btn flex items-center justify-center gap-1.5 py-2.5 font-display text-xs font-black uppercase ${
                hayOfertasParaVer
                  ? 'cursor-pointer bg-emerald-400 text-[#0b1528]'
                  : 'cursor-not-allowed bg-slate-200 text-slate-500'
              }`}
            >
              <Wallet className="h-4 w-4" />
              Ver Ofertas
            </button>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn flex w-full cursor-pointer items-center justify-center gap-1.5 bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528]"
          >
            CONTINUAR
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
