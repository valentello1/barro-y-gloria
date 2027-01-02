import {
  Club,
  type Categoria,
  type ConfigTactica,
  type CruceEliminatorio,
  type EstadoCopaArgentina,
  type Partido,
  type ResultadoCruceEliminatorio,
  type ResumenFechaUsuario,
  type RondaCopaArgentina,
} from '../models';

export const PREMIOS_COPA_ARGENTINA: Record<Exclude<RondaCopaArgentina, 'TERMINADA'>, number> = {
  '32AVOS': 40_000,
  '16AVOS': 80_000,
  OCTAVOS: 150_000,
  CUARTOS: 300_000,
  SEMIS: 600_000,
  FINAL: 1_200_000,
};

const ORDEN_RONDAS: RondaCopaArgentina[] = [
  '32AVOS',
  '16AVOS',
  'OCTAVOS',
  'CUARTOS',
  'SEMIS',
  'FINAL',
  'TERMINADA',
];

export function etiquetaRondaCopa(ronda: RondaCopaArgentina): string {
  switch (ronda) {
    case '32AVOS':
      return '32avos de Final';
    case '16AVOS':
      return '16avos de Final';
    case 'OCTAVOS':
      return 'Octavos de Final';
    case 'CUARTOS':
      return 'Cuartos de Final';
    case 'SEMIS':
      return 'Semifinales';
    case 'FINAL':
      return 'Gran Final';
    case 'TERMINADA':
      return 'Finalizada';
  }
}

/**
 * Fechas del torneo en las que se intercala cada una de las 6 rondas de Copa Argentina
 * según la categoría del usuario (sin alterar ni estirar el fixture de liga).
 */
export function fechasDisparoCopaArgentina(categoria: Categoria): number[] {
  switch (categoria) {
    case 'PRIMERA':
      return [4, 9, 14, 19, 24, 29]; // 3 rondas en Apertura + 3 en Clausura
    case 'B_NACIONAL':
      return [5, 10, 15, 20, 26, 31];
    case 'B_METRO':
      return [6, 12, 18, 24, 30, 36];
    case 'FEDERAL_A':
      return [3, 6, 9, 12, 15, 17];
  }
}

export function tocaRondaCopaEnFecha(
  copa: EstadoCopaArgentina | null,
  categoriaUsuario: Categoria,
  fechaTorneo: number
): boolean {
  if (!copa || copa.rondaActual === 'TERMINADA') return false;
  const fechas = fechasDisparoCopaArgentina(categoriaUsuario);
  const fechaObjetivo = fechas[copa.rondasJugadas];
  if (fechaObjetivo === undefined) return false;
  return fechaTorneo >= fechaObjetivo;
}

function mezclar<T>(arr: T[]): T[] {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function poisson(lambda: number): number {
  const l = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > l);
  return k - 1;
}

function definirPenales(): { pl: number; pv: number } {
  let pl = 0;
  let pv = 0;
  for (let i = 0; i < 5; i++) {
    if (Math.random() < 0.76) pl++;
    if (Math.random() < 0.76) pv++;
  }
  while (pl === pv) {
    const a = Math.random() < 0.75;
    const b = Math.random() < 0.75;
    if (a) pl++;
    if (b) pv++;
  }
  return { pl, pv };
}

/**
 * Arma el cuadro oficial de 64 equipos de la Copa Argentina:
 * 30 de Primera + 16 de B Nacional + 8 de B Metro + 10 de Federal A (siempre incluyendo al club del usuario).
 * En 32avos cruza a los 30 de Primera contra clubes del Ascenso en cancha neutral.
 */
