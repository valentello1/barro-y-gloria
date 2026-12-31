import {
  Club,
  type Categoria,
  type ConfigTactica,
  type CruceEliminatorio,
  type EstadoPostTemporada,
  type Partido,
  type ResultadoCruceEliminatorio,
  type ResumenFechaUsuario,
  type ResumenFinTemporada,
  type ZonaLiga,
} from '../models';
import { generarFixtureCompleto } from './fixture';
import { seleccionarMejorOnce } from './formations';
import { calcularTabla, obtenerPosicionClub } from './standings';

function simularTandaPenales(): { pl: number; pv: number } {
  let pl = 0;
  let pv = 0;
  for (let i = 0; i < 5; i++) {
    if (Math.random() < 0.76) pl++;
    if (Math.random() < 0.76) pv++;
  }
  while (pl === pv) {
    const a = Math.random() < 0.74;
    const b = Math.random() < 0.74;
    if (a) pl++;
    if (b) pv++;
  }
  return { pl, pv };
}

function simularPartidoEliminatorioRapido(
  local: Club,
  visitante: Club,
  ronda: string,
  tacticaUsuario?: ConfigTactica,
  clubUsuarioId?: string
): {
  resultado: ResultadoCruceEliminatorio;
  partido: Partido;
} {
  const localEsUser = local.id === clubUsuarioId;
  const visEsUser = visitante.id === clubUsuarioId;

  // Fuerza simple pero fiel a valoraciones + localía + postura/entrenamiento del usuario
  let fLocal = local.valoracionGeneral + 0.25;
  let fVis = visitante.valoracionGeneral;

  if (localEsUser && tacticaUsuario) {
    if (tacticaUsuario.entrenamiento === 'INTENSIDAD_FISICA') fLocal += 0.25;
    if (tacticaUsuario.entrenamiento === 'TACTICA_OFENSIVA' || tacticaUsuario.entrenamiento === 'TACTICA_DEFENSIVA') fLocal += 0.2;
    if (tacticaUsuario.postura === 'DEFENSIVO_RUSTICO' && local.categoria !== 'PRIMERA') fLocal += 0.2;
  }
  if (visEsUser && tacticaUsuario) {
    if (tacticaUsuario.entrenamiento === 'INTENSIDAD_FISICA') fVis += 0.25;
    if (tacticaUsuario.entrenamiento === 'TACTICA_OFENSIVA' || tacticaUsuario.entrenamiento === 'TACTICA_DEFENSIVA') fVis += 0.2;
    if (tacticaUsuario.postura === 'DEFENSIVO_RUSTICO' && visitante.categoria !== 'PRIMERA') fVis += 0.2;
  }

  const diff = fLocal - fVis;
  const espLocal = Math.max(0.35, Math.min(3.2, 1.2 + diff * 0.45));
  const espVis = Math.max(0.35, Math.min(3.2, 1.05 - diff * 0.45));

  let gl = 0;
  let gv = 0;
  for (let i = 0; i < 6; i++) {
    if (Math.random() < Math.min(0.45, espLocal / 6)) gl++;
    if (Math.random() < Math.min(0.45, espVis / 6)) gv++;
  }

  let pl: number | undefined;
  let pv: number | undefined;
  let ganadorId = gl > gv ? local.id : visitante.id;

  if (gl === gv) {
    const pen = simularTandaPenales();
    pl = pen.pl;
    pv = pen.pv;
    ganadorId = pl > pv ? local.id : visitante.id;
  }

  const resultado: ResultadoCruceEliminatorio = {
    ronda,
    localId: local.id,
    localNombre: local.nombre,
    visitanteId: visitante.id,
    visitanteNombre: visitante.nombre,
    golesLocal: gl,
    golesVisitante: gv,
    penalesLocal: pl,
    penalesVisitante: pv,
    ganadorId,
  };

  // Goleadores y figura para el diario post-partido
  const goleadores: Partido['goleadores'] = [];
  const elegirAutor = (club: Club) => {
    const delMed = club.plantel.filter((j) => j.posicion === 'DEL' || j.posicion === 'MED');
    const pool = delMed.length > 0 ? delMed : club.plantel;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  for (let i = 0; i < gl; i++) {
    const j = elegirAutor(local);
    goleadores.push({ minuto: 5 + Math.floor(Math.random() * 85), jugadorId: j.id, jugadorNombre: j.nombre, clubId: local.id });
  }
  for (let i = 0; i < gv; i++) {
    const j = elegirAutor(visitante);
    goleadores.push({ minuto: 5 + Math.floor(Math.random() * 85), jugadorId: j.id, jugadorNombre: j.nombre, clubId: visitante.id });
  }
  goleadores.sort((a, b) => a.minuto - b.minuto);

  const ganadorClub = ganadorId === local.id ? local : visitante;
  const figuraJugador = [...ganadorClub.plantel].sort((a, b) => b.valoracion - a.valoracion)[0];

  const partido: Partido = {
    id: `post_${ronda}_${local.id}_${visitante.id}`,
    fecha: 99,
    categoria: local.categoria,
    localId: local.id,
    visitanteId: visitante.id,
    jugado: true,
    golesLocal: gl,
    golesVisitante: gv,
    penalesLocal: pl,
    penalesVisitante: pv,
    etiquetaInstancia: ronda,
    goleadores,
    figura: {
      jugadorId: figuraJugador.id,
      jugadorNombre: figuraJugador.nombre,
      clubId: ganadorClub.id,
      puntaje: 8.5,
    },
  };

  return { resultado, partido };
}

/**
 * Arma el inicio de las instancias finales (solo ida) para la categoría del usuario
 * al completarse todas las fechas de la fase regular.
 */
export function iniciarPostTemporada(params: {
  clubes: Club[];
  partidos: Partido[];
  clubUsuarioId: string;
}): EstadoPostTemporada {
  const { clubes, partidos, clubUsuarioId } = params;
  const clubUsuario = clubes.find((c) => c.id === clubUsuarioId)!;
  const cat = clubUsuario.categoria;

  if (cat === 'B_NACIONAL') {
    const tA = calcularTabla(clubes, partidos, 'B_NACIONAL', 'A');
    const tB = calcularTabla(clubes, partidos, 'B_NACIONAL', 'B');

    const cruces: CruceEliminatorio[] = [];
    // Final por el 1° Ascenso: 1°A vs 1°B
    if (tA[0] && tB[0]) {
      cruces.push({
        localId: tA[0].clubId,
        visitanteId: tB[0].clubId,
        etiqueta: 'FINAL POR EL 1° ASCENSO',
      });
    }
    // 7 cruces de Octavos del Reducido (solo ida): 2°A vs 8°B, 3°A vs 7°B ... 8°A vs 2°B
    const pares = Math.min(7, tA.length - 1, tB.length - 1);
    for (let i = 0; i < pares; i++) {
      const idxA = 1 + i;
      const idxB = pares - i;
      if (tA[idxA] && tB[idxB]) {
        cruces.push({
          localId: tA[idxA].clubId,
          visitanteId: tB[idxB].clubId,
          etiqueta: 'REDUCIDO — OCTAVOS (PARTIDO ÚNICO)',
        });
      }
    }

    const cruceUser =
      cruces.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ?? null;
    const otros = cruces.filter((c) => c !== cruceUser);

    return {
      categoria: cat,
      fase: cruceUser ? 'INICIO_FINAL_Y_OCTAVOS' : 'TERMINADO',
      etiquetaFase: cruceUser?.etiqueta ?? 'Temporada regular finalizada',
      cruceUsuario: cruceUser,
      otrosCruces: otros,
      usuarioEliminado: !cruceUser,
      usuarioAscendio: false,
      usuarioSalioCampeon: false,
      historial: [],
    };
  }

  if (cat === 'PRIMERA') {
    const tA = calcularTabla(clubes, partidos, 'PRIMERA', 'A');
    const tB = calcularTabla(clubes, partidos, 'PRIMERA', 'B');
    const cruces: CruceEliminatorio[] = [];
    const pares = Math.min(8, tA.length, tB.length);
    for (let i = 0; i < pares; i++) {
      cruces.push({
        localId: tA[i].clubId,
        visitanteId: tB[pares - 1 - i].clubId,
        etiqueta: 'PLAYOFFS — OCTAVOS (PARTIDO ÚNICO)',
      });
    }
    const cruceUser =
      cruces.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ?? null;
    const otros = cruces.filter((c) => c !== cruceUser);

    return {
      categoria: cat,
      fase: cruceUser ? 'INICIO_FINAL_Y_OCTAVOS' : 'TERMINADO',
      etiquetaFase: cruceUser?.etiqueta ?? 'Temporada regular finalizada',
      cruceUsuario: cruceUser,
      otrosCruces: otros,
      usuarioEliminado: !cruceUser,
      usuarioAscendio: false,
      usuarioSalioCampeon: false,
      historial: [],
    };
  }

  if (cat === 'B_METRO') {
    const t = calcularTabla(clubes, partidos, 'B_METRO', 'UNICA');
    const campeon1Id = t[0]?.clubId;
    if (campeon1Id === clubUsuarioId) {
      return {
        categoria: cat,
        fase: 'TERMINADO',
        etiquetaFase: '¡CAMPEÓN Y ASCENSO DIRECTO A B NACIONAL!',
        cruceUsuario: null,
        otrosCruces: [],
        campeon1Id,
        usuarioEliminado: false,
        usuarioAscendio: true,
        usuarioSalioCampeon: true,
        historial: [],
      };
    }

    // Reducido Cuartos (2° a 9° a partido único)
    const cruces: CruceEliminatorio[] = [];
    const pares = Math.min(4, Math.floor((t.length - 1) / 2));
    for (let i = 0; i < pares; i++) {
      const top = t[1 + i];
      const bot = t[1 + pares * 2 - 1 - i];
      if (top && bot) {
        cruces.push({
          localId: top.clubId,
          visitanteId: bot.clubId,
          etiqueta: 'REDUCIDO B METRO — CUARTOS (PARTIDO ÚNICO)',
        });
      }
    }

    const cruceUser =
      cruces.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ?? null;
    const otros = cruces.filter((c) => c !== cruceUser);

    return {
      categoria: cat,
      fase: cruceUser ? 'CUARTOS' : 'TERMINADO',
      etiquetaFase: cruceUser?.etiqueta ?? 'Temporada regular finalizada',
      cruceUsuario: cruceUser,
      otrosCruces: otros,
      campeon1Id,
      usuarioEliminado: !cruceUser,
      usuarioAscendio: false,
      usuarioSalioCampeon: false,
      historial: [],
    };
  }

  // FEDERAL_A
  return {
    categoria: cat,
    fase: 'TERMINADO',
    etiquetaFase: 'Temporada finalizada',
    cruceUsuario: null,
    otrosCruces: [],
    usuarioEliminado: false,
    usuarioAscendio: false,
    usuarioSalioCampeon: false,
    historial: [],
  };
}

/**
 * Simula la ronda actual de instancias finales (partido único con penales si empatan)
 * y arma automáticamente la siguiente ronda del Reducido / Playoffs.
 */
export function avanzarRondaPostTemporada(params: {
  estado: EstadoPostTemporada;
  clubes: Club[];
  clubUsuarioId: string;
  tacticaUsuario: ConfigTactica;
}): {
  nuevoEstado: EstadoPostTemporada;
  clubesActualizados: Club[];
  resumenUsuario: ResumenFechaUsuario | null;
} {
  const { estado, clubes, clubUsuarioId, tacticaUsuario } = params;
  const clubesClon = clubes.map((c) => c.clonar());
  const mapa = new Map(clubesClon.map((c) => [c.id, c]));

  const todosCruces = [
    ...(estado.cruceUsuario ? [estado.cruceUsuario] : []),
    ...estado.otrosCruces,
  ];

  const resultadosRonda: ResultadoCruceEliminatorio[] = [];
  let resumenUsuario: ResumenFechaUsuario | null = null;
  let campeon1Id = estado.campeon1Id;
  let perdedorFinal1Id = estado.perdedorFinal1Id;
  let campeon2Id = estado.campeon2Id;

  const ganadoresReducido: string[] = [];

  for (const cruce of todosCruces) {
    const local = mapa.get(cruce.localId);
    const vis = mapa.get(cruce.visitanteId);
    if (!local || !vis) continue;

    const esFinal1BNacional =
      estado.categoria === 'B_NACIONAL' &&
      estado.fase === 'INICIO_FINAL_Y_OCTAVOS' &&
      cruce.etiqueta === 'FINAL POR EL 1° ASCENSO';

    const etiqueta = cruce.etiqueta ?? estado.etiquetaFase;
    const { resultado, partido } = simularPartidoEliminatorioRapido(
      local,
      vis,
      etiqueta,
      tacticaUsuario,
      clubUsuarioId
    );
    resultadosRonda.push(resultado);

    if (esFinal1BNacional) {
      campeon1Id = resultado.ganadorId;
      perdedorFinal1Id =
        resultado.ganadorId === local.id ? vis.id : local.id;
    } else {
      ganadoresReducido.push(resultado.ganadorId);
    }

    // Si jugó el usuario, generar su diario post-partido + balance
    if (local.id === clubUsuarioId || vis.id === clubUsuarioId) {
      const esLocal = local.id === clubUsuarioId;
      const clubUser = esLocal ? local : vis;
      const rival = esLocal ? vis : local;
      const presupuestoAnt = clubUser.presupuestoFichajes;
      const recaudacion = clubUser.categoria === 'PRIMERA' ? 280_000 : 95_000;
      const operativo = clubUser.categoria === 'PRIMERA' ? 35_000 : 12_000;
      const masa = clubUser.masaSalarialSemanal;
      const saldoNeto = recaudacion - operativo - masa;
      clubUser.presupuestoFichajes += saldoNeto;

      resumenUsuario = {
        fecha: 99,
        partido,
        esLocal,
        rivalId: rival.id,
        rivalNombre: rival.nombre,
        eventosMedicos: [],
        balance: {
          esLocal: true,
          recaudacionEntradas: recaudacion,
          espectadoresEstimados: Math.round(clubUser.capacidadEstadio * 0.92),
          operativoPolicial: operativo,
          costoViaje: 0,
          masaSalarial: masa,
          saldoNeto,
          presupuestoAnterior: presupuestoAnt,
          presupuestoNuevo: clubUser.presupuestoFichajes,
        },
        progresiones: [],
      };
    }
  }

  const historialNuevo = [...estado.historial, ...resultadosRonda];

  // Si el usuario ganó la Final por el 1° Ascenso de B Nacional -> ¡YA ASCENDIÓ Y ES CAMPEÓN!
  if (
    estado.categoria === 'B_NACIONAL' &&
    estado.fase === 'INICIO_FINAL_Y_OCTAVOS' &&
    campeon1Id === clubUsuarioId
  ) {
    return {
      nuevoEstado: {
        ...estado,
        fase: 'TERMINADO',
        etiquetaFase: '¡CAMPEÓN Y ASCENSO DIRECTO A PRIMERA DIVISIÓN!',
        cruceUsuario: null,
        otrosCruces: [],
        campeon1Id,
        perdedorFinal1Id,
        usuarioEliminado: false,
        usuarioAscendio: true,
        usuarioSalioCampeon: true,
        historial: historialNuevo,
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
    };
  }

  // Armar siguiente fase
  let equiposSiguientes = [...ganadoresReducido];
  if (
    estado.categoria === 'B_NACIONAL' &&
    estado.fase === 'INICIO_FINAL_Y_OCTAVOS' &&
    perdedorFinal1Id
  ) {
    // El perdedor de la Final 1°A vs 1°B entra en Cuartos del Reducido
    equiposSiguientes = [perdedorFinal1Id, ...equiposSiguientes];
  }

  if (estado.fase === 'FINAL' || equiposSiguientes.length <= 1) {
    const ganadorFinal = equiposSiguientes[0];
    if (estado.categoria === 'PRIMERA') {
      campeon1Id = ganadorFinal;
    } else {
      campeon2Id = ganadorFinal;
    }
    const ganoUsuario = ganadorFinal === clubUsuarioId;

    return {
      nuevoEstado: {
        ...estado,
        fase: 'TERMINADO',
        etiquetaFase: ganoUsuario
          ? estado.categoria === 'PRIMERA'
            ? '¡CAMPEÓN DEL FÚTBOL ARGENTINO!'
            : '¡GANASTE EL REDUCIDO Y ASCENDISTE!'
          : 'Instancias finales completadas',
        cruceUsuario: null,
        otrosCruces: [],
        campeon1Id,
        perdedorFinal1Id,
        campeon2Id,
        usuarioEliminado: !ganoUsuario,
        usuarioAscendio: ganoUsuario && estado.categoria !== 'PRIMERA',
        usuarioSalioCampeon: ganoUsuario && estado.categoria === 'PRIMERA',
        historial: historialNuevo,
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
    };
  }

  const siguienteFase =
    estado.fase === 'INICIO_FINAL_Y_OCTAVOS'
      ? 'CUARTOS'
      : estado.fase === 'CUARTOS'
        ? 'SEMIS'
        : 'FINAL';

  const nombreRonda =
    siguienteFase === 'CUARTOS'
      ? estado.categoria === 'PRIMERA'
        ? 'PLAYOFFS — CUARTOS (PARTIDO ÚNICO)'
        : 'REDUCIDO — CUARTOS (PARTIDO ÚNICO)'
      : siguienteFase === 'SEMIS'
        ? estado.categoria === 'PRIMERA'
          ? 'PLAYOFFS — SEMIFINAL (PARTIDO ÚNICO)'
          : 'REDUCIDO — SEMIFINAL (PARTIDO ÚNICO)'
        : estado.categoria === 'PRIMERA'
          ? 'GRAN FINAL POR EL CAMPEONATO'
          : 'FINAL DEL REDUCIDO POR EL ASCENSO';

  const nuevosCruces: CruceEliminatorio[] = [];
  for (let i = 0; i + 1 < equiposSiguientes.length; i += 2) {
    nuevosCruces.push({
      localId: equiposSiguientes[i],
      visitanteId: equiposSiguientes[i + 1],
      etiqueta: nombreRonda,
    });
  }

  const cruceUser =
    nuevosCruces.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ??
    null;
  const otros = nuevosCruces.filter((c) => c !== cruceUser);

  return {
    nuevoEstado: {
      ...estado,
      fase: cruceUser ? siguienteFase : 'TERMINADO',
      etiquetaFase: cruceUser ? nombreRonda : 'Quedaste eliminado en el Reducido',
      cruceUsuario: cruceUser,
      otrosCruces: otros,
      campeon1Id,
      perdedorFinal1Id,
      campeon2Id,
      usuarioEliminado: !cruceUser,
      usuarioAscendio: false,
      usuarioSalioCampeon: false,
      historial: historialNuevo,
    },
    clubesActualizados: clubesClon,
    resumenUsuario,
  };
}

function resolverEliminatoriaRapidaIds(equiposIds: string[], mapa: Map<string, Club>): string | undefined {
  let actuales = [...equiposIds];
  while (actuales.length > 1) {
    const prox: string[] = [];
    for (let i = 0; i + 1 < actuales.length; i += 2) {
      const a = mapa.get(actuales[i]);
      const b = mapa.get(actuales[i + 1]);
      if (!a || !b) continue;
      const { resultado } = simularPartidoEliminatorioRapido(a, b, 'Eliminatoria');
      prox.push(resultado.ganadorId);
    }
    if (actuales.length % 2 === 1) prox.push(actuales[actuales.length - 1]);
    actuales = prox;
  }
  return actuales[0];
}

/**
 * Cierra la temporada en curso simulando las definiciones restantes de todas las categorías
 * y genera el Resumen de Fin de Temporada con todos los ascensos y descensos.
 */
export function cerrarTemporadaCompleta(params: {
  temporadaActual: number;
  clubes: Club[];
  partidos: Partido[];
  clubUsuarioId: string;
  estadoPost: EstadoPostTemporada | null;
}): ResumenFinTemporada {
  const { temporadaActual, clubes, partidos, clubUsuarioId, estadoPost } = params;
  const mapa = new Map(clubes.map((c) => [c.id, c]));
  const clubUsuario = mapa.get(clubUsuarioId)!;

  // 1. Primera División: campeón y 2 descendidos (último Zona A y último Zona B)
  const pA = calcularTabla(clubes, partidos, 'PRIMERA', 'A');
  const pB = calcularTabla(clubes, partidos, 'PRIMERA', 'B');
  let campeonPrimeraId =
    estadoPost?.categoria === 'PRIMERA' && estadoPost.campeon1Id
      ? estadoPost.campeon1Id
      : resolverEliminatoriaRapidaIds(
          [pA[0]?.clubId, pB[0]?.clubId, pA[1]?.clubId, pB[1]?.clubId].filter(Boolean) as string[],
          mapa
        );
  const descendidosPrimera = [pA[pA.length - 1], pB[pB.length - 1]]
    .filter(Boolean)
    .map((f) => ({ id: f.clubId, nombre: f.clubNombre }));

  // 2. B Nacional: 2 ascendidos (1° Final + ganador Reducido) y 2 descendidos
  const bnA = calcularTabla(clubes, partidos, 'B_NACIONAL', 'A');
  const bnB = calcularTabla(clubes, partidos, 'B_NACIONAL', 'B');
  let bnAsc1 = estadoPost?.categoria === 'B_NACIONAL' ? estadoPost.campeon1Id : undefined;
  let bnPerdedor1 = estadoPost?.categoria === 'B_NACIONAL' ? estadoPost.perdedorFinal1Id : undefined;
  if (!bnAsc1 && bnA[0] && bnB[0]) {
    const { resultado } = simularPartidoEliminatorioRapido(
      mapa.get(bnA[0].clubId)!,
      mapa.get(bnB[0].clubId)!,
      'Final 1° Ascenso'
    );
    bnAsc1 = resultado.ganadorId;
    bnPerdedor1 = resultado.ganadorId === bnA[0].clubId ? bnB[0].clubId : bnA[0].clubId;
  }
  let bnAsc2 = estadoPost?.categoria === 'B_NACIONAL' ? estadoPost.campeon2Id : undefined;
  if (!bnAsc2) {
    const participantesRed = [
      bnPerdedor1,
      ...bnA.slice(1, 5).map((f) => f.clubId),
      ...bnB.slice(1, 5).map((f) => f.clubId),
    ].filter((id): id is string => Boolean(id && id !== bnAsc1));
    bnAsc2 = resolverEliminatoriaRapidaIds(participantesRed, mapa);
  }
  const ascendidosBNacional = [bnAsc1, bnAsc2]
    .filter((id): id is string => Boolean(id))
    .map((id) => ({ id, nombre: mapa.get(id)?.nombre ?? id }));

  const descendidosBNacional = [bnA[bnA.length - 1], bnB[bnB.length - 1]]
    .filter(Boolean)
    .map((f) => ({ id: f.clubId, nombre: f.clubNombre }));

  // 3. B Metropolitana: 2 ascendidos (1° Campeón + ganador Reducido)
  const bm = calcularTabla(clubes, partidos, 'B_METRO', 'UNICA');
  const bmAsc1 = bm[0]?.clubId;
  let bmAsc2 = estadoPost?.categoria === 'B_METRO' ? estadoPost.campeon2Id : undefined;
  if (!bmAsc2) {
    bmAsc2 = resolverEliminatoriaRapidaIds(
      bm.slice(1, 9).map((f) => f.clubId),
      mapa
    );
  }
  const ascendidosBMetro = [bmAsc1, bmAsc2]
    .filter((id): id is string => Boolean(id))
    .map((id) => ({ id, nombre: mapa.get(id)?.nombre ?? id }));

  // Estado del usuario
  const tablaUser = calcularTabla(clubes, partidos, clubUsuario.categoria, clubUsuario.zona);
  const posFinalUser = obtenerPosicionClub(tablaUser, clubUsuarioId);

  const usuarioAscendio =
    ascendidosBNacional.some((a) => a.id === clubUsuarioId) ||
    ascendidosBMetro.some((a) => a.id === clubUsuarioId);

  const usuarioDescendio =
    descendidosPrimera.some((d) => d.id === clubUsuarioId) ||
    descendidosBNacional.some((d) => d.id === clubUsuarioId);

  const usuarioSalioCampeon =
    campeonPrimeraId === clubUsuarioId ||
    bnAsc1 === clubUsuarioId ||
    bmAsc1 === clubUsuarioId;

  return {
    temporada: temporadaActual,
    clubUsuarioId,
    clubUsuarioNombre: clubUsuario.nombre,
    categoriaUsuario: clubUsuario.categoria,
    posicionFinalUsuario: posFinalUser,
    usuarioAscendio,
    usuarioDescendio,
    usuarioSalioCampeon,
    campeonPrimera: mapa.get(campeonPrimeraId ?? '')?.nombre ?? 'River Plate',
    descendidosPrimera,
    ascendidosBNacional,
    descendidosBNacional,
    ascendidosBMetro,
    historialPostUsuario: estadoPost?.historial ?? [],
  };
}

/**
 * Aplica los ascensos y descensos reales, envejece +1 año al plantel,
 * recupera energías al 100%, reasigna zonas y genera el fixture de la Temporada siguiente.
 */
export function prepararSiguienteTemporada(params: {
  clubes: Club[];
  resumen: ResumenFinTemporada;
  clubUsuarioId: string;
}): {
  clubesNuevos: Club[];
  partidosNuevos: Partido[];
  titularesNuevos: string[];
} {
  const { clubes, resumen, clubUsuarioId } = params;
  const subenAPrimera = new Set(resumen.ascendidosBNacional.map((x) => x.id));
  const bajanABNacional = new Set(resumen.descendidosPrimera.map((x) => x.id));
  const subenABNacional = new Set(resumen.ascendidosBMetro.map((x) => x.id));
  const bajanABMetro = new Set(resumen.descendidosBNacional.map((x) => x.id));

  const clubesData = clubes.map((club) => {
    let nuevaCat: Categoria = club.categoria;
    let bonusFichajes = 0;

    if (subenAPrimera.has(club.id)) {
      nuevaCat = 'PRIMERA';
      bonusFichajes = 1_600_000; // Premio TV / ascenso a Primera
    } else if (bajanABNacional.has(club.id)) {
      nuevaCat = 'B_NACIONAL';
    } else if (subenABNacional.has(club.id)) {
      nuevaCat = 'B_NACIONAL';
      bonusFichajes = 180_000; // Premio ascenso a Primera Nacional
    } else if (bajanABMetro.has(club.id)) {
      nuevaCat = 'B_METRO';
    }

    // Envejecer +1 año, limpiar lesiones/sanciones, recuperar energía
    const plantelNuevo = club.plantel
      .filter((j) => !j.esPrestamo) // Vencen los préstamos de 1 temporada
      .map((j) => ({
        id: j.id,
        nombre: j.nombre,
        edad: j.edad + 1,
        posicion: j.posicion,
        valoracion: j.valoracion,
        energia: 96,
        semanasLesionado: 0,
        semanasSancionado: 0,
        clubId: club.id,
        salarioAcordado: j.salarioAcordado,
      }));

    const nuevoPresupuestoFichajes = Math.max(
      nuevaCat === 'PRIMERA' ? 1_200_000 : 120_000,
      club.presupuestoFichajes + bonusFichajes
    );

    const nuevoTopeSalarial =
      subenAPrimera.has(club.id)
        ? Math.max(club.presupuestoSalarial, 160_000)
        : subenABNacional.has(club.id)
          ? Math.max(club.presupuestoSalarial, 52_000)
          : club.presupuestoSalarial;

    return {
      id: club.id,
      nombre: club.nombre,
      sigla: club.sigla,
      colorPrimario: club.colorPrimario,
      colorSecundario: club.colorSecundario,
      patronEscudo: club.patronEscudo,
      escudoUrl: club.escudoUrl,
      categoria: nuevaCat,
      zona: club.zona as ZonaLiga,
      rivalClasicoId: club.rivalClasicoId,
      popularidad: club.popularidad,
      capacidadEstadio: club.capacidadEstadio,
      presupuestoFichajes: nuevoPresupuestoFichajes,
      presupuestoSalarial: nuevoTopeSalarial,
      objetivo: subenAPrimera.has(club.id) || subenABNacional.has(club.id) ? 'PERMANENCIA' as const : club.objetivo,
      plantel: plantelNuevo,
    };
  });

  // Rebalancear zonas A/B para Primera y B Nacional
  const porCat: Record<Categoria, typeof clubesData> = {
    PRIMERA: [],
    B_NACIONAL: [],
    B_METRO: [],
    FEDERAL_A: [],
  };
  clubesData.forEach((c) => porCat[c.categoria].push(c));

  porCat.PRIMERA.forEach((c, idx) => {
    c.zona = idx % 2 === 0 ? 'A' : 'B';
  });
  porCat.B_NACIONAL.forEach((c, idx) => {
    c.zona = idx % 2 === 0 ? 'A' : 'B';
  });
  porCat.B_METRO.forEach((c) => {
    c.zona = 'UNICA';
  });
  const zFed: ZonaLiga[] = ['1', '2', '3', '4'];
  porCat.FEDERAL_A.forEach((c, idx) => {
    c.zona = zFed[idx % 4];
  });

  const clubesNuevos = clubesData.map((d) => new Club(d));
  const partidosNuevos = generarFixtureCompleto(clubesNuevos);
  const clubUserNuevo = clubesNuevos.find((c) => c.id === clubUsuarioId)!;
  const titularesNuevos = seleccionarMejorOnce(clubUserNuevo, '4-4-2');

  return { clubesNuevos, partidosNuevos, titularesNuevos };
}
