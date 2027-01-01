import {
  Club,
  Jugador,
  type BalanceSemanal,
  type ConfigTactica,
  type EnfoqueEntrenamiento,
  type EventoMedico,
  type Formacion,
  type GolEvento,
  type ModificadoresFechaEvento,
  type Partido,
  type PosturaTactica,
  type ResumenFechaUsuario,
} from '../models';
import { FORMACIONES, seleccionarMejorOnce } from './formations';
import { calcularTabla, obtenerPosicionClub } from './standings';

const MOTIVOS_LESION = [
  'Desgarro en el isquiotibial',
  'Esguince de tobillo derecho',
  'Distensión muscular en el gemelo',
  'Sobrecarga en el aductor',
  'Traumatismo en la rodilla',
  'Contractura fuerte en el cuádriceps',
];

const COSTO_VIAJE_POR_CATEGORIA = {
  PRIMERA: 22_000,
  B_NACIONAL: 7_500,
  B_METRO: 2_500,
  FEDERAL_A: 6_000,
} as const;

interface FuerzaEquipo {
  ataque: number;
  medio: number;
  defensa: number;
  titulares: Jugador[];
}

function valoracionEfectivaJugador(j: Jugador, fueraDePuesto: boolean): number {
  let val = j.valoracion;
  if (j.noDisponible) val -= 3.0;
  // Fuera de su posición prácticamente no rinde (-65% de efectividad, hundiendo esa línea del equipo)
  if (fueraDePuesto) val = val * 0.35;
  if (j.energia < 60) val -= 1.15;
  else if (j.energia < 80) val -= 0.45;
  return Math.max(1.0, val);
}

function calcularFuerzaEquipo(
  club: Club,
  titularesIds: string[],
  formacion: Formacion,
  postura: PosturaTactica,
  entrenamiento: EnfoqueEntrenamiento | null,
  esLocal: boolean,
  bonusEventoGeneral = 0
): FuerzaEquipo {
  const slots = FORMACIONES[formacion];
  const titulares: Jugador[] = [];
  const valsAtaque: number[] = [];
  const valsMedio: number[] = [];
  const valsDefensa: number[] = [];

  titularesIds.forEach((id, idx) => {
    const jugador = club.obtenerJugador(id);
    if (!jugador) return;
    titulares.push(jugador);
    const slot = slots[idx];
    const fueraDePuesto = slot ? jugador.posicion !== slot.posicionRequerida : false;
    const eff = valoracionEfectivaJugador(jugador, fueraDePuesto);

    const linea = slot ? slot.posicionRequerida : jugador.posicion;
    if (linea === 'DEL') valsAtaque.push(eff);
    else if (linea === 'MED') valsMedio.push(eff);
    else valsDefensa.push(eff);
  });

  const avg = (arr: number[], fallback: number) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : fallback;

  let ataque = avg(valsAtaque, club.ataque);
  let medio = avg(valsMedio, club.medio);
  let defensa = avg(valsDefensa, club.defensa);

  // Bonus de entrenamiento semanal
  if (entrenamiento === 'INTENSIDAD_FISICA') {
    ataque += 0.3;
    medio += 0.3;
    defensa += 0.3;
  } else if (entrenamiento === 'TACTICA_DEFENSIVA') {
    defensa += 0.4;
  } else if (entrenamiento === 'TACTICA_OFENSIVA') {
    ataque += 0.4;
  }

  // Postura táctica + regla oculta del ascenso argentino (B Nacional, B Metro y Federal A)
  if (postura === 'DEFENSIVO_RUSTICO') {
    defensa += 0.35;
    ataque -= 0.25;
    if (club.categoria !== 'PRIMERA') {
      defensa += 0.35;
      medio += 0.2;
    }
  } else if (postura === 'OFENSIVO') {
    ataque += 0.35;
    defensa -= 0.3;
  } else {
    medio += 0.1;
  }

  // Ventaja de localía (la hinchada pesa en el ascenso)
  if (esLocal) {
    ataque += 0.3;
    medio += 0.25;
    defensa += 0.3;
  }

  // Bonus / penalización de evento aleatorio semanal
  if (bonusEventoGeneral !== 0) {
    ataque += bonusEventoGeneral;
    medio += bonusEventoGeneral;
    defensa += bonusEventoGeneral;
  }

  return { ataque, medio, defensa, titulares };
}

