import React from 'react';
import { ClipboardList, Lightbulb, MessageSquareWarning, RefreshCw } from 'lucide-react';
import { Club, type ConfigTactica, type Formacion } from '../models';
import { FORMACIONES } from '../engine';

interface AssistantCoachModalProps {
  nombreDT: string;
  club: Club;
  tactica: ConfigTactica;
  partidosSinGanar: number;
  onCerrar: () => void;
}

function sugerirEsquemaAlternativo(club: Club, actual: Formacion): Formacion {
  const opciones: Formacion[] = ['4-4-2', '4-3-3', '5-3-2', '4-2-3-1', '4-3-1-2', '3-4-3'].filter(
    (f) => f !== actual
  ) as Formacion[];

  if (club.defensa >= club.ataque + 0.3 && actual !== '5-3-2') return '5-3-2';
  if (club.ataque >= club.defensa + 0.3 && actual !== '4-3-3') return '4-3-3';
  if (club.medio >= club.ataque && actual !== '4-3-1-2') return '4-3-1-2';
  return opciones[0];
}

export const AssistantCoachModal: React.FC<AssistantCoachModalProps> = ({
  nombreDT,
  club,
  tactica,
  partidosSinGanar,
  onCerrar,
}) => {
  const slots = FORMACIONES[tactica.formacion];
  const esquemaSugerido = sugerirEsquemaAlternativo(club, tactica.formacion);

  const fueraDePuesto: string[] = [];
  const cansados: string[] = [];

  tactica.titularesIds.forEach((id, idx) => {
    const j = club.obtenerJugador(id);
    const slot = slots[idx];
    if (!j || !slot) return;
    if (j.posicion !== slot.posicionRequerida) {
      fueraDePuesto.push(j.nombre);
    }
    if (j.energia < 75) {
      cansados.push(`${j.nombre} (${j.energia}%)`);
    }
  });

  const sugerencias: string[] = [
    `Probá pasar del ${tactica.formacion} al ${esquemaSugerido}.`,
  ];

  if (fueraDePuesto.length > 0) {
    sugerencias.push(`Reacomodá fuera de puesto: ${fueraDePuesto.slice(0, 2).join(', ')}.`);
  } else if (cansados.length > 0) {
    sugerencias.push(`Rotá a los más fatigados: ${cansados.slice(0, 2).join(', ')}.`);
  } else {
    sugerencias.push('Meté 2 o 3 cambios desde el banco para despertar al equipo.');
  }

  sugerencias.push(
    tactica.postura === 'OFENSIVO'
      ? 'Ajustá la postura a Equilibrado o Defensivo / Rústico.'
      : tactica.postura === 'DEFENSIVO_RUSTICO'
        ? 'Probá soltar el equipo con Equilibrado u Ofensivo.'
        : 'Cambiá la Postura de Partido o la Práctica Semanal.'
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg animate-newspaper relative max-h-[92vh] w-full max-w-md overflow-y-auto border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera compacta */}
        <div className="bg-navy-retro flex items-center justify-between border-b-4 border-[#0b1528] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-amber-300" />
            <span className="font-arcade text-[9px] text-amber-300">
              AYUDANTE DE CAMPO
            </span>
          </div>
          <span className="border-2 border-rose-400 bg-rose-600 px-2 py-0.5 font-display text-[10px] font-black uppercase text-white">
            {partidosSinGanar} SIN GANAR
          </span>
        </div>

        <div className="flex items-center gap-3 border-b-4 border-[#0b1528] bg-amber-400 px-4 py-3 text-[#0b1528]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-[#0f2143] text-amber-300">
            <MessageSquareWarning className="h-5 w-5" />
          </div>
          <h2 className="font-display text-base font-black uppercase leading-tight sm:text-lg">
            &ldquo;{nombreDT}, probemos tocar el equipo&rdquo;
          </h2>
        </div>

        <div className="space-y-3 p-4">
          <div className="space-y-2">
            {sugerencias.map((rec, i) => (
              <div
                key={i}
                className="flex items-start gap-2 border-2 border-[#0b1528] bg-[#f6eed8] px-3 py-2.5 text-xs font-bold text-[#0b1528] sm:text-sm"
              >
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{rec}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="retro-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528]"
          >
            <RefreshCw className="h-4 w-4" />
            ENTENDIDO, VOY AL PIZARRÓN
          </button>
        </div>
      </div>
    </div>
  );
};
