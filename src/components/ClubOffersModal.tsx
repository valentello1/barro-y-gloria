import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Briefcase, CheckCircle2, Sparkles, Star, Trophy, Wallet } from 'lucide-react';
import { Club, type Categoria } from '../models';
import { nombreCategoria, soundEngine } from '../engine';
import { ClubCrest } from './ClubCrest';
import { StarRating } from './StarRating';
import { etiquetaObjetivo, formatearPlata, textoContraste } from './uiHelpers';

export interface OfertaClubFinTemporada {
  club: Club;
  categoriaProxima: Categoria;
  motivo: string;
}

interface ClubOffersModalProps {
  nombreDT: string;
  temporadaQueTermina: number;
  clubActual: Club;
  categoriaProximaActual: Categoria;
  motivoResumen: string;
  ofertasOtrosClubes: OfertaClubFinTemporada[];
  onRenovarClubActual: () => void;
  onAceptarOtroClub: (clubId: string) => void;
}

export const ClubOffersModal: React.FC<ClubOffersModalProps> = ({
  nombreDT,
  temporadaQueTermina,
  clubActual,
  categoriaProximaActual,
  motivoResumen,
  ofertasOtrosClubes,
  onRenovarClubActual,
  onAceptarOtroClub,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const textoActual = textoContraste(clubActual.colorPrimario);

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative flex max-h-[95dvh] w-full max-w-3xl flex-col overflow-hidden border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera */}
        <div className="bg-navy-retro flex shrink-0 items-center justify-between gap-2 border-b-4 border-[#0b1528] px-3.5 py-2.5 text-white sm:px-5 sm:py-3">
          <div className="flex items-center gap-2">
            <Briefcase className="h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <div className="font-arcade text-[8px] text-amber-300 sm:text-[10px]">
                MERCADO DE DTs • FIN {temporadaQueTermina}
              </div>
              <div className="font-display text-xs font-bold text-sky-200 sm:text-sm">
                ¿Seguís en {clubActual.nombre} o cambiás de club, {nombreDT}?
              </div>
            </div>
          </div>
          <Sparkles className="h-5 w-5 shrink-0 text-amber-300" />
        </div>

        {/* Motivo según rendimiento */}
        <div className="shrink-0 border-b-3 border-[#0b1528] bg-amber-300 px-3.5 py-2 text-center font-display text-xs font-black uppercase text-[#0b1528] sm:text-sm">
          {motivoResumen}
        </div>

        {/* Cuerpo scrollable */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-3 sm:space-y-4 sm:p-5">
          {/* Opción principal: RENOVAR con tu club actual */}
          <section className="overflow-hidden border-3 border-[#0b1528] bg-[#fffdf7] shadow-[4px_4px_0px_#0b1528]">
            <div
              className="relative flex items-center justify-between gap-3 border-b-2 border-[#0b1528] px-3 py-2.5 sm:px-4"
              style={{
                backgroundColor: clubActual.colorPrimario,
                color: textoActual,
              }}
            >
              <div
                className="absolute right-0 bottom-0 left-0 h-1.5"
                style={{ backgroundColor: clubActual.colorSecundario }}
              />
              <div className="flex min-w-0 items-center gap-2.5">
                <ClubCrest
                  sigla={clubActual.sigla}
                  colorPrimario={clubActual.colorPrimario}
                  colorSecundario={clubActual.colorSecundario}
                  patron={clubActual.patronEscudo}
                  escudoUrl={clubActual.escudoUrl}
                  size={44}
                />
                <div className="min-w-0">
                  <span className="inline-block border border-[#0b1528] bg-emerald-400 px-1.5 py-0.2 font-arcade text-[7px] uppercase text-[#0b1528]">
                    TU CLUB ACTUAL
                  </span>
                  <h3 className="truncate font-display text-base font-black uppercase leading-tight sm:text-xl">
                    {clubActual.nombre}
                  </h3>
                  <div className="font-display text-[11px] font-bold uppercase opacity-95">
                    {nombreCategoria(categoriaProximaActual)} • Temporada {temporadaQueTermina + 1}
                  </div>
                </div>
              </div>
              <div className="hidden shrink-0 border-2 border-[#0b1528] bg-[#fffdf7] px-2 py-0.5 sm:block">
                <StarRating estrellas={clubActual.estrellas} size={13} />
              </div>
            </div>

            <div className="flex flex-col items-stretch justify-between gap-2.5 bg-[#f6eed8] p-3 sm:flex-row sm:items-center sm:px-4">
              <p className="text-xs font-bold text-slate-800 sm:text-sm">
                La dirigencia te ofrece <strong>renovar tu contrato</strong> para dirigir la
                temporada {temporadaQueTermina + 1} y pasar a definir las renovaciones del plantel.
              </p>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onRenovarClubActual();
                }}
                className="retro-btn animate-sim-pulse flex shrink-0 cursor-pointer items-center justify-center gap-1.5 bg-emerald-400 px-4 py-2.5 font-display text-xs font-black uppercase text-[#0b1528] sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4" />
                RENOVAR EN {clubActual.sigla}
              </button>
            </div>
          </section>

          {/* Ofertas de otros clubes */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 font-display text-xs font-black uppercase tracking-wide text-[#0f2143] sm:text-sm">
              <Trophy className="h-4 w-4 text-amber-600" />
              Ofertas de otros clubes ({ofertasOtrosClubes.length})
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {ofertasOtrosClubes.map(({ club, categoriaProxima, motivo }) => {
                const textoHdr = textoContraste(club.colorPrimario);
                const obj = etiquetaObjetivo(club.objetivo, categoriaProxima);
                return (
                  <article
                    key={club.id}
                    className="flex flex-col overflow-hidden border-3 border-[#0b1528] bg-[#fffdf7] shadow-[3px_3px_0px_#0b1528]"
                  >
                    <div
                      className="relative flex items-center gap-2 border-b-2 border-[#0b1528] px-2.5 py-2"
                      style={{
                        backgroundColor: club.colorPrimario,
                        color: textoHdr,
                      }}
                    >
                      <div
                        className="absolute right-0 bottom-0 left-0 h-1"
                        style={{ backgroundColor: club.colorSecundario }}
                      />
                      <ClubCrest
                        sigla={club.sigla}
                        colorPrimario={club.colorPrimario}
                        colorSecundario={club.colorSecundario}
                        patron={club.patronEscudo}
                        escudoUrl={club.escudoUrl}
                        size={36}
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate font-display text-sm font-black uppercase leading-tight">
                          {club.nombre}
                        </h4>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="border border-[#0b1528] bg-sky-300 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528]">
                            {nombreCategoria(categoriaProxima)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 border border-[#0b1528] bg-[#fffdf7] px-1 py-0.2 font-score text-xs font-bold text-[#0b1528]">
                            <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-500" />
                            {club.valoracionGeneral.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col gap-2 bg-[#f6eed8] p-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className={`border border-[#0b1528] px-1.5 py-0.5 text-[9px] font-black uppercase ${obj.color}`}>
                          {obj.texto}
                        </span>
                        <span className="inline-flex items-center gap-1 font-score text-base leading-none font-bold text-emerald-800">
                          <Wallet className="h-3.5 w-3.5" />
                          {formatearPlata(club.presupuestoFichajes)}
                        </span>
                      </div>

                      <p className="text-[11px] font-semibold leading-snug text-slate-700">
                        {motivo}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playOferta();
                          onAceptarOtroClub(club.id);
                        }}
                        className="retro-btn mt-auto flex w-full cursor-pointer items-center justify-center gap-1.5 bg-amber-400 py-2 font-display text-xs font-black uppercase text-[#0b1528]"
                      >
                        FIRMAR CON {club.sigla}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