function elegirGoleador(titulares: Jugador[]): Jugador {
  // Los delanteros y los jugadores de mayor valoración concentran la gran mayoría de los goles
  const pesos = titulares.map((j) => {
    let base = 1;
    if (j.posicion === 'DEL') base = 11.5;
    else if (j.posicion === 'MED') base = 2.3;
    else if (j.posicion === 'DEF') base = 0.55;
    else base = 0.01;

    const factorCalidad = Math.pow(Math.max(1, j.valoracion) / 5.0, 3.2);
    return base * factorCalidad;
  });

  const total = pesos.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < titulares.length; i++) {
    r -= pesos[i];
    if (r <= 0) return titulares[i];
  }
  return titulares[titulares.length - 1];
}

function simularGoles(
  ataquePropio: number,
  medioPropio: number,
  defensaRival: number,
  medioRival: number,
  posturaPropia: PosturaTactica,
  posturaRival: PosturaTactica,
  factorEventoGoles = 1
): number {
  const dominioMedio = (medioPropio - medioRival) * 0.25;
  const ventajaOfensiva = ataquePropio - defensaRival + dominioMedio;

  // Incidencia real de la postura de juego en el ritmo y cantidad de goles del partido
  let factorRitmo = factorEventoGoles;
  if (posturaPropia === 'DEFENSIVO_RUSTICO') factorRitmo *= 0.84;
  else if (posturaPropia === 'OFENSIVO') factorRitmo *= 1.28;

  if (posturaRival === 'DEFENSIVO_RUSTICO') factorRitmo *= 0.88;
  else if (posturaRival === 'OFENSIVO') factorRitmo *= 1.22;

  const baseEsperado = Math.max(0.32, Math.min(3.5, 1.18 + ventajaOfensiva * 0.42));
  const esperado = Math.max(0.24, Math.min(4.2, baseEsperado * factorRitmo));

  // Simulación tipo Poisson por 7 tramos de partido
  let goles = 0;
  const probPorTramo = Math.min(0.48, esperado / 7);
  for (let tramo = 0; tramo < 7; tramo++) {
    if (Math.random() < probPorTramo) {
      goles += 1;
    }
  }
  return goles;
}

function elegirFigura(
  titularesLocal: Jugador[],
  titularesVisitante: Jugador[],
  golesLocal: number,
  golesVisitante: number,
  goleadores: GolEvento[]
): { jugadorId: string; jugadorNombre: string; clubId: string; puntaje: number } {
  const golesPorJugador = new Map<string, number>();
  for (const g of goleadores) {
    golesPorJugador.set(g.jugadorId, (golesPorJugador.get(g.jugadorId) ?? 0) + 1);
  }

  const candidatos = [...titularesLocal, ...titularesVisitante].map((j) => {
    const esLocal = titularesLocal.some((t) => t.id === j.id);
    const gano = (esLocal && golesLocal > golesVisitante) || (!esLocal && golesVisitante > golesLocal);
    const empato = golesLocal === golesVisitante;
    const goles = golesPorJugador.get(j.id) ?? 0;

    let puntaje = 5.5 + (j.valoracion / 10) * 1.4 + Math.random() * 1.3;
    if (gano) puntaje += 0.7;
    else if (empato) puntaje += 0.2;
    puntaje += goles * 1.25;
    if ((j.posicion === 'ARQ' || j.posicion === 'DEF') && ((esLocal && golesVisitante === 0) || (!esLocal && golesLocal === 0))) {
      puntaje += 0.85;
    }

    return {
      jugador: j,
      puntaje: Math.min(10, Math.round(puntaje * 10) / 10),
    };
  });

  candidatos.sort((a, b) => b.puntaje - a.puntaje);
  const ganador = candidatos[0];
  return {
    jugadorId: ganador.jugador.id,
    jugadorNombre: ganador.jugador.nombre,
    clubId: ganador.jugador.clubId,
    puntaje: ganador.puntaje,
  };
}

