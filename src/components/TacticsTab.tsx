import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  ChevronDown,
  ChevronUp,
  Cross,
  Dumbbell,
  HeartPulse,
  Shield,
  SlidersHorizontal,
  Swords,
} from 'lucide-react';
import {
  Club,
  Jugador,
  type ConfigTactica,
  type EnfoqueEntrenamiento,
  type Formacion,
  type PosturaTactica,
} from '../models';
import { FORMACIONES, soundEngine } from '../engine';
import { badgePosicion, estiloEstadoFisico } from './uiHelpers';

interface TacticsTabProps {
  club: Club;
  tactica: ConfigTactica;
  onCambiarTactica: (nueva: ConfigTactica) => void;
}

const OPCIONES_ENTRENAMIENTO: {
  id: EnfoqueEntrenamiento;
  titulo: string;
  efecto: string;
  riesgo?: string;
  icono: React.ReactNode;
  colorActivo: string;
}[] = [
  {
    id: 'INTENSIDAD_FISICA',
    titulo: 'Intensidad Física',
    efecto: '+0.3 a Ataque, Medio y Defensa',
    riesgo: 'Mayor desgaste y riesgo de lesión',
    icono: <Dumbbell className="h-5 w-5" />,
    colorActivo: 'bg-orange-300',
  },
  {
    id: 'TACTICA_DEFENSIVA',
    titulo: 'Táctica Defensiva',
    efecto: '+0.4 a Defensa esta fecha',
    icono: <Shield className="h-5 w-5" />,
    colorActivo: 'bg-sky-300',
  },
  {
    id: 'TACTICA_OFENSIVA',
    titulo: 'Táctica Ofensiva',
    efecto: '+0.4 a Ataque esta fecha',
    icono: <Swords className="h-5 w-5" />,
    colorActivo: 'bg-rose-300',
  },
  {
    id: 'RECUPERACION',
    titulo: 'Recuperación',
    efecto: '+18% de energía extra a todo el plantel',
    icono: <HeartPulse className="h-5 w-5" />,
    colorActivo: 'bg-emerald-300',
  },
];

const FORMACIONES_LISTA: Formacion[] = [
  '4-4-2',
  '4-3-3',
  '5-3-2',
  '4-2-3-1',
  '4-3-1-2',
  '3-4-3',
];

const POSTURAS: {
  id: PosturaTactica;
  titulo: string;
  desc: string;
}[] = [
  {
    id: 'DEFENSIVO_RUSTICO',
    titulo: 'Defensivo / Rústico',
    desc: 'Bloque bajo, pierna fuerte y orden atrás para partidos ásperos y trabados.',
  },
  {
    id: 'EQUILIBRADO',
    titulo: 'Equilibrado',
    desc: 'Balance clásico entre líneas y disputa pareja en la mitad de la cancha.',
  },
  {
    id: 'OFENSIVO',
    titulo: 'Ofensivo',
    desc: 'Presión alta y más llegada al área rival, asumiendo más riesgo en defensa.',
  },
];

function apellidoCorto(nombre: string): string {
  const partes = nombre.trim().split(' ');
  return partes.length > 1 ? partes[partes.length - 1] : nombre;
}

