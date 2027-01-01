import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSignature,
  UserMinus,
  XCircle,
} from 'lucide-react';
import { Club, Jugador } from '../models';
import {
  analizarPosturaRenovacion,
  evaluarOfertaRenovacion,
  soundEngine,
  type RenovacionAcordada,
} from '../engine';
import { badgePosicion, formatearPlata } from './uiHelpers';

interface ContractRenewalModalProps {
  club: Club;
  temporadaQueTermina: number;
  clubAscendio?: boolean;
  onConfirmarRenovaciones: (renovados: Record<string, RenovacionAcordada>) => void;
}

interface EstadoNegociacionJugador {
  estado: 'PENDIENTE' | 'RENOVADO' | 'LIBRE';
  intentosRestantes: number;
  acuerdo?: RenovacionAcordada;
  feedback?: string;
}

export const ContractRenewalModal: React.FC<ContractRenewalModalProps> = ({
  club,
  temporadaQueTermina,
  clubAscendio = false,
  onConfirmarRenovaciones,
}) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Jugadores propios que cumplen 40 años y se retiran del fútbol profesional
  const jugadoresRetirados = useMemo(
    () => club.plantel.filter((j) => !j.esPrestamo && j.edad + 1 >= 40),
    [club]
  );

  // Jugadores propios a los que se les vence el contrato al terminar el año (excluye préstamos y retirados)
  const jugadoresPorVencer = useMemo(
    () =>
      club.plantel
        .filter((j) => !j.esPrestamo && j.edad + 1 < 40 && j.aniosContrato <= 1)
        .sort((a, b) => b.valoracion - a.valoracion),
    [club]
  );

  // Jugadores que ya tienen contrato vigente por más años (solo pasa en Primera)
  const jugadoresConContratoVigente = useMemo(
    () => club.plantel.filter((j) => !j.esPrestamo && j.edad + 1 < 40 && j.aniosContrato > 1),
    [club]
  );

  const [estados, setEstados] = useState<Record<string, EstadoNegociacionJugador>>(() => {
    const init: Record<string, EstadoNegociacionJugador> = {};
    for (const j of jugadoresPorVencer) {
      init[j.id] = { estado: 'PENDIENTE', intentosRestantes: 3 };
    }
    return init;
  });

  const [jugadorActivoId, setJugadorActivoId] = useState<string | null>(
    jugadoresPorVencer[0]?.id ?? null
  );
  const [salarioPropuesto, setSalarioPropuesto] = useState<number>(
    jugadoresPorVencer[0]?.salarioSemanal ?? 1_500
  );
  const [aniosPropuestos, setAniosPropuestos] = useState<number>(
    club.categoria === 'PRIMERA' ? 2 : 1
  );

  const seleccionarJugador = (j: Jugador) => {
    soundEngine.playClick();
    setJugadorActivoId(j.id);
    setSalarioPropuesto(j.salarioSemanal);
    setAniosPropuestos(club.categoria === 'PRIMERA' ? 2 : 1);
  };

  // Cálculo en tiempo real de masa salarial comprometida para el próximo año
  const masaComprometida = useMemo(() => {
    let suma = jugadoresConContratoVigente.reduce((acc, j) => acc + j.salarioSemanal, 0);
    for (const j of jugadoresPorVencer) {
      const st = estados[j.id];
      if (st?.estado === 'RENOVADO' && st.acuerdo) {
        suma += st.acuerdo.salarioSemanal;
      }
    }
    return suma;
  }, [jugadoresConContratoVigente, jugadoresPorVencer, estados]);

  // Si el club ascendió, ya aplicamos el nuevo tope salarial proyectado para que sea viable renovar
  const topeSalarialProyectado = clubAscendio
    ? club.categoria === 'B_NACIONAL'
      ? Math.max(club.presupuestoSalarial, 160_000)
      : Math.max(club.presupuestoSalarial, 52_000)
    : club.presupuestoSalarial;

  const salarialLibreProyectado = topeSalarialProyectado - masaComprometida;

  const jugadorActivo = jugadoresPorVencer.find((j) => j.id === jugadorActivoId) ?? null;
  const estadoActivo = jugadorActivo ? estados[jugadorActivo.id] : null;
  const posturaActiva = useMemo(
    () => (jugadorActivo ? analizarPosturaRenovacion(jugadorActivo, club, clubAscendio) : null),
    [jugadorActivo, club, clubAscendio]
  );

  const handleEnviarOferta = () => {
    if (!jugadorActivo || !estadoActivo || estadoActivo.estado !== 'PENDIENTE') return;

    if (salarioPropuesto > salarialLibreProyectado) {
      soundEngine.playError();
      setEstados((prev) => ({
        ...prev,
        [jugadorActivo.id]: {
          ...prev[jugadorActivo.id],
          feedback: `Superás tu Presupuesto Salarial Libre (${formatearPlata(
            salarialLibreProyectado
          )}/sem).`,
        },
      }));
      return;
    }

    const res = evaluarOfertaRenovacion({
      jugador: jugadorActivo,
      club,
      salarioPropuesto,
      aniosPropuestos: club.categoria === 'PRIMERA' ? aniosPropuestos : 1,
      clubAscendio,
    });

    if (res.aceptada) {
      soundEngine.playOferta();
      setEstados((prev) => ({
        ...prev,
        [jugadorActivo.id]: {
          estado: 'RENOVADO',
          intentosRestantes: estadoActivo.intentosRestantes,
          acuerdo: {
            salarioSemanal: salarioPropuesto,
            aniosContrato: club.categoria === 'PRIMERA' ? aniosPropuestos : 1,
          },
          feedback: res.mensaje,
        },
      }));
      return;
    }

    soundEngine.playError();
    const quedan = res.rechazoDefinitivo ? 0 : estadoActivo.intentosRestantes - 1;
    setEstados((prev) => ({
      ...prev,
      [jugadorActivo.id]: {
        estado: quedan <= 0 ? 'LIBRE' : 'PENDIENTE',
        intentosRestantes: Math.max(0, quedan),
        feedback:
          quedan <= 0
            ? `${res.mensaje} Quedará LIBRE al iniciar la próxima temporada.`
            : `${res.mensaje} Te ${quedan === 1 ? 'queda 1 intento' : `quedan ${quedan} intentos`}.`,
      },
    }));
  };

  const handleDejarLibre = (jugadorId: string) => {
    soundEngine.playClick();
    setEstados((prev) => ({
      ...prev,
      [jugadorId]: {
        estado: 'LIBRE',
        intentosRestantes: 0,
        feedback: 'Decidiste no renovarle. Quedará libre al iniciar la próxima temporada.',
      },
    }));
  };

  const renovadosCount = Object.values(estados).filter((e) => e.estado === 'RENOVADO').length;
  const libresCount = Object.values(estados).filter((e) => e.estado !== 'RENOVADO').length;

  const handleFinalizar = () => {
    const mapaRenovados: Record<string, RenovacionAcordada> = {};
    for (const [id, st] of Object.entries(estados)) {
      if (st.estado === 'RENOVADO' && st.acuerdo) {
        mapaRenovados[id] = st.acuerdo;
      }
    }
    onConfirmarRenovaciones(mapaRenovados);
  };

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2 backdrop-blur-[2px] sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative flex max-h-[96dvh] w-full max-w-4xl flex-col overflow-hidden border-4 border-[#0b1528] shadow-[10px_10px_0px_#0b1528]">
        {/* Cabecera */}
        <div className="bg-navy-retro flex flex-wrap items-center justify-between gap-2 border-b-3 border-[#0b1528] px-3.5 py-2.5 text-white sm:px-5">
          <div className="flex items-center gap-2">
            <FileSignature className="h-5 w-5 text-amber-300" />
            <div>
              <div className="font-arcade text-[8px] text-amber-300 sm:text-[10px]">
                CIERRE DE CONTRATOS • DICIEMBRE {temporadaQueTermina}
              </div>
              <div className="font-display text-xs font-bold text-sky-200">
                {club.categoria === 'PRIMERA'
                  ? 'Renová por 1, 2 o 3 años a los contratos que vencen'
                  : 'En el ascenso los contratos se renuevan por 1 año'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="border-2 border-amber-300 bg-[#0b1528] px-2.5 py-1 text-right">
              <div className="font-display text-[8px] font-bold uppercase text-sky-300">
                Salarial Libre {temporadaQueTermina + 1}
              </div>
              <div
                className={`font-score text-lg leading-none font-bold sm:text-xl ${
                  salarialLibreProyectado < 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatearPlata(salarialLibreProyectado)}/s
              </div>
            </div>
          </div>
        </div>

        {/* Aviso de jugadores que cumplen 40 años y cuelgan los botines */}
        {jugadoresRetirados.length > 0 && (
          <div className="border-b-2 border-[#0b1528] bg-amber-200 px-3.5 py-2 text-xs font-bold text-[#0b1528] sm:px-5">
            🏅 <strong>CUELGAN LOS BOTINES (40 años):</strong>{' '}
            {jugadoresRetirados.map((j) => `${j.nombre} (${j.posicion})`).join(', ')} se retiran del
            fútbol profesional al terminar el año.
          </div>
        )}

        {/* Cuerpo scrollable */}
        <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:p-4 md:grid-cols-12">
          {/* Columna izquierda: Lista de jugadores que vencen */}
          <div className="space-y-1.5 md:col-span-6">
            <div className="flex items-center justify-between border-b-2 border-[#0b1528] pb-1">
              <span className="font-display text-xs font-black uppercase text-[#0f2143]">
                Vencen contrato ({jugadoresPorVencer.length})
              </span>
              <span className="font-display text-[10px] font-bold uppercase text-slate-600">
                ✓ {renovadosCount} renov. • {libresCount} libres
              </span>
            </div>

            <div className="max-h-[34vh] space-y-1.5 overflow-y-auto pr-1 md:max-h-[52vh]">
              {jugadoresPorVencer.map((j) => {
                const st = estados[j.id];
                const seleccionado = jugadorActivoId === j.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => seleccionarJugador(j)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 border-2 border-[#0b1528] px-2.5 py-1.5 text-left transition-colors ${
                      seleccionado
                        ? 'bg-amber-300 text-[#0b1528]'
                        : st.estado === 'RENOVADO'
                          ? 'bg-emerald-100 text-[#0b1528]'
                          : st.estado === 'LIBRE'
                            ? 'bg-rose-100 text-slate-600'
                            : 'bg-[#fffdf7] text-[#0b1528] hover:bg-amber-100'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`w-8 shrink-0 border border-[#0b1528] py-0.2 text-center font-display text-[9px] font-bold ${badgePosicion(
                          j.posicion
                        )}`}
                      >
                        {j.posicion}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-xs font-black leading-tight">
                          {j.nombre}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-700">
                          {j.edad} años • {formatearPlata(j.salarioSemanal)}/s
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-score text-lg leading-none font-bold">
                        {j.valoracion.toFixed(1)}
                      </span>
                      {st.estado === 'RENOVADO' ? (
                        <span className="border border-[#0b1528] bg-emerald-500 px-1.5 py-0.5 font-display text-[9px] font-black uppercase text-white">
                          ✓ OK
                        </span>
                      ) : st.estado === 'LIBRE' ? (
                        <span className="border border-[#0b1528] bg-rose-600 px-1.5 py-0.5 font-display text-[9px] font-black uppercase text-white">
                          LIBRE
                        </span>
                      ) : (
                        <span className="border border-[#0b1528] bg-[#0f2143] px-1.5 py-0.5 font-display text-[9px] font-bold uppercase text-amber-300">
                          VENCE
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Columna derecha: Mesa de negociación del jugador seleccionado */}
          <div className="md:col-span-6">
            {jugadorActivo && estadoActivo && posturaActiva ? (
              <div className="border-3 border-[#0b1528] bg-[#f6eed8] p-3 shadow-[4px_4px_0px_#0b1528]">
                <div className="flex items-center justify-between gap-2 border-b-2 border-[#0b1528] pb-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`border border-[#0b1528] px-1.5 py-0.2 font-display text-[10px] font-bold ${badgePosicion(
                          jugadorActivo.posicion
                        )}`}
                      >
                        {jugadorActivo.posicion}
                      </span>
                      <span className="truncate font-display text-base font-black uppercase text-[#0b1528]">
                        {jugadorActivo.nombre}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-slate-700">
                      {jugadorActivo.edad} años • Actual: {formatearPlata(jugadorActivo.salarioSemanal)}/sem
                    </div>
                  </div>
                  <div className="shrink-0 border-2 border-[#0b1528] bg-amber-300 px-2.5 py-1 text-center">
                    <div className="font-display text-[8px] font-bold uppercase">VAL</div>
                    <div className="font-score text-2xl leading-none font-bold">
                      {jugadorActivo.valoracion.toFixed(1)}
                    </div>
                  </div>
                </div>

                {/* Postura del representante + sueldo aproximado estimado si acepta renovar */}
                <div
                  className={`mt-2.5 border-2 border-[#0b1528] p-2 text-xs font-bold ${
                    posturaActiva.quiereIrseDivisionSuperior
                      ? 'bg-rose-100 text-rose-950'
                      : 'bg-sky-100 text-[#0f2143]'
                  }`}
                >
                  <div>💬 {posturaActiva.motivoInicial}</div>
                  {!posturaActiva.quiereIrseDivisionSuperior && (() => {
                    const estMin =
                      Math.max(
                        600,
                        Math.round((posturaActiva.salarioMinimoPedido * 0.95) / 100) * 100
                      );
                    const estMax =
                      Math.max(
                        estMin + 200,
                        Math.round((posturaActiva.salarioMinimoPedido * 1.08) / 100) * 100
                      );
                    return (
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t border-sky-300 pt-1 text-[11px] text-[#0b1528]">
                        <span>
                          💡 Pretensión estimada:{' '}
                          <strong className="text-emerald-800">
                            {formatearPlata(estMin)} – {formatearPlata(estMax)}/sem
                          </strong>
                        </span>
                        {estadoActivo.estado === 'PENDIENTE' && (
                          <button
                            type="button"
                            onClick={() => setSalarioPropuesto(posturaActiva.salarioMinimoPedido)}
                            className="cursor-pointer border border-[#0b1528] bg-amber-300 px-1.5 py-0.2 font-display text-[9px] font-black uppercase text-[#0b1528] hover:bg-amber-200"
                          >
                            Usar estimado
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {estadoActivo.estado === 'PENDIENTE' && (
                  <div className="mt-3 space-y-2.5">
                    {/* Propuesta salarial */}
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display text-[10px] font-black uppercase text-[#0b1528]">
                          Oferta Salarial (USD/sem)
                        </span>
                        <span className="bg-navy-retro border-2 border-[#0b1528] px-2 py-0.5 font-score text-xl leading-none font-bold text-amber-300">
                          {formatearPlata(salarioPropuesto)}/s
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSalarioPropuesto((v) => Math.max(600, v - 200))}
                          className="cursor-pointer border-2 border-[#0b1528] bg-rose-200 px-2.5 py-1 font-display text-sm font-black"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={600}
                          step={100}
                          value={salarioPropuesto}
                          onChange={(e) => setSalarioPropuesto(Math.max(0, Number(e.target.value)))}
                          className="w-full border-2 border-[#0b1528] bg-white px-2 py-1 text-center font-score text-xl font-bold text-[#0b1528]"
                        />
                        <button
                          type="button"
                          onClick={() => setSalarioPropuesto((v) => v + 200)}
                          className="cursor-pointer border-2 border-[#0b1528] bg-emerald-200 px-2.5 py-1 font-display text-sm font-black"
                        >
                          +
                        </button>
                      </div>

                      <div className="mt-1.5 grid grid-cols-4 gap-1">
                        {[
                          { label: 'Actual', mult: 1.0 },
                          { label: '+15%', mult: 1.15 },
                          { label: '+30%', mult: 1.3 },
                          { label: '+50%', mult: 1.5 },
                        ].map((op) => (
                          <button
                            key={op.label}
                            type="button"
                            onClick={() =>
                              setSalarioPropuesto(
                                Math.round((jugadorActivo.salarioSemanal * op.mult) / 100) * 100
                              )
                            }
                            className="cursor-pointer border border-[#0b1528] bg-white py-0.5 font-display text-[10px] font-bold uppercase hover:bg-amber-300"
                          >
                            {op.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Duración de contrato (en Primera: 1, 2 o 3 años; en Ascenso: fijo 1 año) */}
                    {club.categoria === 'PRIMERA' ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[10px] font-black uppercase text-[#0b1528]">
                          Duración del contrato:
                        </span>
                        <div className="flex gap-1.5">
                          {[1, 2, 3].map((a) => (
                            <button
                              key={a}
                              type="button"
                              onClick={() => setAniosPropuestos(a)}
                              className={`cursor-pointer border-2 border-[#0b1528] px-2.5 py-0.5 font-display text-xs font-black ${
                                aniosPropuestos === a
                                  ? 'bg-[#0f2143] text-amber-300'
                                  : 'bg-white text-[#0b1528]'
                              }`}
                            >
                              {a} {a === 1 ? 'año' : 'años'}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] font-bold text-slate-700">
                        Duración fija en el ascenso: <strong>1 año</strong>.
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleEnviarOferta}
                        className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-emerald-400 py-2 font-display text-xs font-black uppercase text-[#0b1528]"
                      >
                        <FileSignature className="h-4 w-4" />
                        OFERTAR RENOVACIÓN ({estadoActivo.intentosRestantes} int.)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDejarLibre(jugadorActivo.id)}
                        className="retro-btn flex cursor-pointer items-center gap-1 bg-rose-200 px-2.5 py-2 font-display text-[10px] font-black uppercase text-rose-950"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Libre
                      </button>
                    </div>
                  </div>
                )}

                {/* Feedback */}
                {estadoActivo.feedback && (
                  <div
                    className={`mt-2.5 flex items-start gap-2 border-2 border-[#0b1528] p-2 text-xs font-bold ${
                      estadoActivo.estado === 'RENOVADO'
                        ? 'bg-emerald-400 text-[#0b1528]'
                        : estadoActivo.estado === 'LIBRE'
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-300 text-[#0b1528]'
                    }`}
                  >
                    {estadoActivo.estado === 'RENOVADO' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                    ) : estadoActivo.estado === 'LIBRE' ? (
                      <XCircle className="h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{estadoActivo.feedback}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-500 bg-[#efe4c6] p-4 text-center text-xs font-bold text-slate-700">
                No tenés contratos por vencer este año.
              </div>
            )}
          </div>
        </div>

        {/* Pie fijo con acción para arrancar el año nuevo */}
        <div className="border-t-3 border-[#0b1528] bg-[#efe4c6] px-3.5 py-3 sm:px-5">
          <p className="mb-2 text-[11px] font-bold text-[#0f2143]">
            Quienes queden <strong>LIBRES</strong> se irán a otros clubes acordes a su nivel. Si se
            van muchos libres, la dirigencia reforzará tu presupuesto de fichajes para rearmar el
            plantel en el mercado de 5 semanas.
          </p>
          <button
            type="button"
            onClick={handleFinalizar}
            className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:text-base"
          >
            CONFIRMAR RENOVACIONES Y ARRANCAR TEMPORADA {temporadaQueTermina + 1}
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};