function procesarPostPartidoPlantel(
  club: Club,
  titularesIds: Set<string>,
  entrenamiento: EnfoqueEntrenamiento | null,
  resultado: 'VICTORIA' | 'EMPATE' | 'DERROTA',
  registrarEventos: boolean,
  desgasteEventoExtra = 0
): {
  eventosMedicos: EventoMedico[];
  progresiones: { jugadorNombre: string; delta: number; nuevaValoracion: number }[];
} {
  const eventosMedicos: EventoMedico[] = [];
  const progresiones: { jugadorNombre: string; delta: number; nuevaValoracion: number }[] = [];

  for (const jugador of club.plantel) {
    // 1. Avance de sanciones y lesiones existentes
    if (jugador.estaSancionado) {
      jugador.semanasSancionado = Math.max(0, jugador.semanasSancionado - 1);
      jugador.ajustarEnergia(15);
      continue;
    }

    if (jugador.estaLesionado) {
      jugador.semanasLesionado = Math.max(0, jugador.semanasLesionado - 1);
      jugador.ajustarEnergia(12);
      if (jugador.semanasLesionado === 0 && registrarEventos) {
        eventosMedicos.push({
          jugadorId: jugador.id,
          jugadorNombre: jugador.nombre,
          posicion: jugador.posicion,
          tipo: 'RECUPERADO',
        });
      }
      continue;
    }

    const jugo = titularesIds.has(jugador.id);
    const energiaPrePartido = jugador.energia;

    // 2. Desgaste / Recuperación de energía (gradual y diferenciado por jugador, edad y puesto)
    if (jugo) {
      // Resistencia individual determinística por jugador (0.62 = pulmón, hasta 1.18 = se cansa más)
      const hashRes = jugador.id
        .split('')
        .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 100, 0);
      const factorResistencia = 0.62 + (hashRes / 100) * 0.56;

      // Edad: jóvenes se desgastan menos, veteranos un poco más
      const factorEdad =
        jugador.edad <= 23 ? 0.78 : jugador.edad <= 30 ? 0.95 : jugador.edad <= 33 ? 1.12 : 1.28;

      const basePuesto =
        jugador.posicion === 'ARQ'
          ? 1.2
          : jugador.posicion === 'MED'
            ? 3.4
            : 2.6;

      const azar = (Math.random() - 0.35) * 1.6; // ligera variación partido a partido
      const extraIntensidad = entrenamiento === 'INTENSIDAD_FISICA' ? 1.5 : 0;
      const desgasteTotal = Math.max(
        1,
        Math.round((basePuesto * factorResistencia * factorEdad) + azar + extraIntensidad + desgasteEventoExtra)
      );
      jugador.ajustarEnergia(-desgasteTotal);

      // 3. Riesgo de lesión realista (muy bajo si está sano, sube si juega fundido)
      let probLesion = 0.004;
      if (entrenamiento === 'INTENSIDAD_FISICA') probLesion += 0.008;
      if (energiaPrePartido < 60) probLesion += 0.055; // "Entre algodones"
      else if (energiaPrePartido < 80) probLesion += 0.012;

      if (Math.random() < probLesion) {
        const semanas = Math.random() < 0.55 ? 1 : Math.random() < 0.85 ? 2 : 3;
        jugador.semanasLesionado = semanas;
        if (registrarEventos) {
          const motivo = MOTIVOS_LESION[Math.floor(Math.random() * MOTIVOS_LESION.length)];
          eventosMedicos.push({
            jugadorId: jugador.id,
            jugadorNombre: jugador.nombre,
            posicion: jugador.posicion,
            tipo: 'NUEVA_LESION',
            semanas,
            motivo,
          });
        }
      }

      // 4. Progresión/regresión realista según edad y resultado (solo para quienes JUEGAN)
      let probSubir = 0;
      let probBajar = 0;

      if (jugador.edad <= 21) {
        // Juveniles que juegan de titular crecen rápido (+0.3 a +0.5 en un torneo)
        probSubir = resultado === 'VICTORIA' ? 0.38 : resultado === 'EMPATE' ? 0.26 : 0.14;
      } else if (jugador.edad <= 25) {
        // Jóvenes en ascenso (ej. 22-25 años) crecen bien si tienen continuidad
        probSubir = resultado === 'VICTORIA' ? 0.30 : resultado === 'EMPATE' ? 0.20 : 0.10;
      } else if (jugador.edad <= 30) {
        // Edad plena: leve suba si ganan, leve baja si pierden
        probSubir = resultado === 'VICTORIA' ? 0.15 : resultado === 'EMPATE' ? 0.06 : 0;
        probBajar = resultado === 'DERROTA' ? 0.05 : 0;
      } else if (jugador.edad === 31) {
        probSubir = resultado === 'VICTORIA' ? 0.08 : 0;
        probBajar = resultado === 'DERROTA' ? 0.08 : 0.03;
      } else if (jugador.edad <= 33) {
        // Veteranos (+32): empiezan a bajar gradualmente
        probBajar = resultado === 'DERROTA' ? 0.16 : resultado === 'EMPATE' ? 0.11 : 0.06;
      } else {
        // Muy veteranos (34+): desgaste notorio por edad
        probBajar = resultado === 'DERROTA' ? 0.26 : resultado === 'EMPATE' ? 0.18 : 0.12;
      }

      const roll = Math.random();
      if (roll < probSubir) {
        const delta = jugador.aplicarCambioValoracion(0.1);
        if (delta !== 0 && registrarEventos) {
          progresiones.push({
            jugadorNombre: jugador.nombre,
            delta,
            nuevaValoracion: jugador.valoracion,
          });
        }
      } else if (roll < probSubir + probBajar) {
        const delta = jugador.aplicarCambioValoracion(-0.1);
        if (delta !== 0 && registrarEventos) {
          progresiones.push({
            jugadorNombre: jugador.nombre,
            delta,
            nuevaValoracion: jugador.valoracion,
          });
        }
      }
    } else {
      // Un partido completo en el banco recupera al jugador al 100%
      jugador.energia = 100;
      // Quien no juega se mantiene (solo veteranos 34+ pueden bajar levemente por inactividad/edad)
      if (jugador.edad >= 34 && Math.random() < 0.09) {
        const delta = jugador.aplicarCambioValoracion(-0.1);
        if (delta !== 0 && registrarEventos) {
          progresiones.push({
            jugadorNombre: jugador.nombre,
            delta,
            nuevaValoracion: jugador.valoracion,
          });
        }
      }
    }

    // Bonus de enfoque Recuperación para todo el plantel
    if (entrenamiento === 'RECUPERACION') {
      jugador.ajustarEnergia(18);
    }
  }

  return { eventosMedicos, progresiones };
}

