import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Handshake,
  Info,
  ShieldAlert,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { Club, type Categoria, type ReporteScouting } from '../models';
import { nombreCategoria, soundEngine } from '../engine';
import { ClubCrest } from './ClubCrest';
import { badgePosicion, formatearPlata } from './uiHelpers';

const NIVEL_CAT: Record<Categoria, number> = {
  FEDERAL_A: 1,
  B_METRO: 2,
  B_NACIONAL: 3,
  PRIMERA: 4,
};

export type ModalidadFichaje = 'COMPRA' | 'PRESTAMO';

interface NegotiationModalProps {
  reporte: ReporteScouting;
  clubUsuario: Club;
  clubVendedor?: Club;
  onCerrar: () => void;
  onFicharJugador: (params: {
    reporte: ReporteScouting;
    modalidad: ModalidadFichaje;
    montoTransferencia: number;
    salarioSemanal: number;
  }) => void;
}

interface AnalisisPrestamo {
  disponible: boolean;
  motivoRechazo?: string;
  rolEnClub: 'TITULAR_CLAVE' | 'SUPLENTE' | 'JUVENIL_RODAJE';
  porcentajeMinimoExigido: number;
  cargoPrestamo: number;
}

function evaluarViabilidadPrestamo(
  reporte: ReporteScouting,
  clubUsuario: Club,
  clubVendedor?: Club
): AnalisisPrestamo {
  // 1. Nivel acorde a la categoría del club que lo pide
  const topePrestamo =
    clubUsuario.categoria === 'B_NACIONAL'
      ? 7.3
      : clubUsuario.categoria === 'B_METRO'
        ? 6.4
        : clubUsuario.categoria === 'FEDERAL_A'
          ? 6.1
          : 9.5;

  if (clubUsuario.categoria !== 'PRIMERA' && reporte.valoracion >= topePrestamo) {
    return {
      disponible: false,
      motivoRechazo: `${reporte.jugadorNombre} (${reporte.valoracion.toFixed(
        1
      )}) tiene una valoración demasiado alta para bajar a préstamo a tu categoría.`,
      rolEnClub: 'TITULAR_CLAVE',
      porcentajeMinimoExigido: 100,
      cargoPrestamo: 0,
    };
  }

  // 2. Verificar rol en su club actual (los clubes no ceden a préstamo a sus figuras/titulares clave)
  let esTitularClave = false;
  let esJuvenilRodaje = reporte.edad <= 23;

  if (clubVendedor) {
    const mismosPuesto = clubVendedor.plantel
      .filter((j) => j.posicion === reporte.posicion)
      .sort((a, b) => b.valoracion - a.valoracion);

    const rankingEnPuesto = mismosPuesto.findIndex((j) => j.id === reporte.jugadorId);
    const cupoTitularesPuesto =
      reporte.posicion === 'ARQ' ? 1 : reporte.posicion === 'DEL' ? 2 : 3;

    // Si está dentro de los mejores de su puesto y por encima del promedio del equipo, es titular clave
    const sobrePromedio = reporte.valoracion >= clubVendedor.valoracionGeneral + 0.1;
    if (rankingEnPuesto !== -1 && rankingEnPuesto < cupoTitularesPuesto && sobrePromedio) {
      esTitularClave = true;
    }

    // Además si el club vendedor tiene plantel muy corto (<= 13), no presta jugadores
    if (clubVendedor.plantel.length <= 13) {
      return {
        disponible: false,
        motivoRechazo: `${clubVendedor.nombre} tiene el plantel corto y no puede ceder jugadores a préstamo.`,
        rolEnClub: 'TITULAR_CLAVE',
        porcentajeMinimoExigido: 100,
        cargoPrestamo: 0,
      };
    }
  }

  if (esTitularClave) {
    return {
      disponible: false,
      motivoRechazo: `${reporte.clubOrigenNombre} considera a ${reporte.jugadorNombre} un titular importante y no lo cede a préstamo. Solo escuchan ofertas de compra definitiva.`,
      rolEnClub: 'TITULAR_CLAVE',
      porcentajeMinimoExigido: 100,
      cargoPrestamo: 0,
    };
  }

  // 3. Veterano (>= 34) no suele salir a préstamo si es figura o muy grande
  if (reporte.edad >= 35) {
    return {
      disponible: false,
      motivoRechazo: `Por su edad (${reporte.edad} años), ${reporte.clubOrigenNombre} prefiere una transferencia definitiva antes que un préstamo.`,
      rolEnClub: 'SUPLENTE',
      porcentajeMinimoExigido: 100,
      cargoPrestamo: 0,
    };
  }

  // 4. Calcular porcentaje mínimo de salario exigido y cargo simbólico (accesible para el ascenso)
  const hash = reporte.jugadorId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const esDePrimera = clubVendedor?.categoria === 'PRIMERA';

  let pctMin = 65;
  if (esDePrimera && esJuvenilRodaje) {
    // Juvenil suplente de Primera buscando rodaje en la B: el club dueño suele ayudar con parte del sueldo
    pctMin = 45 + (hash % 4) * 5; // 45% a 60%
  } else if (esDePrimera) {
    pctMin = 60 + (hash % 4) * 5; // 60% a 75%
  } else {
    // Misma categoría: piden cubrir mayor porcentaje del sueldo
    pctMin = 70 + (hash % 4) * 5; // 70% a 85%
  }

  const cargoPrestamo =
    esDePrimera && reporte.valoracion >= 6.8 ? 15_000 : reporte.valoracion >= 6.4 ? 5_000 : 0;

  return {
    disponible: true,
    rolEnClub: esJuvenilRodaje ? 'JUVENIL_RODAJE' : 'SUPLENTE',
    porcentajeMinimoExigido: Math.min(95, pctMin),
    cargoPrestamo,
  };
}

