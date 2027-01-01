import React from 'react';
import { Banknote, Check, Newspaper, Search, Wallet, X } from 'lucide-react';
import type { BoletinMercadoSemanal } from '../models';
import { ClubCrest } from './ClubCrest';
import { badgePosicion, formatearPlata } from './uiHelpers';

interface MarketBulletinModalProps {
  boletin: BoletinMercadoSemanal;
  puedeVender: boolean;
  onAceptarOferta: (ofertaId: string) => void;
  onRechazarOferta: (ofertaId: string) => void;
  onCerrar: () => void;
}

export const MarketBulletinModal: React.FC<MarketBulletinModalProps> = ({
  boletin,
  puedeVender,
  onAceptarOferta,
  onRechazarOferta,
  onCerrar,
}) => {
  const { nuevasOfertas } = boletin;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[92vh] w-full max-w-3xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera azul oscuro */}
        <div className="bg-navy-retro flex items-center justify-between gap-2 border-b-4 border-[#0b1528] px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-2">
            <Newspaper className="h-5 w-5 text-amber-300" />
            <span className="font-arcade text-[9px] text-amber-300 sm:text-xs">
              MERCADO DE PASES • {boletin.etiquetaFecha.toUpperCase()}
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

        <div className="border-b-4 border-[#0b1528] bg-sky-400 px-4 py-2.5 text-center text-[#0b1528]">
          <h2 className="font-display text-lg font-black uppercase sm:text-2xl">
            NOVEDADES DE PRETEMPORADA (SEMANA {boletin.semanaMercado} DE 5)
          </h2>
        </div>

        <div className="space-y-5 p-4 sm:p-6">
          {/* Bloque 1: Avances de Scouting */}
          <section className="retro-card-sm bg-[#f6eed8] p-4">
            <div className="mb-3 flex items-center gap-2 border-b-2 border-[#0b1528] pb-1.5 font-display text-xs font-black uppercase tracking-wider text-[#0f2143]">
              <Search className="h-4 w-4 text-sky-700" />
              Informes de Scouting Recibidos ({boletin.nuevosReportes.length})
            </div>

            {boletin.nuevosReportes.length === 0 ? (
              <p className="text-xs font-semibold text-slate-700 sm:text-sm">
                Esta semana no llegaron informes nuevos. Entrá a la pestaña{' '}
                <strong>Scouting</strong> para activar tus ojeadores por filtros o mandar a ojear
                hasta 3 jugadores de otros equipos.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {boletin.nuevosReportes.map((rep) => (
                  <div
                    key={rep.id}
                    className="border-2 border-[#0b1528] bg-sky-100 p-3 text-[#0b1528]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`border-2 px-1.5 py-0.5 font-display text-[10px] font-bold ${badgePosicion(
                          rep.posicion
                        )}`}
                      >
                        {rep.posicion}
                      </span>
                      <span className="border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-score text-lg leading-none font-bold">
                        {rep.valoracion.toFixed(1)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <ClubCrest
                        sigla={rep.clubOrigenSigla}
                        colorPrimario={rep.clubOrigenColorPrimario}
                        colorSecundario={rep.clubOrigenColorSecundario}
                        patron={rep.clubOrigenPatronEscudo}
                        escudoUrl={rep.clubOrigenEscudoUrl}
                        size={28}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-black leading-tight">
                          {rep.jugadorNombre}
                        </div>
                        <div className="truncate text-[11px] font-semibold text-slate-700">
                          {rep.clubOrigenNombre} • {rep.edad} años
                        </div>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs italic text-slate-800">
                      &ldquo;{rep.notaOjeador}&rdquo;
                    </p>
                    <div className="mt-2 flex items-center justify-between border-t border-dashed border-slate-500 pt-1.5 text-[11px] font-bold">
                      <span>Valor: {formatearPlata(rep.valorMercado)}</span>
                      <span>Sueldo: {formatearPlata(rep.salarioSemanal)}/sem</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Bloque 2: Múltiples Ofertas recibidas por jugadores */}
          <section className="retro-card-sm bg-[#f6eed8] p-4">
            <div className="mb-3 flex items-center gap-2 border-b-2 border-[#0b1528] pb-1.5 font-display text-xs font-black uppercase tracking-wider text-[#0f2143]">
              <Wallet className="h-4 w-4 text-emerald-700" />
              Ofertas Recibidas en la Sede ({nuevasOfertas.length})
            </div>

            {nuevasOfertas.length === 0 ? (
              <p className="text-sm font-semibold text-slate-700">
                Esta semana no llegaron ofertas formales por jugadores de tu plantel.
              </p>
            ) : (
              <div className="space-y-4">
                {nuevasOfertas.map((of) => (
                  <div key={of.id} className="border-3 border-[#0b1528] bg-[#efe4c6] p-4">
                    <div className="flex items-center gap-3 border-b-2 border-[#0b1528] pb-2.5">
                      <ClubCrest
                        sigla={of.clubOferenteSigla}
                        colorPrimario={of.clubOferenteColorPrimario}
                        colorSecundario={of.clubOferenteColorSecundario}
                        patron={of.clubOferentePatronEscudo}
                        escudoUrl={of.clubOferenteEscudoUrl}
                        size={42}
                      />
                      <div>
                        <span className="font-display text-[11px] font-bold uppercase text-slate-600">
                          Oferta formal de:
                        </span>
                        <div className="font-display text-base font-black uppercase text-[#0b1528]">
                          {of.clubOferenteNombre}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <span
                        className={`border-2 px-1.5 py-0.5 font-display text-xs font-bold ${badgePosicion(
                          of.posicion
                        )}`}
                      >
                        {of.posicion}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-base font-black leading-tight text-[#0b1528] sm:text-lg">
                          {of.jugadorNombre}
                        </div>
                        <div className="text-[11px] font-bold text-slate-700">
                          {of.edad} años
                        </div>
                      </div>
                      <span className="ml-auto border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-score text-xl leading-none font-bold">
                        {of.valoracion.toFixed(1)}
                      </span>
                    </div>

                    <div className="bg-navy-retro mt-3 border-3 border-[#0b1528] px-4 py-3 text-center shadow-[3px_3px_0px_#10b981]">
                      <div className="font-display text-[10px] font-bold uppercase tracking-widest text-amber-300">
                        MONTO DE LA TRANSFERENCIA
                      </div>
                      <div className="font-score text-4xl leading-none font-bold tracking-wide text-emerald-400 sm:text-5xl">
                        {formatearPlata(of.montoOfrecido)}{' '}
                        <span className="text-xl text-emerald-200">USD</span>
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-sky-300">
                        <Banknote className="h-3.5 w-3.5" />
                        Libera +{formatearPlata(of.salarioLiberado)}/sem en Presupuesto Salarial
                      </div>
                    </div>

                    {of.estado === 'PENDIENTE' ? (
                      <div className="mt-3.5 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={!puedeVender}
                          onClick={() => onAceptarOferta(of.id)}
                          className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-emerald-400 px-4 py-2.5 font-display text-xs font-black uppercase text-[#0b1528] sm:text-sm"
                        >
                          <Check className="h-4 w-4" />
                          {puedeVender ? 'Aceptar Venta' : 'Plantel mínimo (12)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRechazarOferta(of.id)}
                          className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-rose-600 px-4 py-2.5 font-display text-xs font-black uppercase text-white sm:text-sm"
                        >
                          <X className="h-4 w-4" />
                          Rechazar Oferta
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`mt-3 border-2 border-[#0b1528] px-3 py-2 text-center font-display text-xs font-black uppercase ${
                          of.estado === 'ACEPTADA'
                            ? 'bg-emerald-300 text-[#0b1528]'
                            : 'bg-slate-300 text-slate-700'
                        }`}
                      >
                        {of.estado === 'ACEPTADA'
                          ? '✓ VENTA CONFIRMADA — PRESUPUESTOS ACTUALIZADOS'
                          : '✕ OFERTA RECHAZADA — EL JUGADOR SIGUE EN EL CLUB'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            CONTINUAR CON LA PRETEMPORADA
          </button>
        </div>
      </div>
    </div>
  );
};