function calcularBalanceEconomico(
  club: Club,
  esLocal: boolean,
  posicionTabla: number,
  totalEquiposZona: number,
  modEvento?: ModificadoresFechaEvento
): BalanceSemanal {
  const presupuestoAnterior = club.presupuestoFichajes;
  const masaSalarial = club.masaSalarialSemanal;

  let recaudacionEntradas = 0;
  let espectadoresEstimados = 0;
  let operativoPolicial = 0;
  let costoViaje = 0;

  if (esLocal) {
    if (modEvento?.aPuertasCerradas) {
      espectadoresEstimados = 0;
      recaudacionEntradas = 0;
      operativoPolicial = club.categoria === 'PRIMERA' ? 10_000 : 3_000;
    } else {
      // Posición relativa (0 = puntero, 1 = último peleando descenso)
      const relPos = totalEquiposZona > 1 ? (posicionTabla - 1) / (totalEquiposZona - 1) : 0.5;
      const peleandoDescenso = posicionTabla >= Math.max(4, totalEquiposZona - 1);

      const factorPosicion = peleandoDescenso ? 0.44 : Math.max(0.68, 1.22 - relPos * 0.52);
      const factorPopularidad = 0.3 + (club.popularidad / 100) * 0.55;
      const ocupacion = Math.min(
        0.96,
        Math.max(0.2, factorPopularidad * factorPosicion + (modEvento?.bonusConcurrencia ?? 0))
      );
      espectadoresEstimados = Math.round((club.capacidadEstadio * ocupacion) / 50) * 50;

      // Recaudación calibrada para que de local el balance sea generalmente positivo
      // (y compense el viaje de visitante), salvo peleando el descenso
      const baseOperativo =
        club.categoria === 'PRIMERA'
          ? 16_000
          : club.categoria === 'B_NACIONAL'
            ? 5_500
            : 2_500;
      const varOperativo = club.categoria === 'PRIMERA' ? 0.55 : 0.32;
      operativoPolicial =
        Math.round((baseOperativo + espectadoresEstimados * varOperativo) / 100) * 100;

      // Balance equilibrado: 1 fecha de local compensa sueldos + operativo + 1 viaje de visitante.
      // Así, sin comprar ni vender, el club termina la temporada con un presupuesto similar al inicial
      // (leve superávit si pelea arriba, leve déficit si pelea descenso).
      const costoViajeRef = COSTO_VIAJE_POR_CATEGORIA[club.categoria];
      const baseEquilibrio = masaSalarial * 2 + operativoPolicial + costoViajeRef;
      const factorCampana = peleandoDescenso
        ? 0.93
        : Math.max(0.97, 1.05 - relPos * 0.08);
      const factorTribuna = 0.98 + ocupacion * 0.05;

      recaudacionEntradas =
        Math.round((baseEquilibrio * factorCampana * factorTribuna) / 100) * 100;
    }
  } else {
    costoViaje = COSTO_VIAJE_POR_CATEGORIA[club.categoria];
  }

  const saldoNeto = recaudacionEntradas - operativoPolicial - costoViaje - masaSalarial;
  const presupuestoNuevo = presupuestoAnterior + saldoNeto;
  club.presupuestoFichajes = presupuestoNuevo;

  return {
    esLocal,
    recaudacionEntradas,
    espectadoresEstimados,
    operativoPolicial,
    costoViaje,
    masaSalarial,
    saldoNeto,
    presupuestoAnterior,
    presupuestoNuevo,
  };
}