export const NegotiationModal: React.FC<NegotiationModalProps> = ({
  reporte,
  clubUsuario,
  clubVendedor,
  onCerrar,
  onFicharJugador,
}) => {
  const esDePrimera = clubVendedor?.categoria === 'PRIMERA';
  const bajaDeCategoria = clubVendedor
    ? NIVEL_CAT[clubUsuario.categoria] < NIVEL_CAT[clubVendedor.categoria]
    : false;

  const analisisPrestamo = useMemo(
    () => evaluarViabilidadPrestamo(reporte, clubUsuario, clubVendedor),
    [reporte, clubUsuario, clubVendedor]
  );

  // En el ascenso, si el préstamo está disponible y el jugador es caro para fichajes, sugerimos Préstamo por defecto
  const [modalidad, setModalidad] = useState<ModalidadFichaje>(() =>
    analisisPrestamo.disponible && reporte.valorMercado > clubUsuario.presupuestoFichajes * 0.45
      ? 'PRESTAMO'
      : 'COMPRA'
  );

  // Umbrales realistas para COMPRA
  const { minimoPase, minimoSalario } = useMemo(() => {
    const hash = reporte.jugadorId
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const variacionClub = 0.96 + (hash % 15) / 100;
    const extraPrimeraClub = esDePrimera ? 1.06 : 1.0;
    const minPase =
      Math.round((reporte.valorMercado * variacionClub * extraPrimeraClub) / 5_000) * 5_000;

    const variacionJugador = 1.0 + ((hash * 7) % 12) / 100;
    const extraBajarCat = bajaDeCategoria ? 1.2 : 1.0;
    const minSal =
      Math.round((reporte.salarioSemanal * variacionJugador * extraBajarCat) / 100) * 100;

    return { minimoPase: minPase, minimoSalario: minSal };
  }, [reporte, esDePrimera, bajaDeCategoria]);

  // Estado COMPRA
  const [montoPase, setMontoPase] = useState<number>(reporte.valorMercado);
  const [salarioPropuesto, setSalarioPropuesto] = useState<number>(
    Math.round((reporte.salarioSemanal * (bajaDeCategoria ? 1.15 : 1.05)) / 100) * 100
  );

  // Estado PRÉSTAMO (% del sueldo que paga tu club)
  const [porcentajeSueldo, setPorcentajeSueldo] = useState<number>(60);

  // 3 intentos compartidos en esta negociación
  const [intentosRestantes, setIntentosRestantes] = useState<number>(3);
  const [estado, setEstado] = useState<'EDITANDO' | 'ACEPTADA' | 'RECHAZADA_FINAL'>('EDITANDO');
  const [feedback, setFeedback] = useState<string | null>(null);

  const sueldoQuePagasPrestamo =
    Math.max(300, Math.round(((reporte.salarioSemanal * porcentajeSueldo) / 100) / 100) * 100);
  const sueldoQuePagaDueno = Math.max(0, reporte.salarioSemanal - sueldoQuePagasPrestamo);

  const costoFichajesActual =
    modalidad === 'COMPRA' ? montoPase : analisisPrestamo.cargoPrestamo;
  const costoSalarialActual =
    modalidad === 'COMPRA' ? salarioPropuesto : sueldoQuePagasPrestamo;

  const alcanzaFichajes = costoFichajesActual <= clubUsuario.presupuestoFichajes;
  const alcanzaSalarial = costoSalarialActual <= clubUsuario.presupuestoSalarialDisponible;

  const handleCambiarModalidad = (nueva: ModalidadFichaje) => {
    if (estado !== 'EDITANDO') return;
    setModalidad(nueva);
    setFeedback(null);
  };

  const handleEnviarPropuesta = (e: React.FormEvent) => {
    e.preventDefault();
    if (estado !== 'EDITANDO') return;

    if (modalidad === 'PRESTAMO' && !analisisPrestamo.disponible) {
      setFeedback(analisisPrestamo.motivoRechazo ?? 'No disponible a préstamo.');
      return;
    }

    if (!alcanzaFichajes) {
      setFeedback(
        `No te alcanza el Presupuesto de Fichajes (tenés ${formatearPlata(
          clubUsuario.presupuestoFichajes
        )}).`
      );
      return;
    }
    if (!alcanzaSalarial) {
      setFeedback(
        `Superás tu Presupuesto Salarial Libre (tenés ${formatearPlata(
          clubUsuario.presupuestoSalarialDisponible
        )}/sem disponibles).`
      );
      return;
    }

    if (modalidad === 'PRESTAMO') {
      if (porcentajeSueldo >= analisisPrestamo.porcentajeMinimoExigido) {
        soundEngine.playOferta();
        setEstado('ACEPTADA');
        setFeedback(
          `¡PRÉSTAMO CERRADO! ${reporte.clubOrigenNombre} aceptó ceder a ${reporte.jugadorNombre} cubriendo vos el ${porcentajeSueldo}% de su sueldo (${formatearPlata(
            sueldoQuePagasPrestamo
          )}/sem).`
        );
        onFicharJugador({
          reporte,
          modalidad: 'PRESTAMO',
          montoTransferencia: analisisPrestamo.cargoPrestamo,
          salarioSemanal: sueldoQuePagasPrestamo,
        });
        return;
      }

      const nuevosIntentos = intentosRestantes - 1;
      soundEngine.playError();
      setIntentosRestantes(nuevosIntentos);
      const msg = `${reporte.clubOrigenNombre} rechazó hacerse cargo del ${
        100 - porcentajeSueldo
      }% del sueldo: exigen que cubras un mayor porcentaje del salario.`;

      if (nuevosIntentos <= 0) {
        setEstado('RECHAZADA_FINAL');
        setFeedback(`Se cayó el préstamo: ${msg}`);
      } else {
        setFeedback(`${msg} Te quedan ${nuevosIntentos} intento(s).`);
      }
      return;
    }

    // Modalidad COMPRA
    const clubAcepta = montoPase >= minimoPase;
    const jugadorAcepta = salarioPropuesto >= minimoSalario;

    if (clubAcepta && jugadorAcepta) {
      soundEngine.playOferta();
      setEstado('ACEPTADA');
      setFeedback(
        `¡TRATO CERRADO! ${reporte.clubOrigenNombre} aceptó la compra y ${reporte.jugadorNombre} firmó su contrato con ${clubUsuario.nombre}.`
      );
      onFicharJugador({
        reporte,
        modalidad: 'COMPRA',
        montoTransferencia: montoPase,
        salarioSemanal: salarioPropuesto,
      });
      return;
    }

    const nuevosIntentos = intentosRestantes - 1;
    soundEngine.playError();
    setIntentosRestantes(nuevosIntentos);

    const motivos: string[] = [];
    if (!clubAcepta) {
      motivos.push(
        `${reporte.clubOrigenNombre} consideró insuficiente el monto de transferencia.`
      );
    }
    if (!jugadorAcepta) {
      motivos.push(
        bajaDeCategoria
          ? `${reporte.jugadorNombre} pidió un salario más alto para bajar a jugar en ${nombreCategoria(
              clubUsuario.categoria
            )}.`
          : `${reporte.jugadorNombre} pretende una mejora salarial para firmar.`
      );
    }

    if (nuevosIntentos <= 0) {
      setEstado('RECHAZADA_FINAL');
      setFeedback(`Se cayeron las negociaciones: ${motivos.join(' ')}`);
    } else {
      setFeedback(`${motivos.join(' ')} Te quedan ${nuevosIntentos} intento(s).`);
    }
  };

  // Bloqueamos el scroll de fondo mientras la negociación está abierta
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-2 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="newspaper-bg relative max-h-[96dvh] w-full max-w-xl overflow-y-auto border-4 border-[#0b1528] shadow-[8px_8px_0px_#0b1528]">
        {/* Cabecera compacta */}
        <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-3 py-2 text-white sm:px-4">
          <div className="flex items-center gap-1.5">
            <Handshake className="h-4 w-4 text-amber-300" />
            <span className="font-arcade text-[8px] text-amber-300 sm:text-[10px]">
              NEGOCIACIÓN • COMPRA O PRÉSTAMO
            </span>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="cursor-pointer border-2 border-white bg-[#1c3b73] p-1 text-white hover:bg-rose-600"
            aria-label="Cerrar negociación"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Info compacta del jugador (Valor y Salario bien legibles en una sola franja) */}
        <div className="flex items-center justify-between gap-2 border-b-3 border-[#0b1528] bg-sky-300 px-3 py-2 text-[#0b1528] sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="shrink-0 scale-85 sm:scale-100">
              <ClubCrest
                sigla={reporte.clubOrigenSigla}
                colorPrimario={reporte.clubOrigenColorPrimario}
                colorSecundario={reporte.clubOrigenColorSecundario}
                patron={reporte.clubOrigenPatronEscudo}
                escudoUrl={reporte.clubOrigenEscudoUrl}
                size={40}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`shrink-0 border border-[#0b1528] px-1 py-0.2 font-display text-[9px] font-bold ${badgePosicion(
                    reporte.posicion
                  )}`}
                >
                  {reporte.posicion}
                </span>
                <span className="truncate font-display text-sm font-black uppercase sm:text-lg">
                  {reporte.jugadorNombre}
                </span>
              </div>
              <div className="truncate text-[10px] font-bold text-slate-900 sm:text-xs">
                {reporte.clubOrigenNombre} • {reporte.edad} años
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="border-2 border-[#0b1528] bg-amber-200 px-1.5 py-0.5 font-score text-sm leading-none font-bold text-[#0b1528] sm:text-lg">
                  Val: {formatearPlata(reporte.valorMercado)}
                </span>
                <span className="border-2 border-[#0b1528] bg-[#f6eed8] px-1.5 py-0.5 font-score text-sm leading-none font-bold text-[#0f2143] sm:text-lg">
                  Sueldo: {formatearPlata(reporte.salarioSemanal)}/s
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0 border-2 border-[#0b1528] bg-amber-300 px-2 py-1 text-center">
            <div className="font-display text-[8px] font-bold uppercase">VAL</div>
            <div className="font-score text-xl leading-none font-bold sm:text-2xl">
              {reporte.valoracion.toFixed(1)}
            </div>
          </div>
        </div>

        <form onSubmit={handleEnviarPropuesta} className="space-y-2.5 p-2.5 sm:space-y-3 sm:p-4">
          {/* Selector de Modalidad: COMPRA vs PRÉSTAMO */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={estado !== 'EDITANDO'}
              onClick={() => handleCambiarModalidad('COMPRA')}
              className={`retro-btn flex cursor-pointer items-center justify-center gap-1.5 py-1.5 font-display text-[11px] font-black uppercase sm:py-2 sm:text-xs ${
                modalidad === 'COMPRA'
                  ? 'bg-[#0f2143] text-amber-300'
                  : 'bg-[#efe4c6] text-slate-800 hover:bg-amber-100'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              Compra
            </button>

            <button
              type="button"
              disabled={estado !== 'EDITANDO'}
              onClick={() => handleCambiarModalidad('PRESTAMO')}
              className={`retro-btn flex cursor-pointer items-center justify-center gap-1.5 py-1.5 font-display text-[11px] font-black uppercase sm:py-2 sm:text-xs ${
                modalidad === 'PRESTAMO'
                  ? 'bg-[#0f2143] text-sky-300'
                  : 'bg-[#efe4c6] text-slate-800 hover:bg-sky-100'
              }`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Préstamo
              {analisisPrestamo.disponible && (
                <span className="border border-[#0b1528] bg-emerald-400 px-1 py-0.2 text-[8px] text-[#0b1528]">
                  OK
                </span>
              )}
            </button>
          </div>

          {/* Tus 2 presupuestos disponibles en 1 sola fila compacta */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between border-2 border-[#0b1528] bg-emerald-100 px-2 py-1 text-[10px] sm:px-3 sm:py-1.5 sm:text-xs">
              <span className="font-display font-bold uppercase text-emerald-950">Fichajes:</span>
              <span className="font-score text-base leading-none font-bold text-emerald-900 sm:text-lg">
                {formatearPlata(clubUsuario.presupuestoFichajes)}
              </span>
            </div>
            <div className="flex items-center justify-between border-2 border-[#0b1528] bg-sky-100 px-2 py-1 text-[10px] sm:px-3 sm:py-1.5 sm:text-xs">
              <span className="font-display font-bold uppercase text-sky-950">Salarial:</span>
              <span className="font-score text-base leading-none font-bold text-sky-900 sm:text-lg">
                {formatearPlata(clubUsuario.presupuestoSalarialDisponible)}/s
              </span>
            </div>
          </div>

          {modalidad === 'COMPRA' ? (
            <>
              {/* 1. Monto de transferencia compacto */}
              <div className="border-2 border-[#0b1528] bg-amber-50 p-2 sm:p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="monto-pase"
                    className="font-display text-[10px] font-black uppercase text-[#0b1528] sm:text-xs"
                  >
                    1. Oferta Transferencia (USD)
                  </label>
                  <span className="bg-navy-retro border-2 border-[#0b1528] px-2 py-0.5 font-score text-lg leading-none font-bold text-emerald-400 sm:text-2xl">
                    {formatearPlata(montoPase)}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={estado !== 'EDITANDO'}
                    onClick={() =>
                      setMontoPase((v) =>
                        Math.max(5_000, v - (reporte.valorMercado >= 1_000_000 ? 50_000 : 10_000))
                      )
                    }
                    className="cursor-pointer border-2 border-[#0b1528] bg-rose-200 px-2.5 py-1 font-display text-sm font-black text-[#0b1528] hover:bg-rose-300 disabled:opacity-50"
                  >
                    −
                  </button>
                  <input
                    id="monto-pase"
                    type="number"
                    min={5000}
                    step={5000}
                    disabled={estado !== 'EDITANDO'}
                    value={montoPase}
                    onChange={(e) => setMontoPase(Math.max(0, Number(e.target.value)))}
                    className="w-full border-2 border-[#0b1528] bg-white px-2 py-1 text-center font-score text-lg font-bold text-[#0b1528] focus:bg-amber-100 focus:outline-none sm:text-xl"
                  />
                  <button
                    type="button"
                    disabled={estado !== 'EDITANDO'}
                    onClick={() =>
                      setMontoPase(
                        (v) => v + (reporte.valorMercado >= 1_000_000 ? 50_000 : 10_000)
                      )
                    }
                    className="cursor-pointer border-2 border-[#0b1528] bg-emerald-200 px-2.5 py-1 font-display text-sm font-black text-[#0b1528] hover:bg-emerald-300 disabled:opacity-50"
                  >
                    +
                  </button>
                </div>

                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {[
                    { label: '-10%', mult: 0.9 },
                    { label: 'Mercado', mult: 1.0 },
                    { label: '+15%', mult: 1.15 },
                    { label: '+25%', mult: 1.25 },
                  ].map((op) => (
                    <button
                      key={op.label}
                      type="button"
                      disabled={estado !== 'EDITANDO'}
                      onClick={() =>
                        setMontoPase(
                          Math.round((reporte.valorMercado * op.mult) / 5_000) * 5_000
                        )
                      }
                      className="cursor-pointer border border-[#0b1528] bg-white px-1 py-0.5 font-display text-[10px] font-bold uppercase hover:bg-amber-300 disabled:opacity-50"
                    >
                      {op.label}
                    </button>
                  ))}
                </div>

                {!alcanzaFichajes && estado === 'EDITANDO' && (
                  <p className="mt-1 text-[10px] font-bold text-rose-600">
                    ⚠ Supera tu presupuesto de fichajes disponible.
                  </p>
                )}
              </div>

              {/* 2. Propuesta salarial compacta */}
              <div className="border-2 border-[#0b1528] bg-sky-50 p-2 sm:p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="salario-propuesto"
                    className="font-display text-[10px] font-black uppercase text-[#0b1528] sm:text-xs"
                  >
                    2. Salario Semanal (USD/sem)
                  </label>
                  <span className="bg-navy-retro border-2 border-[#0b1528] px-2 py-0.5 font-score text-lg leading-none font-bold text-amber-300 sm:text-2xl">
                    {formatearPlata(salarioPropuesto)}/s
                  </span>
                </div>

                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={estado !== 'EDITANDO'}
                    onClick={() => setSalarioPropuesto((v) => Math.max(500, v - 200))}
                    className="cursor-pointer border-2 border-[#0b1528] bg-rose-200 px-2.5 py-1 font-display text-sm font-black text-[#0b1528] hover:bg-rose-300 disabled:opacity-50"
                  >
                    −
                  </button>
                  <input
                    id="salario-propuesto"
                    type="number"
                    min={500}
                    step={100}
                    disabled={estado !== 'EDITANDO'}
                    value={salarioPropuesto}
                    onChange={(e) => setSalarioPropuesto(Math.max(0, Number(e.target.value)))}
                    className="w-full border-2 border-[#0b1528] bg-white px-2 py-1 text-center font-score text-lg font-bold text-[#0b1528] focus:bg-sky-100 focus:outline-none sm:text-xl"
                  />
                  <button
                    type="button"
                    disabled={estado !== 'EDITANDO'}
                    onClick={() => setSalarioPropuesto((v) => v + 200)}
                    className="cursor-pointer border-2 border-[#0b1528] bg-emerald-200 px-2.5 py-1 font-display text-sm font-black text-[#0b1528] hover:bg-emerald-300 disabled:opacity-50"
                  >
                    +
                  </button>
                </div>

                <div className="mt-1.5 grid grid-cols-4 gap-1">
                  {[
                    { label: 'Actual', mult: 1.0 },
                    { label: '+15%', mult: 1.15 },
                    { label: '+30%', mult: 1.3 },
                    { label: '+45%', mult: 1.45 },
                  ].map((op) => (
                    <button
                      key={op.label}
                      type="button"
                      disabled={estado !== 'EDITANDO'}
                      onClick={() =>
                        setSalarioPropuesto(
                          Math.round((reporte.salarioSemanal * op.mult) / 100) * 100
                        )
                      }
                      className="cursor-pointer border border-[#0b1528] bg-white px-1 py-0.5 font-display text-[10px] font-bold uppercase hover:bg-sky-300 disabled:opacity-50"
                    >
                      {op.label}
                    </button>
                  ))}
                </div>

                {!alcanzaSalarial && estado === 'EDITANDO' && (
                  <p className="mt-1 text-[10px] font-bold text-rose-600">
                    ⚠ Supera tu presupuesto salarial libre.
                  </p>
                )}
              </div>
            </>
          ) : !analisisPrestamo.disponible ? (
            /* Préstamo NO viable según condiciones realistas */
            <div className="border-3 border-[#0b1528] bg-rose-600 p-3 text-white shadow-[4px_4px_0px_#0b1528]">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <h3 className="font-display text-xs font-black uppercase sm:text-sm">
                    Préstamo no disponible
                  </h3>
                  <p className="mt-0.5 text-[11px] font-semibold text-rose-50 sm:text-xs">
                    {analisisPrestamo.motivoRechazo}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Negociación de PRÉSTAMO compacta */
            <div className="space-y-2">
              <div className="flex items-start gap-2 border-2 border-[#0b1528] bg-sky-100 p-2 text-[11px] font-bold text-[#0f2143]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700" />
                <span>
                  {analisisPrestamo.rolEnClub === 'JUVENIL_RODAJE'
                    ? `${reporte.clubOrigenNombre} cede a este juvenil para que sume rodaje.`
                    : `${reporte.clubOrigenNombre} acepta negociar un préstamo.`}
                  {analisisPrestamo.cargoPrestamo > 0
                    ? ` Cargo: ${formatearPlata(analisisPrestamo.cargoPrestamo)}.`
                    : ' Sin cargo (solo sueldo).'}
                </span>
              </div>

              <div className="border-2 border-[#0b1528] bg-[#efe4c6] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pct-sueldo"
                    className="font-display text-[11px] font-black uppercase text-[#0b1528]"
                  >
                    % de sueldo que pagás:
                  </label>
                  <span className="border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-score text-xl leading-none font-bold text-amber-300">
                    {porcentajeSueldo}%
                  </span>
                </div>

                <input
                  id="pct-sueldo"
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  disabled={estado !== 'EDITANDO'}
                  value={porcentajeSueldo}
                  onChange={(e) => setPorcentajeSueldo(Number(e.target.value))}
                  className="mt-2 w-full accent-[#0f2143]"
                />

                <div className="mt-1.5 grid grid-cols-5 gap-1">
                  {[30, 50, 65, 80, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={estado !== 'EDITANDO'}
                      onClick={() => setPorcentajeSueldo(pct)}
                      className={`cursor-pointer border border-[#0b1528] py-0.5 font-display text-[10px] font-black ${
                        porcentajeSueldo === pct
                          ? 'bg-[#0f2143] text-amber-300'
                          : 'bg-white text-[#0b1528] hover:bg-amber-200'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>

                {/* Reparto visual del sueldo */}
                <div className="mt-2 grid grid-cols-2 gap-2 text-center">
                  <div className="border-2 border-[#0b1528] bg-amber-200 p-1.5">
                    <div className="font-display text-[9px] font-bold uppercase text-slate-700">
                      Paga {clubUsuario.sigla} ({porcentajeSueldo}%)
                    </div>
                    <div className="font-score text-lg leading-none font-bold text-[#0b1528]">
                      {formatearPlata(sueldoQuePagasPrestamo)}/s
                    </div>
                  </div>
                  <div className="border-2 border-[#0b1528] bg-sky-200 p-1.5">
                    <div className="font-display text-[9px] font-bold uppercase text-slate-700">
                      Paga {reporte.clubOrigenSigla} ({100 - porcentajeSueldo}%)
                    </div>
                    <div className="font-score text-lg leading-none font-bold text-[#0b1528]">
                      {formatearPlata(sueldoQuePagaDueno)}/s
                    </div>
                  </div>
                </div>

                {!alcanzaSalarial && estado === 'EDITANDO' && (
                  <p className="mt-1.5 text-[10px] font-bold text-rose-600">
                    ⚠ Tu parte del sueldo supera tu presupuesto salarial libre.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Feedback de negociación */}
          {feedback && (
            <div
              className={`flex items-start gap-2 border-2 border-[#0b1528] p-2 text-[11px] font-bold sm:text-xs ${
                estado === 'ACEPTADA'
                  ? 'bg-emerald-400 text-[#0b1528]'
                  : estado === 'RECHAZADA_FINAL'
                    ? 'bg-rose-600 text-white'
                    : 'bg-amber-300 text-[#0b1528]'
              }`}
            >
              {estado === 'ACEPTADA' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : estado === 'RECHAZADA_FINAL' ? (
                <XCircle className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedback}</span>
            </div>
          )}

          {/* Botones de acción */}
          {estado === 'EDITANDO' ? (
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={
                  !alcanzaFichajes ||
                  !alcanzaSalarial ||
                  (modalidad === 'PRESTAMO' && !analisisPrestamo.disponible)
                }
                className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-emerald-400 px-3 py-2 font-display text-xs font-black uppercase tracking-wider text-[#0b1528] sm:py-2.5 sm:text-sm"
              >
                <Handshake className="h-4 w-4" />
                {modalidad === 'PRESTAMO'
                  ? `ENVIAR PRÉSTAMO (${intentosRestantes})`
                  : `ENVIAR COMPRA (${intentosRestantes})`}
              </button>
              <button
                type="button"
                onClick={onCerrar}
                className="retro-btn cursor-pointer bg-slate-200 px-3 py-2 font-display text-[11px] font-bold uppercase text-slate-800"
              >
                Cerrar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onCerrar}
              className="retro-btn w-full cursor-pointer bg-amber-400 py-2.5 font-display text-xs font-black uppercase tracking-wider text-[#0b1528] sm:text-sm"
            >
              {estado === 'ACEPTADA' ? '¡IR AL PLANTEL Y ARMAR EL EQUIPO!' : 'CERRAR NEGOCIACIÓN'}
            </button>
          )}
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
