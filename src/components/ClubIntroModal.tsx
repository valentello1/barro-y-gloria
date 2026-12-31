import React from 'react';
import { AlertTriangle, Banknote, Flag, Megaphone, Shield, Trophy, Wallet } from 'lucide-react';
import { Club } from '../models';
import { etiquetaZona, nombreCategoria } from '../engine';
import { ClubCrest } from './ClubCrest';
import { etiquetaObjetivo, formatearPlata, textoContraste } from './uiHelpers';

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
      mensaje: `Te ponés el buzo de ${club.nombre}, donde empatar ya te pone en tapa de los diarios. La hinchada va a copar el estadio cada fin de semana esperando ver al equipo pelear bien arriba desde la primera fecha.`,
    };
  }

  if (club.categoria === 'PRIMERA') {
    return {
      titulo: `¡EL VESTUARIO ES TUYO, ${nombreDT.toUpperCase()}!`,
      mensaje: `Llegaste a ${club.nombre} en la máxima categoría del fútbol argentino. Cada fecha es una batalla contra los grandes y los clásicos paralizan el barrio. A armar el equipo en el mercado y hacerse fuerte de local.`,
    };
  }

  if (club.popularidad >= 68) {
    return {
      titulo: `¡VINISTE AL CLUB MÁS POPULAR DE LA ZONA, ${nombreDT.toUpperCase()}!`,
      mensaje: `La gente de ${club.nombre} es una locura: llena la popular, te banca en las malas y te exige dejar todo en la cancha. En el ascenso no se gana con la camiseta, se gana con piernas, táctica y cabeza fría.`,
    };
  }

  if (club.objetivo === 'PERMANENCIA') {
    return {
      titulo: `¡AGARRASTE UN FIERRO CALIENTE, ${nombreDT.toUpperCase()}!`,
      mensaje: `En ${club.nombre} no sobran los billetes, pero sobra corazón. Vas a tener que buscar préstamos inteligentes, cuidar cada peso y hacer de tu cancha una fortaleza para mantener la categoría.`,
    };
  }

  return {
    titulo: `¡BIENVENIDO AL VERDADERO BARRO, ${nombreDT.toUpperCase()}!`,
    mensaje: `Firmaste con ${club.nombre} para dirigir en ${nombreCategoria(
      club.categoria
    )}. Viajes largos en micro, partidos ásperos y tribunas pegadas a la línea de cal: si hacés una buena campaña, la hinchada no te olvida más.`,
  };
}