export function iniciarCopaArgentina(
  clubes: Club[],
  clubUsuarioId: string,
  temporada: number
): EstadoCopaArgentina {
  const primera = mezclar(clubes.filter((c) => c.categoria === 'PRIMERA'));
  const bn = mezclar(clubes.filter((c) => c.categoria === 'B_NACIONAL'));
  const bm = mezclar(clubes.filter((c) => c.categoria === 'B_METRO'));
  const fed = mezclar(clubes.filter((c) => c.categoria === 'FEDERAL_A'));

  const asegurarUsuario = (lista: Club[], cupo: number): Club[] => {
    const elegidos = lista.slice(0, cupo);
    const userEnLista = lista.find((c) => c.id === clubUsuarioId);
    if (userEnLista && !elegidos.some((c) => c.id === clubUsuarioId)) {
      if (elegidos.length > 0) elegidos[elegidos.length - 1] = userEnLista;
      else elegidos.push(userEnLista);
    }
    return elegidos;
  };

  const eqPrimera = asegurarUsuario(primera, 30);
  const eqAscenso = mezclar([
    ...asegurarUsuario(bn, 16),
    ...asegurarUsuario(bm, 8),
    ...asegurarUsuario(fed, 10),
  ]);

  // Completar hasta 64 si por algún motivo faltara alguno
  const idsUsados = new Set([...eqPrimera, ...eqAscenso].map((c) => c.id));
  const extras = mezclar(clubes.filter((c) => !idsUsados.has(c.id)));
  while (eqPrimera.length + eqAscenso.length < 64 && extras.length > 0) {
    eqAscenso.push(extras.pop()!);
  }

  // Cruces de 32avos: Primera vs Ascenso (30 cruces) + Ascenso vs Ascenso (2 cruces)
  const cruces: CruceEliminatorio[] = [];
  const paresMix = Math.min(eqPrimera.length, eqAscenso.length);
  for (let i = 0; i < paresMix; i++) {
    cruces.push({
      localId: eqPrimera[i].id,
      visitanteId: eqAscenso[i].id,
      etiqueta: '32avos de Final',
    });
  }
  const sobrantes = [
    ...eqPrimera.slice(paresMix),
    ...eqAscenso.slice(paresMix),
  ];
  for (let i = 0; i + 1 < sobrantes.length; i += 2) {
    cruces.push({
      localId: sobrantes[i].id,
      visitanteId: sobrantes[i + 1].id,
      etiqueta: '32avos de Final',
    });
  }

  const crucesMezclados = mezclar(cruces);
  const cruceUsuario =
    crucesMezclados.find(
      (c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId
    ) ?? null;

  return {
    temporada,
    rondaActual: '32AVOS',
    etiquetaRonda: etiquetaRondaCopa('32AVOS'),
    crucesActuales: crucesMezclados,
    cruceUsuario,
    usuarioEliminado: cruceUsuario === null,
    historial: [],
    rondasJugadas: 0,
  };
}

function simularPartidoCopa(
  local: Club,
  visitante: Club,
  etiquetaRonda: string,
  tacticaUsuario?: ConfigTactica,
  clubUsuarioId?: string,
  bonusFinalUsuario = 0
): { resultado: ResultadoCruceEliminatorio; partido: Partido } {
  const localEsUser = local.id === clubUsuarioId;
  const visEsUser = visitante.id === clubUsuarioId;
  const juegaUsuario = localEsUser || visEsUser;

  const pesoCat: Record<Categoria, number> = {
    PRIMERA: 0.45,
    B_NACIONAL: 0.1,
    B_METRO: -0.1,
    FEDERAL_A: -0.15,
  };

  // Jerarquía real por valoración + peso de categoría (los grandes de Primera pesan en instancias decisivas)
  let fLocal = local.valoracionGeneral + pesoCat[local.categoria];
  let fVis = visitante.valoracionGeneral + pesoCat[visitante.categoria];

  // Si juega el usuario con un equipo del ascenso contra Primera, dejamos un leve margen copero para que pueda dar pelea
  if (juegaUsuario) {
    const brecha = fLocal - fVis;
    if (Math.abs(brecha) > 1.4) {
      fLocal -= brecha * 0.1;
      fVis += brecha * 0.1;
    }
  }

  if (localEsUser && tacticaUsuario) {
    if (tacticaUsuario.entrenamiento === 'INTENSIDAD_FISICA') fLocal += 0.25;
    if (
      tacticaUsuario.entrenamiento === 'TACTICA_OFENSIVA' ||
      tacticaUsuario.entrenamiento === 'TACTICA_DEFENSIVA'
    ) {
      fLocal += 0.2;
    }
    if (tacticaUsuario.postura === 'DEFENSIVO_RUSTICO' && local.categoria !== 'PRIMERA') {
      fLocal += 0.2;
    }
    if (bonusFinalUsuario > 0) fLocal += bonusFinalUsuario;
  }
  if (visEsUser && tacticaUsuario) {
    if (tacticaUsuario.entrenamiento === 'INTENSIDAD_FISICA') fVis += 0.25;
    if (
      tacticaUsuario.entrenamiento === 'TACTICA_OFENSIVA' ||
      tacticaUsuario.entrenamiento === 'TACTICA_DEFENSIVA'
    ) {
      fVis += 0.2;
    }
    if (tacticaUsuario.postura === 'DEFENSIVO_RUSTICO' && visitante.categoria !== 'PRIMERA') {
      fVis += 0.2;
    }
    if (bonusFinalUsuario > 0) fVis += bonusFinalUsuario;
  }

  const diff = fLocal - fVis;
  // Factor fuerte de jerarquía en IA vs IA para que casi siempre definan clubes fuertes de Primera
  const factorDiff = juegaUsuario ? 0.5 : 0.72;
  const espLocal = Math.max(0.25, Math.min(3.4, 1.15 + diff * factorDiff));
  const espVis = Math.max(0.25, Math.min(3.4, 1.15 - diff * factorDiff));

  const gl = poisson(espLocal);
  const gv = poisson(espVis);

  let penalesLocal: number | undefined;
  let penalesVisitante: number | undefined;
  let ganadorId = gl > gv ? local.id : visitante.id;

  if (gl === gv) {
    const pen = definirPenales();
    // Si empatan IA vs IA con gran diferencia de jerarquía, leve temple extra para el equipo más grande
    if (!juegaUsuario && Math.abs(diff) >= 0.7 && Math.random() < 0.35) {
      if (diff > 0 && pen.pl < pen.pv) {
        penalesLocal = pen.pv;
        penalesVisitante = pen.pl;
      } else if (diff < 0 && pen.pv < pen.pl) {
        penalesLocal = pen.pv;
        penalesVisitante = pen.pl;
      } else {
        penalesLocal = pen.pl;
        penalesVisitante = pen.pv;
      }
    } else {
      penalesLocal = pen.pl;
      penalesVisitante = pen.pv;
    }
    ganadorId = penalesLocal > penalesVisitante ? local.id : visitante.id;
  }

  const resultado: ResultadoCruceEliminatorio = {
    ronda: etiquetaRonda,
    localId: local.id,
    localNombre: local.nombre,
    visitanteId: visitante.id,
    visitanteNombre: visitante.nombre,
    golesLocal: gl,
    golesVisitante: gv,
    penalesLocal,
    penalesVisitante,
    ganadorId,
  };

  // Goleadores ponderados (favorece DEL y mayor valoración; usa los titulares del usuario si está jugando)
  const goleadores: NonNullable<Partido['goleadores']> = [];
  const elegirAutor = (club: Club, esUser: boolean) => {
    let lista =
      esUser && tacticaUsuario
        ? club.plantel.filter((j) => tacticaUsuario.titularesIds.includes(j.id))
        : club.plantel.filter((j) => !j.noDisponible);
    if (lista.length === 0) lista = club.plantel;
    const pesos = lista.map((j) => {
      const base =
        j.posicion === 'DEL'
          ? 11.5
          : j.posicion === 'MED'
            ? 2.3
            : j.posicion === 'DEF'
              ? 0.55
              : 0.01;
      return base * Math.pow(Math.max(1, j.valoracion) / 5.0, 3.2);
    });
    const tot = pesos.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (let i = 0; i < lista.length; i++) {
      r -= pesos[i];
      if (r <= 0) return lista[i];
    }
    return lista[0];
  };

  for (let i = 0; i < gl; i++) {
    const j = elegirAutor(local, localEsUser);
    goleadores.push({
      minuto: 4 + Math.floor(Math.random() * 86),
      jugadorId: j.id,
      jugadorNombre: j.nombre,
      clubId: local.id,
    });
  }
  for (let i = 0; i < gv; i++) {
    const j = elegirAutor(visitante, visEsUser);
    goleadores.push({
      minuto: 4 + Math.floor(Math.random() * 86),
      jugadorId: j.id,
      jugadorNombre: j.nombre,
      clubId: visitante.id,
    });
  }
  goleadores.sort((a, b) => a.minuto - b.minuto);

  // Figura del partido: prioriza a un goleador del equipo ganador o al mejor titular ganador
  const ganadorClub = ganadorId === local.id ? local : visitante;
  const golGanador = goleadores.find((g) => g.clubId === ganadorClub.id);
  const figuraJugador =
    (golGanador ? ganadorClub.plantel.find((j) => j.id === golGanador.jugadorId) : undefined) ??
    [...ganadorClub.plantel].sort((a, b) => b.valoracion - a.valoracion)[0];

  const partido: Partido = {
    id: `COPA_${etiquetaRonda.replace(/\s+/g, '_')}_${local.id}_${visitante.id}`,
    fecha: 98,
    categoria: local.categoria,
    torneo: 'REGULAR',
    localId: local.id,
    visitanteId: visitante.id,
    golesLocal: gl,
    golesVisitante: gv,
    penalesLocal,
    penalesVisitante,
    etiquetaInstancia: `Copa Argentina • ${etiquetaRonda}`,
    goleadores,
    figura: figuraJugador
      ? {
          jugadorId: figuraJugador.id,
          jugadorNombre: figuraJugador.nombre,
          clubId: ganadorClub.id,
          puntaje: golGanador ? 8.8 : 8.2,
        }
      : undefined,
    jugado: true,
  };

  return { resultado, partido };
}

/**
 * Simula la ronda actual de Copa Argentina (todos los cruces de esa instancia).
 * Si el usuario jugó y ganó, acredita automáticamente el premio en dólares a su presupuesto de Fichajes.
 */
export function avanzarRondaCopaArgentina(params: {
  copa: EstadoCopaArgentina;
  clubes: Club[];
  clubUsuarioId: string;
  tacticaUsuario?: ConfigTactica;
  bonusFinalUsuario?: number;
}): {
  nuevaCopa: EstadoCopaArgentina;
  clubesActualizados: Club[];
  resumenUsuario: ResumenFechaUsuario | null;
  usuarioGanoRonda: boolean;
  premioGanado: number;
  usuarioSalioCampeonCopa: boolean;
} {
  const { copa, clubes, clubUsuarioId, tacticaUsuario, bonusFinalUsuario = 0 } = params;
  if (copa.rondaActual === 'TERMINADA') {
    return {
      nuevaCopa: copa,
      clubesActualizados: clubes,
      resumenUsuario: null,
      usuarioGanoRonda: false,
      premioGanado: 0,
      usuarioSalioCampeonCopa: false,
    };
  }

  const clubesClon = clubes.map((c) => c.clonar());
  const mapa = new Map(clubesClon.map((c) => [c.id, c]));

  const rondaActual = copa.rondaActual;
  const etiqueta = etiquetaRondaCopa(rondaActual);
  const premioRonda = PREMIOS_COPA_ARGENTINA[rondaActual];

  const ganadores: string[] = [];
  const resultadosRonda: ResultadoCruceEliminatorio[] = [];
  let resumenUsuario: ResumenFechaUsuario | null = null;
  let usuarioGanoRonda = false;
  let premioGanado = 0;

  for (const cruce of copa.crucesActuales) {
    const loc = mapa.get(cruce.localId);
    const vis = mapa.get(cruce.visitanteId);
    if (!loc || !vis) continue;

    const { resultado, partido } = simularPartidoCopa(
      loc,
      vis,
      etiqueta,
      tacticaUsuario,
      clubUsuarioId,
      rondaActual === 'FINAL' ? bonusFinalUsuario : 0
    );
    resultadosRonda.push(resultado);
    ganadores.push(resultado.ganadorId);

    if (loc.id === clubUsuarioId || vis.id === clubUsuarioId) {
      const esLocal = loc.id === clubUsuarioId;
      const clubUser = esLocal ? loc : vis;
      const rival = esLocal ? vis : loc;
      const gano = resultado.ganadorId === clubUsuarioId;
      usuarioGanoRonda = gano;

      // Desgaste moderado por partido copero (titulares -7%, suplentes +10%)
      if (tacticaUsuario) {
        const setTit = new Set(tacticaUsuario.titularesIds);
        clubUser.plantel.forEach((j) => {
          if (j.noDisponible) return;
          if (setTit.has(j.id)) j.ajustarEnergia(-7);
          else j.ajustarEnergia(10);
        });
      }

      const presupuestoAnterior = clubUser.presupuestoFichajes;
      const premio = gano ? premioRonda : 0;
      premioGanado = premio;
      clubUser.presupuestoFichajes += premio;

      resumenUsuario = {
        fecha: 98,
        partido,
        esLocal,
        rivalId: rival.id,
        rivalNombre: rival.nombre,
        eventosMedicos: [],
        balance: {
          esLocal: true,
          recaudacionEntradas: premio,
          espectadoresEstimados: 18_500,
          operativoPolicial: 0,
          costoViaje: 0,
          masaSalarial: 0,
          saldoNeto: premio,
          presupuestoAnterior,
          presupuestoNuevo: clubUser.presupuestoFichajes,
        },
        progresiones: [],
      };
    }
  }

  const historialNuevo = [...copa.historial, ...resultadosRonda];
  const idxActual = ORDEN_RONDAS.indexOf(rondaActual);
  const siguienteRonda = ORDEN_RONDAS[Math.min(ORDEN_RONDAS.length - 1, idxActual + 1)];

  if (siguienteRonda === 'TERMINADA' || ganadores.length <= 1) {
    const campeonId = ganadores[0];
    const campeonNombre = campeonId ? mapa.get(campeonId)?.nombre : undefined;
    return {
      nuevaCopa: {
        ...copa,
        rondaActual: 'TERMINADA',
        etiquetaRonda: etiquetaRondaCopa('TERMINADA'),
        crucesActuales: [],
        cruceUsuario: null,
        usuarioEliminado: campeonId !== clubUsuarioId,
        campeonId,
        campeonNombre,
        historial: historialNuevo,
        rondasJugadas: copa.rondasJugadas + 1,
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
      usuarioGanoRonda,
      premioGanado,
      usuarioSalioCampeonCopa: campeonId === clubUsuarioId,
    };
  }

  const etiquetaSig = etiquetaRondaCopa(siguienteRonda);
  const nuevosCruces: CruceEliminatorio[] = [];
  for (let i = 0; i + 1 < ganadores.length; i += 2) {
    nuevosCruces.push({
      localId: ganadores[i],
      visitanteId: ganadores[i + 1],
      etiqueta: etiquetaSig,
    });
  }

  const nuevoCruceUsuario =
    nuevosCruces.find(
      (c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId
    ) ?? null;

  return {
    nuevaCopa: {
      ...copa,
      rondaActual: siguienteRonda,
      etiquetaRonda: etiquetaSig,
      crucesActuales: nuevosCruces,
      cruceUsuario: nuevoCruceUsuario,
      usuarioEliminado: nuevoCruceUsuario === null,
      historial: historialNuevo,
      rondasJugadas: copa.rondasJugadas + 1,
    },
    clubesActualizados: clubesClon,
    resumenUsuario,
    usuarioGanoRonda,
    premioGanado,
    usuarioSalioCampeonCopa: false,
  };
}

/**
 * Resuelve automáticamente cualquier ronda pendiente de Copa Argentina al cierre del año
 * para garantizar que siempre exista un Campeón de Copa Argentina en el resumen anual.
 */
export function completarCopaArgentinaSiPendiente(
  copa: EstadoCopaArgentina | null,
  clubes: Club[],
  clubUsuarioId: string
): EstadoCopaArgentina | null {
  if (!copa) return null;
  let actual = copa;
  let guard = 0;
  while (actual.rondaActual !== 'TERMINADA' && guard < 8) {
    const res = avanzarRondaCopaArgentina({
      copa: actual,
      clubes,
      clubUsuarioId,
    });
    actual = res.nuevaCopa;
    guard++;
  }
  return actual;
}