export interface ResultadoSimulacionFecha {
  clubesActualizados: Club[];
  partidosActualizados: Partido[];
  resumenUsuario: ResumenFechaUsuario | null;
}

export function simularFechaCompleta(params: {
  fecha: number;
  clubes: Club[];
  partidos: Partido[];
  clubUsuarioId: string;
  tacticaUsuario: ConfigTactica;
  modificadoresEventoUsuario?: ModificadoresFechaEvento;
}): ResultadoSimulacionFecha {
  const clubesClon = params.clubes.map((c) => c.clonar());
  const mapaClubes = new Map<string, Club>();
  clubesClon.forEach((c) => mapaClubes.set(c.id, c));

  // Posición previa a la fecha en la zona del club del usuario
  const clubUsuarioRef = mapaClubes.get(params.clubUsuarioId);
  const categoriaUsuario = clubUsuarioRef?.categoria ?? 'B_NACIONAL';
  const zonaUsuario = clubUsuarioRef?.zona;
  const tablaCategoriaPre = calcularTabla(
    clubesClon,
    params.partidos,
    categoriaUsuario,
    zonaUsuario
  );
  const posicionUsuarioPre = obtenerPosicionClub(tablaCategoriaPre, params.clubUsuarioId);

  let resumenUsuario: ResumenFechaUsuario | null = null;

  const partidosActualizados = params.partidos.map((p) => {
    if (p.fecha !== params.fecha || p.jugado) return p;

    const local = mapaClubes.get(p.localId)!;
    const visitante = mapaClubes.get(p.visitanteId)!;

    const localEsUsuario = local.id === params.clubUsuarioId;
    const visitanteEsUsuario = visitante.id === params.clubUsuarioId;

    const formacionLocal: Formacion = localEsUsuario ? params.tacticaUsuario.formacion : '4-4-2';
    const formacionVisitante: Formacion = visitanteEsUsuario ? params.tacticaUsuario.formacion : '4-4-2';

    const elegirPosturaIA = (c: Club): PosturaTactica => {
      const r = Math.random();
      if (c.categoria === 'PRIMERA') {
        return r < 0.25 ? 'DEFENSIVO_RUSTICO' : r < 0.72 ? 'EQUILIBRADO' : 'OFENSIVO';
      }
      return r < 0.38 ? 'DEFENSIVO_RUSTICO' : r < 0.82 ? 'EQUILIBRADO' : 'OFENSIVO';
    };

    const posturaLocal: PosturaTactica = localEsUsuario
      ? params.tacticaUsuario.postura
      : elegirPosturaIA(local);

    const posturaVisitante: PosturaTactica = visitanteEsUsuario
      ? params.tacticaUsuario.postura
      : elegirPosturaIA(visitante);

    const titularesLocalIds = localEsUsuario
      ? params.tacticaUsuario.titularesIds
      : seleccionarMejorOnce(local, formacionLocal);

    const titularesVisitanteIds = visitanteEsUsuario
      ? params.tacticaUsuario.titularesIds
      : seleccionarMejorOnce(visitante, formacionVisitante);

    const modUser = params.modificadoresEventoUsuario;
    const fuerzaLocal = calcularFuerzaEquipo(
      local,
      titularesLocalIds,
      formacionLocal,
      posturaLocal,
      localEsUsuario ? params.tacticaUsuario.entrenamiento : null,
      true,
      localEsUsuario ? modUser?.bonusGeneral ?? 0 : 0
    );

    const fuerzaVisitante = calcularFuerzaEquipo(
      visitante,
      titularesVisitanteIds,
      formacionVisitante,
      posturaVisitante,
      visitanteEsUsuario ? params.tacticaUsuario.entrenamiento : null,
      false,
      visitanteEsUsuario ? modUser?.bonusGeneral ?? 0 : 0
    );

    const factorGolesPartido =
      localEsUsuario || visitanteEsUsuario ? modUser?.factorGoles ?? 1 : 1;

    const golesLocal = simularGoles(
      fuerzaLocal.ataque,
      fuerzaLocal.medio,
      fuerzaVisitante.defensa,
      fuerzaVisitante.medio,
      posturaLocal,
      posturaVisitante,
      factorGolesPartido
    );
    const golesVisitante = simularGoles(
      fuerzaVisitante.ataque,
      fuerzaVisitante.medio,
      fuerzaLocal.defensa,
      fuerzaLocal.medio,
      posturaVisitante,
      posturaLocal,
      factorGolesPartido
    );

    const goleadores: GolEvento[] = [];
    for (let i = 0; i < golesLocal; i++) {
      const autor = elegirGoleador(fuerzaLocal.titulares);
      goleadores.push({
        minuto: 3 + Math.floor(Math.random() * 88),
        jugadorId: autor.id,
        jugadorNombre: autor.nombre,
        clubId: local.id,
      });
    }
    for (let i = 0; i < golesVisitante; i++) {
      const autor = elegirGoleador(fuerzaVisitante.titulares);
      goleadores.push({
        minuto: 3 + Math.floor(Math.random() * 88),
        jugadorId: autor.id,
        jugadorNombre: autor.nombre,
        clubId: visitante.id,
      });
    }
    goleadores.sort((a, b) => a.minuto - b.minuto);

    const figura = elegirFigura(
      fuerzaLocal.titulares,
      fuerzaVisitante.titulares,
      golesLocal,
      golesVisitante,
      goleadores
    );

    const resultadoLocal =
      golesLocal > golesVisitante ? 'VICTORIA' : golesLocal < golesVisitante ? 'DERROTA' : 'EMPATE';
    const resultadoVisitante =
      golesVisitante > golesLocal ? 'VICTORIA' : golesVisitante < golesLocal ? 'DERROTA' : 'EMPATE';

    const postLocal = procesarPostPartidoPlantel(
      local,
      new Set(titularesLocalIds),
      localEsUsuario ? params.tacticaUsuario.entrenamiento : null,
      resultadoLocal,
      localEsUsuario,
      localEsUsuario ? modUser?.desgasteExtra ?? 0 : 0
    );
    const postVisitante = procesarPostPartidoPlantel(
      visitante,
      new Set(titularesVisitanteIds),
      visitanteEsUsuario ? params.tacticaUsuario.entrenamiento : null,
      resultadoVisitante,
      visitanteEsUsuario,
      visitanteEsUsuario ? modUser?.desgasteExtra ?? 0 : 0
    );

    const partidoFinal: Partido = {
      ...p,
      jugado: true,
      golesLocal,
      golesVisitante,
      goleadores,
      figura,
    };

    if (localEsUsuario || visitanteEsUsuario) {
      const clubUsuario = localEsUsuario ? local : visitante;
      const rival = localEsUsuario ? visitante : local;
      const postUsuario = localEsUsuario ? postLocal : postVisitante;
      const balance = calcularBalanceEconomico(
        clubUsuario,
        localEsUsuario,
        posicionUsuarioPre,
        tablaCategoriaPre.length,
        modUser
      );

      resumenUsuario = {
        fecha: params.fecha,
        partido: partidoFinal,
        esLocal: localEsUsuario,
        rivalId: rival.id,
        rivalNombre: rival.nombre,
        eventosMedicos: postUsuario.eventosMedicos,
        balance,
        progresiones: postUsuario.progresiones,
      };
    }

    return partidoFinal;
  });

  // Si el club del usuario tuvo Fecha Libre (zona impar), igual descansa el plantel y avanza la semana
  if (!resumenUsuario) {
    const clubLibre = mapaClubes.get(params.clubUsuarioId);
    if (clubLibre) {
      for (const j of clubLibre.plantel) {
        if (j.estaSancionado) {
          j.semanasSancionado = Math.max(0, j.semanasSancionado - 1);
        }
        if (j.estaLesionado) {
          j.semanasLesionado = Math.max(0, j.semanasLesionado - 1);
        }
        j.ajustarEnergia(15);
      }
      clubLibre.presupuestoFichajes -= clubLibre.masaSalarialSemanal;
    }
  }

  return {
    clubesActualizados: clubesClon,
    partidosActualizados,
    resumenUsuario,
  };
}
