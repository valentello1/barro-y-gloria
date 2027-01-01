import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Megaphone, Trophy } from 'lucide-react';
import { Club } from '../models';
import { etiquetaZona, nombreCategoria } from '../engine';
import { ClubCrest } from './ClubCrest';
import { etiquetaObjetivo, textoContraste } from './uiHelpers';

interface ClubIntroModalProps {
  nombreDT: string;
  fotoDT?: string;
  club: Club;
  onComenzar: () => void;
}

function generarArenga(nombreDT: string, club: Club): {
  titulo: string;
  mensaje: string;
} {
  if (club.categoria === 'PRIMERA' && club.popularidad >= 90) {
    return {
      titulo: `¡BIENVENIDO A UN GIGANTE, ${nombreDT.toUpperCase()}!`,
      mensaje: `Te ponés el buzo de ${club.nombre}, donde empatar ya te pone en tapa. La hinchada exige pelear bien arriba desde la primera fecha.`,
    };
  }

  if (club.categoria === 'PRIMERA') {
    return {
      titulo: `¡EL VESTUARIO ES TUYO, ${nombreDT.toUpperCase()}!`,
      mensaje: `Llegaste a ${club.nombre} en Primera. Cada fecha es una batalla y los clásicos paralizan el barrio. A hacerse fuerte de local.`,
    };
  }

  if (club.popularidad >= 68) {
    return {
      titulo: `¡EL CLUB MÁS POPULAR DE LA ZONA, ${nombreDT.toUpperCase()}!`,
      mensaje: `La gente de ${club.nombre} llena la popular y te exige dejar todo. En el ascenso se gana con piernas, táctica y cabeza fría.`,
    };
  }

  if (club.objetivo === 'PERMANENCIA') {
    return {
      titulo: `¡AGARRASTE UN FIERRO CALIENTE, ${nombreDT.toUpperCase()}!`,
      mensaje: `En ${club.nombre} no sobran los billetes, pero sobra corazón. Buscá préstamos inteligentes y hacé de tu cancha una fortaleza.`,
    };
  }

  return {
    titulo: `¡BIENVENIDO AL BARRO, ${nombreDT.toUpperCase()}!`,
    mensaje: `Firmaste con ${club.nombre} en ${nombreCategoria(
      club.categoria
    )}. Viajes en micro y partidos ásperos: si hacés una buena campaña, la hinchada no te olvida más.`,
  };
}

export const ClubIntroModal: React.FC<ClubIntroModalProps> = ({
  nombreDT,
  fotoDT,
  club,
  onComenzar,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const arenga = generarArenga(nombreDT, club);
  const objetivo = etiquetaObjetivo(club.objetivo, club.categoria);
  const textoBanner = textoContraste(club.colorPrimario);

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-2.5 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[95dvh] w-full max-w-lg overflow-y-auto border-4 border-[#0b1528] shadow-[8px_8px_0px_#0b1528]">
        {/* Cabecera compacta con los colores del club y el escudo */}
        <div
          className="relative flex items-center gap-3 border-b-4 border-[#0b1528] px-4 py-3.5 sm:px-5 sm:py-4"
          style={{
            backgroundColor: club.colorPrimario,
            color: textoBanner,
          }}
        >
          <div
            className="absolute right-0 bottom-0 left-0 h-1.5"
            style={{ backgroundColor: club.colorSecundario }}
          />
          <div className="shrink-0">
            <ClubCrest
              sigla={club.sigla}
              colorPrimario={club.colorPrimario}
              colorSecundario={club.colorSecundario}
              patron={club.patronEscudo}
              escudoUrl={club.escudoUrl}
              size={58}
              className="animate-crest-float"
            />
          </div>
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-arcade text-[7px] text-amber-300 sm:text-[8px]">
              <Megaphone className="h-3 w-3" />
              PRESENTACIÓN DEL DT
            </span>
            <h2 className="mt-1 truncate font-display text-xl font-black uppercase leading-tight sm:text-2xl">
              {club.nombre}
            </h2>
            <p className="truncate font-display text-[11px] font-bold uppercase opacity-95 sm:text-xs">
              {nombreCategoria(club.categoria)}
              {club.zona !== 'UNICA' ? ` • ${etiquetaZona(club.zona)}` : ''}
            </p>
          </div>
        </div>

        {/* Cuerpo compacto: Bienvenida + Objetivo + Advertencia */}
        <div className="space-y-3 p-3.5 sm:p-5">
          {/* Bienvenida / Arenga */}
          <div className="flex items-start gap-2.5 border-3 border-[#0b1528] bg-[#f6eed8] p-3 shadow-[3px_3px_0px_#0b1528]">
            {fotoDT && (
              <img
                src={fotoDT}
                alt={nombreDT}
                className="h-12 w-12 shrink-0 border-2 border-[#0b1528] object-cover sm:h-14 sm:w-14"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
            <div className="min-w-0">
              <h3 className="font-display text-sm font-black uppercase leading-tight text-[#0f2143] sm:text-base">
                {arenga.titulo}
              </h3>
              <p className="mt-1 text-xs leading-snug font-semibold text-slate-800 sm:text-sm">
                &ldquo;{arenga.mensaje}&rdquo;
              </p>
            </div>
          </div>

          {/* Objetivo de la temporada */}
          <div className="bg-navy-retro flex items-center justify-between gap-2 border-3 border-[#0b1528] px-3.5 py-2.5 text-white shadow-[3px_3px_0px_#facc15]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-400 text-[#0b1528]">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <div className="font-arcade text-[7px] uppercase text-sky-300 sm:text-[8px]">
                  OBJETIVO DE LA TEMPORADA
                </div>
                <div className="font-display text-lg font-black uppercase leading-tight text-amber-300 sm:text-xl">
                  {objetivo.texto}
                </div>
              </div>
            </div>
          </div>

          {/* Advertencia de plantel largo */}
          <div className="border-3 border-[#0b1528] bg-rose-600 p-3 text-white shadow-[3px_3px_0px_#0b1528]">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300 text-[#0b1528]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-sm font-black uppercase leading-tight text-amber-200 sm:text-base">
                  ¡ARMÁ UN PLANTEL LARGO PARA EVITAR LESIONES!
                </p>
                <p className="mt-0.5 text-[11px] leading-snug font-semibold text-rose-50 sm:text-xs">
                  El torneo es largo y exigente. Sumá refuerzos o préstamos para rotar titulares y
                  no quedarte con el equipo fundido.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onComenzar}
            className="retro-btn animate-sim-pulse w-full cursor-pointer bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            ¡A TRABAJAR! ENTRAR AL VESTUARIO
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