export const ClubIntroModal: React.FC<ClubIntroModalProps> = ({
  nombreDT,
  fotoDT,
  club,
  onComenzar,
}) => {
  const arenga = generarArenga(nombreDT, club);
  const objetivo = etiquetaObjetivo(club.objetivo);
  const textoBanner = textoContraste(club.colorPrimario);

  const textoObjetivoFinal =
    club.categoria === 'PRIMERA' && club.objetivo === 'ASCENSO'
      ? 'Pelear el Campeonato'
      : club.categoria === 'PRIMERA' && club.objetivo === 'REDUCIDO'
        ? 'Clasificar a Playoffs'
        : objetivo.texto;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[92vh] w-full max-w-2xl overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Tira animada de tribuna */}
        <div className="trapo-ascenso h-3 w-full border-b-3 border-[#0b1528]" />

        {/* Cabecera con los colores del club */}
        <div
          className="relative flex flex-col items-center gap-3 border-b-4 border-[#0b1528] px-5 py-5 text-center sm:flex-row sm:text-left"
          style={{
            backgroundColor: club.colorPrimario,
            color: textoBanner,
          }}
        >
          <div
            className="absolute right-0 bottom-0 left-0 h-2"
            style={{ backgroundColor: club.colorSecundario }}
          />
          <ClubCrest
            sigla={club.sigla}
            colorPrimario={club.colorPrimario}
            colorSecundario={club.colorSecundario}
            patron={club.patronEscudo}
            escudoUrl={club.escudoUrl}
            size={72}
            className="animate-crest-float"
          />
          <div>
            <span className="inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-[#0f2143] px-2.5 py-0.5 font-arcade text-[8px] text-amber-300">
              <Megaphone className="h-3 w-3" />
              PRESENTACIÓN OFICIAL DEL DT
            </span>
            <h2 className="mt-1.5 font-display text-2xl font-black uppercase leading-tight sm:text-3xl">
              {club.nombre}
            </h2>
            <p className="font-display text-xs font-bold uppercase opacity-95 sm:text-sm">
              {nombreCategoria(club.categoria)}
              {club.zona !== 'UNICA' ? ` • ${etiquetaZona(club.zona)}` : ''} • Temporada 2026
            </p>
          </div>
        </div>

        {/* Cuerpo: Arenga + Objetivo + Situación inicial */}
        <div className="space-y-4 p-4 sm:p-6">
          {/* Arenga argentina */}
          <div className="flex items-start gap-3 border-3 border-[#0b1528] bg-[#f6eed8] p-4 shadow-[4px_4px_0px_#0b1528]">
            {fotoDT && (
              <img
                src={fotoDT}
                alt={nombreDT}
                className="h-16 w-16 shrink-0 border-3 border-[#0b1528] object-cover shadow-[2px_2px_0px_#0b1528]"
                style={{ imageRendering: 'pixelated' }}
              />
            )}
            <div>
              <h3 className="font-display text-base font-black uppercase text-[#0f2143] sm:text-lg">
                {arenga.titulo}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed font-semibold text-slate-800">
                &ldquo;{arenga.mensaje}&rdquo;
              </p>
            </div>
          </div>

          {/* Objetivo oficial de la dirigencia */}
          <div className="bg-navy-retro border-3 border-[#0b1528] p-4 text-white shadow-[4px_4px_0px_#facc15]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center border-2 border-[#0b1528] bg-amber-400 text-[#0b1528]">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-arcade text-[8px] uppercase text-sky-300">
                    OBJETIVO DE LA DIRIGENCIA
                  </div>
                  <div className="font-display text-xl font-black uppercase text-amber-300 sm:text-2xl">
                    {textoObjetivoFinal}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 border-2 border-amber-300 bg-[#1c3b73] px-2.5 py-1 font-display text-xs font-bold uppercase text-amber-200">
                <Shield className="h-3.5 w-3.5" />
                Meta 2026
              </span>
            </div>
          </div>

          {/* Presupuestos y arranque de mercado */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 border-2 border-[#0b1528] bg-emerald-100 p-3">
              <Wallet className="h-5 w-5 shrink-0 text-emerald-700" />
              <div>
                <div className="font-display text-[10px] font-bold uppercase text-emerald-900">
                  Presupuesto de Fichajes
                </div>
                <div className="font-score text-2xl leading-none font-bold text-[#0b1528]">
                  {formatearPlata(club.presupuestoFichajes)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 border-2 border-[#0b1528] bg-sky-100 p-3">
              <Banknote className="h-5 w-5 shrink-0 text-sky-700" />
              <div>
                <div className="font-display text-[10px] font-bold uppercase text-sky-900">
                  Salarial Semanal Libre
                </div>
                <div className="font-score text-2xl leading-none font-bold text-[#0b1528]">
                  {formatearPlata(club.presupuestoSalarialDisponible)}/sem
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 border-2 border-dashed border-[#0b1528] bg-amber-100 px-3.5 py-2.5 text-xs font-bold text-[#0f2143]">
              <Flag className="h-4 w-4 shrink-0 text-rose-600" />
              <span>
                Arrancás con <strong>5 semanas de Mercado de Pases abierto</strong> antes de la Fecha
                1. Mandá tus ojeadores y revisá ofertas antes de que ruede la pelota.
              </span>
            </div>

            <div className="border-3 border-[#0b1528] bg-rose-600 p-4 text-white shadow-[4px_4px_0px_#0b1528]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300 text-[#0b1528]">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-arcade text-[9px] uppercase text-amber-300">
                    ADVERTENCIA DEL CUERPO MÉDICO
                  </div>
                  <p className="mt-1 font-display text-base font-black uppercase leading-snug text-white sm:text-lg">
                    ¡ARMÁ UN PLANTEL LARGO PARA EVITAR LESIONES!
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-rose-50 sm:text-sm">
                    El torneo es largo y áspero. Aprovechá el mercado para sumar préstamos o
                    refuerzos, poder rotar titulares y no quedarte con el equipo fundido.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onComenzar}
            className="retro-btn animate-sim-pulse w-full cursor-pointer bg-amber-400 py-3.5 font-display text-base font-black uppercase tracking-wider text-[#0b1528] sm:text-lg"
          >
            ¡A TRABAJAR! ENTRAR AL VESTUARIO
          </button>
        </div>
      </div>
    </div>
  );
};