export const TacticsTab: React.FC<TacticsTabProps> = ({
  club,
  tactica,
  onCambiarTactica,
}) => {
  const [seleccion, setSeleccion] = useState<
    | { origen: 'TITULAR'; indice: number; jugadorId: string }
    | { origen: 'SUPLENTE'; jugadorId: string }
    | null
  >(null);
  const [panelRapido, setPanelRapido] = useState<'POSTURA' | 'PRACTICA' | null>(null);
  const [avisoCambio, setAvisoCambio] = useState<string | null>(null);

  const mostrarAvisoCambio = (msg: string) => {
    soundEngine.playError();
    setAvisoCambio(msg);
    setTimeout(() => setAvisoCambio(null), 3200);
  };

  const posturaActualObj = POSTURAS.find((p) => p.id === tactica.postura)!;
  const practicaActualObj = OPCIONES_ENTRENAMIENTO.find((o) => o.id === tactica.entrenamiento)!;

  const slots = FORMACIONES[tactica.formacion];
  const titularesSet = new Set(tactica.titularesIds);
  const ordenPos: Record<string, number> = { ARQ: 0, DEF: 1, MED: 2, DEL: 3 };
  const suplentes = club.plantel
    .filter((j) => !titularesSet.has(j.id))
    .sort((a, b) => {
      const diffPos = (ordenPos[a.posicion] ?? 9) - (ordenPos[b.posicion] ?? 9);
      if (diffPos !== 0) return diffPos;
      return b.valoracion - a.valoracion;
    });

  const esCambioArqInvalido = (jugador: Jugador | undefined, slotIndice: number): boolean => {
    if (!jugador) return false;
    const slotReq = slots[slotIndice]?.posicionRequerida;
    if (!slotReq) return false;
    // Prohibido poner un ARQ en el campo o un jugador de campo en el arco
    return (jugador.posicion === 'ARQ') !== (slotReq === 'ARQ');
  };

  const titularesLesionados = tactica.titularesIds.filter(
    (id) => club.obtenerJugador(id)?.estaLesionado
  );
  const titularesSancionados = tactica.titularesIds.filter(
    (id) => club.obtenerJugador(id)?.estaSancionado
  );

  const titularesEntreAlgodones = tactica.titularesIds
    .map((id) => club.obtenerJugador(id))
    .filter((j): j is Jugador =>
      Boolean(j && !j.noDisponible && j.estadoFisico === 'ENTRE_ALGODONES')
    );

  const handleCambiarFormacion = (nuevaFormacion: Formacion) => {
    soundEngine.playClick();
    setSeleccion(null);
    onCambiarTactica({
      ...tactica,
      formacion: nuevaFormacion,
    });
  };

  const handleClickTitular = (indice: number, jugadorId: string) => {
    soundEngine.playClick();
    if (!seleccion) {
      setSeleccion({ origen: 'TITULAR', indice, jugadorId });
      return;
    }

    if (seleccion.origen === 'TITULAR') {
      if (seleccion.indice === indice) {
        setSeleccion(null);
        return;
      }
      const jugA = club.obtenerJugador(tactica.titularesIds[seleccion.indice]);
      const jugB = club.obtenerJugador(tactica.titularesIds[indice]);
      if (esCambioArqInvalido(jugA, indice) || esCambioArqInvalido(jugB, seleccion.indice)) {
        mostrarAvisoCambio('Un arquero no puede jugar en el campo ni un jugador de campo puede atajar.');
        setSeleccion(null);
        return;
      }
      const nuevos = [...tactica.titularesIds];
      const temp = nuevos[seleccion.indice];
      nuevos[seleccion.indice] = nuevos[indice];
      nuevos[indice] = temp;
      onCambiarTactica({ ...tactica, titularesIds: nuevos });
      setSeleccion(null);
      return;
    }

    const sup = club.obtenerJugador(seleccion.jugadorId);
    if (sup?.noDisponible) {
      setSeleccion(null);
      return;
    }
    if (esCambioArqInvalido(sup, indice)) {
      mostrarAvisoCambio('Un arquero no puede jugar en el campo ni un jugador de campo puede atajar.');
      setSeleccion(null);
      return;
    }
    const nuevos = [...tactica.titularesIds];
    nuevos[indice] = seleccion.jugadorId;
    onCambiarTactica({ ...tactica, titularesIds: nuevos });
    setSeleccion(null);
  };

  const handleClickSuplente = (jugador: Jugador) => {
    if (jugador.noDisponible) {
      soundEngine.playError();
      return;
    }
    soundEngine.playClick();

    if (!seleccion) {
      setSeleccion({ origen: 'SUPLENTE', jugadorId: jugador.id });
      return;
    }

    if (seleccion.origen === 'SUPLENTE') {
      if (seleccion.jugadorId === jugador.id) {
        setSeleccion(null);
      } else {
        setSeleccion({ origen: 'SUPLENTE', jugadorId: jugador.id });
      }
      return;
    }

    if (esCambioArqInvalido(jugador, seleccion.indice)) {
      mostrarAvisoCambio('Un arquero no puede jugar en el campo ni un jugador de campo puede atajar.');
      setSeleccion(null);
      return;
    }

    const nuevos = [...tactica.titularesIds];
    nuevos[seleccion.indice] = jugador.id;
    onCambiarTactica({ ...tactica, titularesIds: nuevos });
    setSeleccion(null);
  };

  return (
    <div className="animate-fade-up space-y-3 sm:space-y-5">
      {/* Alertas llamativas con fondo rojo sólido */}
      {titularesSancionados.length > 0 && (
        <div className="retro-card-sm animate-alert-breathe flex items-center gap-3 bg-rose-600 p-3.5 text-white sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300 text-[#0b1528]">
            <Ban className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-sm font-black uppercase tracking-wide sm:text-base">
              ¡SANCIONADO EN EL 11! Tenés {titularesSancionados.length} jugador(es) sancionado(s)
            </p>
            <p className="text-xs font-semibold text-rose-50 sm:text-sm">
              Tocá al jugador sancionado en la canchita y reemplazalo por un suplente habilitado.
            </p>
          </div>
        </div>
      )}

      {titularesLesionados.length > 0 && (
        <div className="retro-card-sm animate-alert-breathe flex items-center gap-3 bg-rose-600 p-3.5 text-white sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300 text-[#0b1528]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-sm font-black uppercase tracking-wide sm:text-base">
              ¡ALERTA MÉDICA! Tenés {titularesLesionados.length} lesionado(s) en el 11 titular
            </p>
            <p className="text-xs font-semibold text-rose-50 sm:text-sm">
              Tocá al jugador lesionado en la canchita (se pondrá amarillo) y luego elegí un suplente
              sano del banco para hacer el cambio.
            </p>
          </div>
        </div>
      )}

      {titularesEntreAlgodones.length > 0 && (
        <div className="retro-card-sm animate-alert-breathe flex items-center gap-3 bg-rose-600 p-3.5 text-white sm:p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#0b1528] bg-amber-300 text-[#0b1528]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-sm font-black uppercase tracking-wide sm:text-base">
              ¡PELIGRO DE LESIÓN! {titularesEntreAlgodones.length} titular(es) entre algodones (&lt;60%)
            </p>
            <p className="text-xs font-semibold text-rose-50 sm:text-sm">
              {titularesEntreAlgodones.map((j) => `${j.nombre} (${j.energia}%)`).join(', ')}. Considerá
              rotar o entrenar Recuperación.
            </p>
          </div>
        </div>
      )}

      {/* BARRA RÁPIDA LLAMATIVA DE POSTURA Y PRÁCTICA (siempre visible en 2 cols compactas arriba de la cancha) */}
      <section className="retro-card-sm overflow-hidden bg-[#efe4c6]">
        <div className="grid grid-cols-2 gap-1.5 p-1.5 sm:gap-2 sm:p-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPanelRapido((prev) => (prev === 'POSTURA' ? null : 'POSTURA'));
            }}
            className={`retro-btn flex cursor-pointer items-center justify-between gap-1 px-2 py-1.5 text-left sm:gap-2 sm:px-3 sm:py-2 ${
              panelRapido === 'POSTURA'
                ? 'bg-[#0f2143] text-amber-300'
                : 'bg-amber-300 text-[#0b1528]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <div className="min-w-0">
                <div className="font-display text-[8px] font-black uppercase leading-none opacity-80 sm:text-[9px]">
                  Postura
                </div>
                <div className="truncate font-display text-[11px] font-black uppercase sm:text-sm">
                  {posturaActualObj.titulo}
                </div>
              </div>
            </div>
            {panelRapido === 'POSTURA' ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPanelRapido((prev) => (prev === 'PRACTICA' ? null : 'PRACTICA'));
            }}
            className={`retro-btn flex cursor-pointer items-center justify-between gap-1 px-2 py-1.5 text-left sm:gap-2 sm:px-3 sm:py-2 ${
              panelRapido === 'PRACTICA'
                ? 'bg-[#0f2143] text-sky-300'
                : 'bg-sky-300 text-[#0b1528]'
            }`}
          >
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <Dumbbell className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <div className="min-w-0">
                <div className="font-display text-[8px] font-black uppercase leading-none opacity-80 sm:text-[9px]">
                  Práctica
                </div>
                <div className="truncate font-display text-[11px] font-black uppercase sm:text-sm">
                  {practicaActualObj.titulo}
                </div>
              </div>
            </div>
            {panelRapido === 'PRACTICA' ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
            )}
          </button>
        </div>

        {/* Selector desplegable rápido justo ahí arriba */}
        {panelRapido === 'POSTURA' && (
          <div className="animate-fade-up grid grid-cols-1 gap-2 border-t-2 border-[#0b1528] bg-[#f6eed8] p-3 sm:grid-cols-3">
            {POSTURAS.map((p) => {
              const activa = tactica.postura === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onCambiarTactica({ ...tactica, postura: p.id });
                    setPanelRapido(null);
                  }}
                  className={`retro-btn flex cursor-pointer flex-col items-start p-2.5 text-left ${
                    activa
                      ? 'bg-[#0f2143] text-amber-300'
                      : 'bg-[#efe4c6] text-[#0b1528] hover:bg-amber-100'
                  }`}
                >
                  <span className="font-display text-xs font-black uppercase sm:text-sm">
                    {p.titulo}
                  </span>
                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      activa ? 'text-sky-100' : 'text-slate-700'
                    }`}
                  >
                    {p.desc}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {panelRapido === 'PRACTICA' && (
          <div className="animate-fade-up grid grid-cols-1 gap-2 border-t-2 border-[#0b1528] bg-[#f6eed8] p-3 sm:grid-cols-2 lg:grid-cols-4">
            {OPCIONES_ENTRENAMIENTO.map((op) => {
              const activo = tactica.entrenamiento === op.id;
              return (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => {
                    onCambiarTactica({ ...tactica, entrenamiento: op.id });
                    setPanelRapido(null);
                  }}
                  className={`retro-btn flex cursor-pointer flex-col items-start p-2.5 text-left ${
                    activo
                      ? `${op.colorActivo} text-[#0b1528]`
                      : 'bg-[#efe4c6] text-[#0b1528] hover:bg-sky-100'
                  }`}
                >
                  <span className="font-display text-xs font-black uppercase">{op.titulo}</span>
                  <span className="mt-0.5 text-[11px] font-semibold text-slate-900">
                    {op.efecto}
                  </span>
                  {op.riesgo && (
                    <span className="mt-0.5 text-[10px] font-bold text-rose-800">
                      ⚠ {op.riesgo}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* BLOQUE PRINCIPAL: ESQUEMA TÁCTICO INMEDIATAMENTE ARRIBA DEL 11 TITULAR + BANCO */}
      <section className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12">
        {/* Cancha Visual + Selector de Esquema pegado arriba */}
        <div className="retro-card overflow-hidden lg:col-span-7">
          {/* Cabecera con Esquema Táctico compacto */}
          <div className="bg-navy-retro border-b-3 border-[#0b1528] px-2.5 py-2 text-white sm:px-4 sm:py-2.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5 sm:mb-2 sm:gap-2">
              <h2 className="font-display text-sm font-black uppercase tracking-wide text-amber-300 sm:text-lg">
                11 Titular ({tactica.formacion})
              </h2>
              {seleccion && (
                <span className="animate-badge-pulse inline-flex items-center gap-1 border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-display text-[10px] font-black uppercase text-[#0b1528] sm:text-[11px]">
                  <ArrowLeftRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  Elegí cambio
                </span>
              )}
            </div>

            {/* 6 dibujos tácticos en 1 sola fila compacta incluso en móvil */}
            <div className="grid grid-cols-6 gap-1 sm:gap-1.5">
              {FORMACIONES_LISTA.map((f) => {
                const activa = tactica.formacion === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => handleCambiarFormacion(f)}
                    className={`cursor-pointer border-2 border-[#0b1528] px-0.5 py-1 font-score text-sm leading-none font-bold tracking-normal transition-transform active:translate-y-0.5 sm:px-2 sm:text-xl sm:tracking-wider ${
                      activa
                        ? 'bg-amber-400 text-[#0b1528] shadow-[2px_2px_0px_#0b1528]'
                        : 'bg-[#1c3b73] text-sky-100 hover:bg-[#274f96]'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-2 sm:p-4">
            {avisoCambio && (
              <div className="mb-2 border-2 border-[#0b1528] bg-rose-600 px-2.5 py-1.5 font-display text-xs font-black uppercase text-white">
                ⛔ {avisoCambio}
              </div>
            )}
            <p className="mb-1.5 text-[10px] font-semibold text-slate-700 sm:mb-2 sm:text-xs">
              Tocá un titular y luego un suplente (u otro titular) para cambiarlos.
            </p>

            <div className="retro-pitch relative aspect-[1/1] w-full overflow-hidden border-3 border-[#0b1528] shadow-inner sm:aspect-[11/10]">
              {/* Líneas de cal de la cancha */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-65"
              >
                <rect
                  x="3"
                  y="3"
                  width="94"
                  height="94"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.7"
                />
                <line x1="3" y1="50" x2="97" y2="50" stroke="#ffffff" strokeWidth="0.7" />
                <circle cx="50" cy="50" r="11" fill="none" stroke="#ffffff" strokeWidth="0.7" />
                <circle cx="50" cy="50" r="0.9" fill="#ffffff" />
                <rect
                  x="24"
                  y="3"
                  width="52"
                  height="15"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.7"
                />
                <rect
                  x="37"
                  y="3"
                  width="26"
                  height="6"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.7"
                />
                <rect
                  x="24"
                  y="82"
                  width="52"
                  height="15"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.7"
                />
                <rect
                  x="37"
                  y="91"
                  width="26"
                  height="6"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="0.7"
                />
              </svg>

              {/* Fichas de los 11 titulares */}
              {slots.map((slot, idx) => {
                const jugadorId = tactica.titularesIds[idx];
                const jugador = club.obtenerJugador(jugadorId);
                if (!jugador) return null;

                const seleccionado =
                  seleccion?.origen === 'TITULAR' && seleccion.indice === idx;
                const fueraDePuesto = jugador.posicion !== slot.posicionRequerida;
                const fisico = estiloEstadoFisico(jugador.estadoFisico);

                return (
                  <button
                    key={`${slot.indice}-${jugador.id}`}
                    type="button"
                    onClick={() => handleClickTitular(idx, jugador.id)}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`group absolute flex w-[58px] cursor-pointer flex-col items-center transition-transform sm:w-[96px] ${
                      seleccionado ? 'z-30 scale-110' : 'z-10 hover:z-20 hover:scale-105'
                    }`}
                  >
                    <div
                      className={`animate-pitch-breathe relative flex w-full flex-col items-center border-2 border-[#0b1528] px-0.5 py-0.5 shadow-[2px_2px_0px_#0b1528] sm:px-1.5 sm:py-1 sm:shadow-[3px_3px_0px_#0b1528] ${
                        seleccionado
                          ? 'bg-amber-300 text-[#0b1528] ring-3 ring-white'
                          : jugador.noDisponible
                            ? 'bg-rose-600 text-white ring-2 ring-amber-300'
                            : 'bg-[#f6eed8] text-[#0b1528]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-0.5 sm:gap-1">
                        <span
                          className={`border px-0.5 font-display text-[8px] font-bold sm:px-1 sm:text-[9px] ${badgePosicion(
                            jugador.posicion
                          )}`}
                        >
                          {slot.etiqueta}
                        </span>
                        <span className="font-score text-sm leading-none font-bold sm:text-base">
                          {jugador.valoracion.toFixed(1)}
                        </span>
                      </div>

                      <span className="mt-0.5 w-full truncate text-center font-display text-[10px] font-bold leading-tight sm:text-[11px]">
                        {apellidoCorto(jugador.nombre)}
                      </span>
                      <span className="font-display text-[8px] font-bold leading-none opacity-75 sm:text-[9px]">
                        {jugador.edad} años
                      </span>

                      <div className="mt-1 h-1.5 w-full overflow-hidden border border-[#0b1528] bg-zinc-200">
                        <div
                          className={`h-full ${fisico.claseBarra}`}
                          style={{ width: `${jugador.energia}%` }}
                        />
                      </div>

                      {jugador.estaSancionado && (
                        <span
                          title={`Sancionado (${jugador.semanasSancionado} sem)`}
                          className="absolute -top-2.5 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0b1528] bg-amber-400 text-[#0b1528]"
                        >
                          <Ban className="h-3 w-3" />
                        </span>
                      )}
                      {jugador.estaLesionado && !jugador.estaSancionado && (
                        <span
                          title={`Lesionado (${jugador.semanasLesionado} sem)`}
                          className="absolute -top-2.5 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0b1528] bg-rose-600 text-white"
                        >
                          <Cross className="h-3 w-3" />
                        </span>
                      )}
                      {!jugador.noDisponible && jugador.estadoFisico === 'ENTRE_ALGODONES' && (
                        <span
                          title="Entre algodones: alto riesgo de lesión"
                          className="absolute -top-2.5 -right-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0b1528] bg-rose-500 text-white"
                        >
                          <AlertTriangle className="h-3 w-3" />
                        </span>
                      )}
                      {fueraDePuesto && !jugador.noDisponible && (
                        <span
                          title={`Fuera de puesto (es ${jugador.posicion})`}
                          className="absolute -top-2.5 -left-2 border border-[#0b1528] bg-amber-400 px-1 font-display text-[8px] font-bold text-[#0b1528]"
                        >
                          !
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Leyenda de estado físico */}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700 sm:text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 border border-[#0b1528] bg-emerald-500" />
                80-100% Óptimo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 border border-[#0b1528] bg-amber-400" />
                60-79% Cansado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 border border-[#0b1528] bg-rose-500" />
                &lt;60% Entre algodones
              </span>
            </div>
          </div>
        </div>

        {/* Banco de Suplentes (grilla de 2 cols compacta en móvil para reducir scroll a la mitad) */}
        <div className="retro-card flex flex-col overflow-hidden lg:col-span-5">
          <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-3 py-2 text-white sm:px-4 sm:py-2.5">
            <h2 className="font-display text-sm font-black uppercase tracking-wide text-amber-300 sm:text-base">
              Banco ({suplentes.length})
            </h2>
            <span className="font-display text-[10px] font-bold uppercase text-sky-200 sm:text-[11px]">
              100% en 1 fecha
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-2 sm:grid-cols-1 sm:gap-2 sm:p-4">
            {suplentes.map((j) => {
              const fisico = estiloEstadoFisico(j.estadoFisico);
              const seleccionado =
                seleccion?.origen === 'SUPLENTE' && seleccion.jugadorId === j.id;

              return (
                <button
                  key={j.id}
                  type="button"
                  disabled={j.noDisponible}
                  onClick={() => handleClickSuplente(j)}
                  className={`retro-btn flex w-full items-center justify-between gap-1.5 p-1.5 text-left sm:gap-2 sm:p-2.5 ${
                    j.noDisponible
                      ? 'bg-rose-100 text-slate-500'
                      : seleccionado
                        ? 'cursor-pointer bg-amber-300 text-[#0b1528]'
                        : 'cursor-pointer bg-[#efe4c6] text-[#0b1528] hover:bg-amber-100'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <span
                      className={`w-7 shrink-0 border-2 py-0.5 text-center font-display text-[9px] font-bold sm:w-10 sm:text-xs ${badgePosicion(
                        j.posicion
                      )}`}
                    >
                      {j.posicion}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-[11px] font-bold leading-tight sm:text-sm">
                        <span className="sm:hidden">{apellidoCorto(j.nombre)}</span>
                        <span className="hidden sm:inline">{j.nombre}</span>
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[9px] sm:gap-1.5 sm:text-[11px]">
                        <span className="font-semibold text-slate-600">
                          {j.edad} años
                        </span>
                        {j.estaSancionado ? (
                          <span className="inline-flex items-center gap-0.5 border border-[#0b1528] bg-amber-400 px-1 py-0.2 font-display text-[8px] font-black uppercase text-[#0b1528] sm:px-1.5 sm:text-[10px]">
                            <Ban className="h-2.5 w-2.5" /> Sanc. ({j.semanasSancionado}s)
                          </span>
                        ) : j.estaLesionado ? (
                          <span className="inline-flex items-center gap-0.5 border border-[#0b1528] bg-rose-600 px-1 py-0.2 font-display text-[8px] font-bold uppercase text-white sm:px-1.5 sm:text-[10px]">
                            <Cross className="h-2.5 w-2.5" /> Les. ({j.semanasLesionado}s)
                          </span>
                        ) : (
                          <span
                            className={`border px-1 py-0.2 font-display text-[8px] font-bold uppercase sm:px-1.5 sm:text-[10px] ${fisico.claseBadge}`}
                          >
                            {j.energia}%
                            <span className="hidden sm:inline"> {fisico.etiqueta}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end">
                    <span className="font-score text-lg leading-none font-bold text-[#0b1528] sm:text-2xl">
                      {j.valoracion.toFixed(1)}
                    </span>
                    <span className="hidden text-[10px] font-bold uppercase text-slate-500 sm:inline">
                      VAL
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Postura de Partido + Práctica de la Semana (en celular ya están arriba en la barra rápida, se ocultan duplicados abajo) */}
      <section className="retro-card hidden overflow-hidden sm:block">
        <div className="flex items-center justify-between gap-2 border-b-3 border-[#0b1528] bg-amber-400 px-4 py-2.5 text-[#0b1528]">
          <h2 className="font-display text-base font-black uppercase tracking-wide sm:text-lg">
            Postura de Partido
          </h2>
          <span className="border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-amber-300">
            Planteo del DT
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-3 sm:p-5">
          {POSTURAS.map((p) => {
            const activa = tactica.postura === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onCambiarTactica({ ...tactica, postura: p.id })}
                className={`retro-btn flex cursor-pointer flex-col items-start p-3 text-left ${
                  activa
                    ? 'bg-[#0f2143] text-amber-300'
                    : 'bg-[#efe4c6] text-[#0b1528] hover:bg-amber-100'
                }`}
              >
                <span className="font-display text-sm font-black uppercase">{p.titulo}</span>
                <p
                  className={`mt-1.5 text-xs leading-snug ${
                    activa ? 'text-sky-100' : 'text-slate-800'
                  }`}
                >
                  {p.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="retro-card hidden overflow-hidden sm:block">
        <div className="bg-navy-retro flex flex-wrap items-center justify-between gap-2 border-b-3 border-[#0b1528] px-4 py-2.5 text-white sm:px-5">
          <h2 className="font-display text-base font-black uppercase tracking-wide text-amber-300 sm:text-lg">
            Práctica de la Semana
          </h2>
          <span className="border-2 border-amber-300 bg-[#0b1528] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase text-amber-200">
            Elegí 1 enfoque
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
          {OPCIONES_ENTRENAMIENTO.map((op) => {
            const activo = tactica.entrenamiento === op.id;
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => onCambiarTactica({ ...tactica, entrenamiento: op.id })}
                className={`retro-btn flex cursor-pointer flex-col items-start p-3.5 text-left ${
                  activo
                    ? `${op.colorActivo} text-[#0b1528]`
                    : 'bg-[#efe4c6] text-[#0b1528] hover:bg-amber-100'
                }`}
              >
                <div className="mb-2 flex w-full items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center border-2 border-[#0b1528] bg-white text-[#0b1528]">
                    {op.icono}
                  </span>
                  {activo && (
                    <span className="animate-badge-pulse border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
                      ACTIVO
                    </span>
                  )}
                </div>
                <span className="font-display text-sm font-bold uppercase">{op.titulo}</span>
                <span className="mt-1 text-xs font-semibold text-slate-900">{op.efecto}</span>
                {op.riesgo && (
                  <span className="mt-1 text-[11px] font-bold text-rose-800">⚠ {op.riesgo}</span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
