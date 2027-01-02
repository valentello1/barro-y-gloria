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
import {
  CLUBES_DIRECTAMENTE_AFILIADOS,
  crearClubDesdeBolsa,
} from '../data/bolsaAscenso';
import { generarFixtureCompleto } from './fixture';
import { asignarZonasYClasicosTodasCategorias } from './leagueConfig';
import { seleccionarMejorOnce } from './formations';
import { calcularTabla, obtenerPosicionClub } from './standings';
import type { RenovacionAcordada } from './contracts';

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
  clubUsuarioId?: string,
  bonusFinalUsuario = 0
): {
  resultado: ResultadoCruceEliminatorio;
  partido: Partido;
} {
  const localEsUser = local.id === clubUsuarioId;
  const visEsUser = visitante.id === clubUsuarioId;

  // Fuerza simple pero fiel a valoraciones + localía + postura/entrenamiento del usuario
  let fLocal = local.valoracionGeneral + 0.25;
  let fVis = visitante.valoracionGeneral;

  if (localEsUser && bonusFinalUsuario > 0) fLocal += bonusFinalUsuario;
  if (visEsUser && bonusFinalUsuario > 0) fVis += bonusFinalUsuario;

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

  // Goleadores ponderados (favorece DEL y mayor valoración) y figura para el diario post-partido
  const goleadores: Partido['goleadores'] = [];
  const elegirAutor = (club: Club) => {
    const pool = club.plantel.filter((j) => !j.noDisponible);
    const lista = pool.length > 0 ? pool : club.plantel;
    const pesos = lista.map((j) => {
      const base =
        j.posicion === 'DEL' ? 11.5 : j.posicion === 'MED' ? 2.3 : j.posicion === 'DEF' ? 0.55 : 0.01;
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

    // Reducido B Metropolitana (2° a 9° a partido único por el 2° ascenso a B Nacional)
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

  // FEDERAL_A: 4 Zonas regionales -> clasifican los 4 mejores de cada zona (16 equipos) a Playoffs solo ida (Octavos -> Cuartos -> Semis -> Final)
  const z1 = calcularTabla(clubes, partidos, 'FEDERAL_A', '1');
  const z2 = calcularTabla(clubes, partidos, 'FEDERAL_A', '2');
  const z3 = calcularTabla(clubes, partidos, 'FEDERAL_A', '3');
  const z4 = calcularTabla(clubes, partidos, 'FEDERAL_A', '4');

  const paresFed: [string | undefined, string | undefined][] = [
    [z1[0]?.clubId, z2[3]?.clubId],
    [z2[0]?.clubId, z1[3]?.clubId],
    [z1[1]?.clubId, z2[2]?.clubId],
    [z2[1]?.clubId, z1[2]?.clubId],
    [z3[0]?.clubId, z4[3]?.clubId],
    [z4[0]?.clubId, z3[3]?.clubId],
    [z3[1]?.clubId, z4[2]?.clubId],
    [z4[1]?.clubId, z3[2]?.clubId],
  ];

  const crucesFed: CruceEliminatorio[] = [];
  for (const [loc, vis] of paresFed) {
    if (loc && vis) {
      crucesFed.push({
        localId: loc,
        visitanteId: vis,
        etiqueta: 'PLAYOFFS FEDERAL A — OCTAVOS (PARTIDO ÚNICO)',
      });
    }
  }

  const cruceUserFed =
    crucesFed.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ?? null;
  const otrosFed = crucesFed.filter((c) => c !== cruceUserFed);

  return {
    categoria: cat,
    fase: cruceUserFed ? 'INICIO_FINAL_Y_OCTAVOS' : 'TERMINADO',
    etiquetaFase:
      cruceUserFed?.etiqueta ??
      'Fase regular finalizada (no clasificaste entre los 4 primeros de tu zona)',
    cruceUsuario: cruceUserFed,
    otrosCruces: otrosFed,
    usuarioEliminado: !cruceUserFed,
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
  bonusFinalUsuario?: number;
}): {
  nuevoEstado: EstadoPostTemporada;
  clubesActualizados: Club[];
  resumenUsuario: ResumenFechaUsuario | null;
} {
  const { estado, clubes, clubUsuarioId, tacticaUsuario, bonusFinalUsuario = 0 } = params;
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
      clubUsuarioId,
      bonusFinalUsuario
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
    const resultadoFinal = resultadosRonda[0];
    const subcampeonFinal = resultadoFinal
      ? resultadoFinal.ganadorId === resultadoFinal.localId
        ? resultadoFinal.visitanteId
        : resultadoFinal.localId
      : undefined;

    if (estado.categoria === 'PRIMERA') {
      campeon1Id = ganadorFinal;
    } else if (estado.categoria === 'FEDERAL_A') {
      // En Federal A ascienden los 2 finalistas (Campeón + Subcampeón)
      campeon1Id = ganadorFinal;
      campeon2Id = subcampeonFinal;
    } else {
      campeon2Id = ganadorFinal;
    }

    const ganoUsuario = ganadorFinal === clubUsuarioId;
    const ascendioComoSubcampeonFed =
      estado.categoria === 'FEDERAL_A' && subcampeonFinal === clubUsuarioId;
    const usuarioAscendio =
      (ganoUsuario && estado.categoria !== 'PRIMERA') || ascendioComoSubcampeonFed;

    return {
      nuevoEstado: {
        ...estado,
        fase: 'TERMINADO',
        etiquetaFase: ganoUsuario
          ? estado.categoria === 'PRIMERA'
            ? '¡CAMPEÓN DEL FÚTBOL ARGENTINO!'
            : '¡CAMPEÓN Y ASCENSO HISTÓRICO!'
          : ascendioComoSubcampeonFed
            ? '¡SUBCAMPEÓN DEL FEDERAL A Y ASCENSO A B NACIONAL!'
            : 'Instancias finales completadas',
        cruceUsuario: null,
        otrosCruces: [],
        campeon1Id,
        perdedorFinal1Id,
        campeon2Id,
        usuarioEliminado: !ganoUsuario && !ascendioComoSubcampeonFed,
        usuarioAscendio,
        usuarioSalioCampeon: ganoUsuario,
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
          ? 'GRAN FINAL POR EL CAMPEONATO (ESTADIO NEUTRAL)'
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

  // Si el usuario quedó eliminado, simulamos el resto de la llave REAL con los equipos que siguen vivos
  // hasta definir al verdadero campeón (y subcampeón en Federal A), para que nunca salga un campeón inventado.
  if (!cruceUser) {
    let vivos = [...equiposSiguientes];
    let faseSim = siguienteFase;
    let subcampeonReal: string | undefined;

    while (vivos.length > 1) {
      const etiquetaSim =
        faseSim === 'CUARTOS'
          ? 'Cuartos de Final'
          : faseSim === 'SEMIS'
            ? 'Semifinales'
            : 'Gran Final';
      const proxVivos: string[] = [];
      for (let i = 0; i + 1 < vivos.length; i += 2) {
        const a = mapa.get(vivos[i]);
        const b = mapa.get(vivos[i + 1]);
        if (!a || !b) continue;
        const { resultado } = simularPartidoEliminatorioRapido(a, b, etiquetaSim);
        historialNuevo.push(resultado);
        proxVivos.push(resultado.ganadorId);
        if (vivos.length === 2) {
          subcampeonReal =
            resultado.ganadorId === resultado.localId
              ? resultado.visitanteId
              : resultado.localId;
        }
      }
      if (vivos.length % 2 === 1) proxVivos.push(vivos[vivos.length - 1]);
      vivos = proxVivos;
      faseSim = faseSim === 'CUARTOS' ? 'SEMIS' : 'FINAL';
    }

    const ganadorRealLlave = vivos[0];
    if (ganadorRealLlave) {
      if (estado.categoria === 'PRIMERA') {
        campeon1Id = ganadorRealLlave;
      } else if (estado.categoria === 'FEDERAL_A') {
        campeon1Id = ganadorRealLlave;
        campeon2Id = subcampeonReal;
      } else {
        campeon2Id = ganadorRealLlave;
      }
    }

    return {
      nuevoEstado: {
        ...estado,
        fase: 'TERMINADO',
        etiquetaFase:
          estado.categoria === 'PRIMERA'
            ? 'Quedaste eliminado en Playoffs'
            : 'Quedaste eliminado en el Reducido',
        cruceUsuario: null,
        otrosCruces: [],
        campeon1Id,
        perdedorFinal1Id,
        campeon2Id,
        usuarioEliminado: true,
        usuarioAscendio: false,
        usuarioSalioCampeon: false,
        historial: historialNuevo,
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
    };
  }

  return {
    nuevoEstado: {
      ...estado,
      fase: siguienteFase,
      etiquetaFase: nombreRonda,
      cruceUsuario: cruceUser,
      otrosCruces: otros,
      campeon1Id,
      perdedorFinal1Id,
      campeon2Id,
      usuarioEliminado: false,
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
const INICIALES_ARG = [
  'T', 'B', 'S', 'M', 'V', 'G', 'L', 'N', 'F', 'I', 'E', 'J', 'R', 'A', 'D', 'C', 'P', 'U',
];
const APELLIDOS_CANTERA_ARG = [
  'Ledesma', 'Pereyra', 'Ferreyra', 'Sosa', 'Giménez', 'Quiroga', 'Morales', 'Cáceres',
  'Villalba', 'Maidana', 'Paz', 'Bustos', 'Herrera', 'Acosta', 'Rojas', 'Benítez',
  'Molina', 'Almada', 'Romero', 'Sánchez', 'Díaz', 'Gómez', 'Cardozo', 'Vega',
  'Cabrera', 'Correa', 'Miranda', 'Salazar', 'Vera', 'Peralta', 'Lugo', 'Ojeda',
  'Domínguez', 'Núñez', 'Luna', 'Bravo', 'Montenegro', 'Arias', 'Zárate', 'Arce',
];

function generarNombreJuvenilArg(usados: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const ini = INICIALES_ARG[Math.floor(Math.random() * INICIALES_ARG.length)];
    const ape = APELLIDOS_CANTERA_ARG[Math.floor(Math.random() * APELLIDOS_CANTERA_ARG.length)];
    const nombre = `${ini}. ${ape}`;
    if (!usados.has(nombre)) {
      usados.add(nombre);
      return nombre;
    }
  }
  const ini = INICIALES_ARG[Math.floor(Math.random() * INICIALES_ARG.length)];
  const ape = APELLIDOS_CANTERA_ARG[Math.floor(Math.random() * APELLIDOS_CANTERA_ARG.length)];
  return `${ini}. ${ape}`;
}

function valoracionJuvenilCantera(cat: Categoria): number {
  // Juveniles con proyección: un escalón por debajo del promedio titular de la categoría, con variedad
  const [min, max] =
    cat === 'PRIMERA'
      ? [6.0, 6.7]
      : cat === 'B_NACIONAL'
        ? [4.8, 5.5]
        : cat === 'B_METRO'
          ? [4.5, 5.1]
          : [4.3, 4.9];
  return Math.round((min + Math.random() * (max - min)) * 10) / 10;
}

export function cerrarTemporadaCompleta(params: {
  temporadaActual: number;
  clubes: Club[];
  partidos: Partido[];
  clubUsuarioId: string;
  estadoPost: EstadoPostTemporada | null;
  campeonAperturaGuardado?: string;
}): ResumenFinTemporada {
  const {
    temporadaActual,
    clubes,
    partidos,
    clubUsuarioId,
    estadoPost,
    campeonAperturaGuardado,
  } = params;
  const mapa = new Map(clubes.map((c) => [c.id, c]));
  const clubUsuario = mapa.get(clubUsuarioId)!;

  // 1. Primera División: 2 campeones (Apertura y Clausura) + 2 descendidos (último Zona A y último Zona B)
  const pA = calcularTabla(clubes, partidos, 'PRIMERA', 'A');
  const pB = calcularTabla(clubes, partidos, 'PRIMERA', 'B');
  const topPrimera = [
    pA[0]?.clubId, pB[0]?.clubId, pA[1]?.clubId, pB[1]?.clubId,
    pA[2]?.clubId, pB[2]?.clubId, pA[3]?.clubId, pB[3]?.clubId,
  ].filter(Boolean) as string[];

  const campeonClausuraId =
    estadoPost?.categoria === 'PRIMERA' && estadoPost.campeon1Id
      ? estadoPost.campeon1Id
      : resolverEliminatoriaRapidaIds(topPrimera.slice(0, 4), mapa);

  const campeonAperturaId = resolverEliminatoriaRapidaIds(
    [...topPrimera].reverse().slice(0, 4),
    mapa
  );

  const campeonClausuraPrimera = mapa.get(campeonClausuraId ?? '')?.nombre ?? 'River Plate';
  const campeonAperturaPrimera =
    campeonAperturaGuardado ?? mapa.get(campeonAperturaId ?? '')?.nombre ?? 'Boca Juniors';
  const campeonPrimeraId = campeonClausuraId;
  // Los 2 descensos de Primera se definen por la Tabla Anual acumulada de los 30 equipos (puestos 29° y 30°)
  const tablaAnualPrimera = calcularTabla(clubes, partidos, 'PRIMERA', undefined);
  const descendidosPrimera = tablaAnualPrimera
    .slice(-2)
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

  // 4 descensos reales en Primera Nacional (los 2 últimos de Zona A + los 2 últimos de Zona B)
  // Cada club baja estrictamente a su categoría por afiliación (AMBA -> B Metro, Interior -> Federal A)
  const ultimosBN = [
    bnA[bnA.length - 1],
    bnA[bnA.length - 2],
    bnB[bnB.length - 1],
    bnB[bnB.length - 2],
  ].filter(Boolean);

  const descendidosBNacional = ultimosBN.map((f) => ({
    id: f.clubId,
    nombre: f.clubNombre,
    destino: CLUBES_DIRECTAMENTE_AFILIADOS.has(f.clubId)
      ? ('B_METRO' as const)
      : ('FEDERAL_A' as const),
  }));

  // 3. B Metropolitana: 2 ascendidos a Primera Nacional (1° Campeón directo + ganador Reducido 2° a 9°)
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
    .filter((id, idx, arr) => arr.indexOf(id) === idx)
    .map((id) => ({ id, nombre: mapa.get(id)?.nombre ?? id }));

  // 4. Torneo Federal A: 2 ascendidos a Primera Nacional (Campeón + Subcampeón de Playoffs de 16 equipos)
  const f1 = calcularTabla(clubes, partidos, 'FEDERAL_A', '1');
  const f2 = calcularTabla(clubes, partidos, 'FEDERAL_A', '2');
  const f3 = calcularTabla(clubes, partidos, 'FEDERAL_A', '3');
  const f4 = calcularTabla(clubes, partidos, 'FEDERAL_A', '4');
  let fedAsc1 = estadoPost?.categoria === 'FEDERAL_A' ? estadoPost.campeon1Id : undefined;
  let fedAsc2 = estadoPost?.categoria === 'FEDERAL_A' ? estadoPost.campeon2Id : undefined;

  if (!fedAsc1 || !fedAsc2) {
    // Dividimos los 16 clasificados en 2 llaves de 8: los ganadores de cada llave son los 2 finalistas que ascienden
    const llave1 = [
      f1[0]?.clubId, f2[3]?.clubId,
      f2[0]?.clubId, f1[3]?.clubId,
      f1[1]?.clubId, f2[2]?.clubId,
      f2[1]?.clubId, f1[2]?.clubId,
    ].filter((id): id is string => Boolean(id));
    const llave2 = [
      f3[0]?.clubId, f4[3]?.clubId,
      f4[0]?.clubId, f3[3]?.clubId,
      f3[1]?.clubId, f4[2]?.clubId,
      f4[1]?.clubId, f3[2]?.clubId,
    ].filter((id): id is string => Boolean(id));

    if (!fedAsc1) fedAsc1 = resolverEliminatoriaRapidaIds(llave1, mapa);
    if (!fedAsc2) fedAsc2 = resolverEliminatoriaRapidaIds(llave2, mapa);
  }

  const ascendidosFederalA = [fedAsc1, fedAsc2]
    .filter((id): id is string => Boolean(id))
    .filter((id, idx, arr) => arr.indexOf(id) === idx)
    .map((id) => ({ id, nombre: mapa.get(id)?.nombre ?? id }));

  // Calcular ajustes de la bolsa invisible (Primera C / Regional Amateur) para mostrar en el resumen
  const bajanAMetroCount = descendidosBNacional.filter((d) => d.destino === 'B_METRO').length;
  const bajanAFedCount = descendidosBNacional.filter((d) => d.destino === 'FEDERAL_A').length;
  const ajustesBolsa: string[] = [];
  const diffMetro = bajanAMetroCount - ascendidosBMetro.length;
  const diffFed = bajanAFedCount - ascendidosFederalA.length;
  if (diffMetro > 0) {
    ajustesBolsa.push(`${diffMetro} club(es) de B Metro bajan a Primera C para equilibrar la categoría.`);
  } else if (diffMetro < 0) {
    ajustesBolsa.push(`${Math.abs(diffMetro)} club(es) ascienden desde Primera C a B Metropolitana.`);
  }
  if (diffFed > 0) {
    ajustesBolsa.push(`${diffFed} club(es) del Federal A bajan al Torneo Regional Amateur para equilibrar.`);
  } else if (diffFed < 0) {
    ajustesBolsa.push(`${Math.abs(diffFed)} club(es) ascienden desde el Regional Amateur al Federal A.`);
  }

  // Estado del usuario
  const tablaUser = calcularTabla(clubes, partidos, clubUsuario.categoria, clubUsuario.zona);
  const posFinalUser = obtenerPosicionClub(tablaUser, clubUsuarioId);

  const usuarioAscendio =
    ascendidosBNacional.some((a) => a.id === clubUsuarioId) ||
    ascendidosBMetro.some((a) => a.id === clubUsuarioId) ||
    ascendidosFederalA.some((a) => a.id === clubUsuarioId);

  const descendioUltimaCat =
    (clubUsuario.categoria === 'B_METRO' || clubUsuario.categoria === 'FEDERAL_A') &&
    tablaUser.length > 0 &&
    posFinalUser === tablaUser.length;

  const usuarioDescendio =
    descendidosPrimera.some((d) => d.id === clubUsuarioId) ||
    descendidosBNacional.some((d) => d.id === clubUsuarioId) ||
    descendioUltimaCat;

  const usuarioSalioCampeon =
    campeonPrimeraId === clubUsuarioId ||
    bnAsc1 === clubUsuarioId ||
    bmAsc1 === clubUsuarioId ||
    fedAsc1 === clubUsuarioId;

  return {
    temporada: temporadaActual,
    clubUsuarioId,
    clubUsuarioNombre: clubUsuario.nombre,
    categoriaUsuario: clubUsuario.categoria,
    posicionFinalUsuario: posFinalUser,
    usuarioAscendio,
    usuarioDescendio,
    usuarioSalioCampeon,
    campeonPrimera: campeonClausuraPrimera,
    campeonAperturaPrimera,
    campeonClausuraPrimera,
    descendidosPrimera,
    ascendidosBNacional,
    descendidosBNacional,
    ascendidosBMetro,
    ascendidosFederalA,
    ajustesBolsa,
    historialPostUsuario: estadoPost?.historial ?? [],
  };
}

/**
 * Aplica los ascensos y descensos reales respetando la afiliación de cada club,
 * compensando automáticamente con la bolsa de Primera C / Regional Amateur
 * para mantener fijas las cantidades de equipos en las 4 categorías.
 */
export interface JuvenilSubidoInfo {
  id: string;
  nombre: string;
  edad: number;
  posicion: 'ARQ' | 'DEF' | 'MED' | 'DEL';
  valoracion: number;
  salarioSemanal: number;
}

export function prepararSiguienteTemporada(params: {
  clubes: Club[];
  resumen: ResumenFinTemporada;
  clubUsuarioId: string;
  renovacionesUsuario?: Record<string, RenovacionAcordada>;
}): {
  clubesNuevos: Club[];
  partidosNuevos: Partido[];
  titularesNuevos: string[];
  juvenilesSubidosUsuario: JuvenilSubidoInfo[];
} {
  const { clubes, resumen, clubUsuarioId, renovacionesUsuario } = params;
  const juvenilesSubidosUsuario: JuvenilSubidoInfo[] = [];
  const targetBMetro = clubes.filter((c) => c.categoria === 'B_METRO').length;
  const targetFedA = clubes.filter((c) => c.categoria === 'FEDERAL_A').length;

  const subenAPrimera = new Set(resumen.ascendidosBNacional.map((x) => x.id));
  const bajanABNacional = new Set(resumen.descendidosPrimera.map((x) => x.id));
  const subenABNacional = new Set([
    ...resumen.ascendidosBMetro.map((x) => x.id),
    ...resumen.ascendidosFederalA.map((x) => x.id),
  ]);

  // Cada club descendido de B Nacional baja estrictamente a su categoría real por afiliación
  const bajanABMetro = new Set(
    resumen.descendidosBNacional.filter((x) => x.destino === 'B_METRO').map((x) => x.id)
  );
  const bajanAFederalA = new Set(
    resumen.descendidosBNacional.filter((x) => x.destino === 'FEDERAL_A').map((x) => x.id)
  );

  const clubesData = clubes.map((club) => {
    let nuevaCat: Categoria = club.categoria;
    let bonusFichajes = 0;

    if (subenAPrimera.has(club.id)) {
      nuevaCat = 'PRIMERA';
      bonusFichajes = 3_200_000; // Premio TV / sponsoreo por ascenso a Primera
    } else if (bajanABNacional.has(club.id)) {
      nuevaCat = 'B_NACIONAL';
    } else if (subenABNacional.has(club.id)) {
      nuevaCat = 'B_NACIONAL';
      bonusFichajes = 180_000; // Premio ascenso a Primera Nacional
    } else if (bajanABMetro.has(club.id)) {
      nuevaCat = 'B_METRO';
    } else if (bajanAFederalA.has(club.id)) {
      nuevaCat = 'FEDERAL_A';
    }

    // Envejecer +1 año, aplicar renovaciones/vencimientos de contrato, limpiar lesiones/sanciones
    const esUsuario = club.id === clubUsuarioId;
    const libresDelUsuario: {
      id: string;
      nombre: string;
      edad: number;
      posicion: 'ARQ' | 'DEF' | 'MED' | 'DEL';
      valoracion: number;
    }[] = [];

    const plantelNuevo: {
      id: string;
      nombre: string;
      edad: number;
      posicion: 'ARQ' | 'DEF' | 'MED' | 'DEL';
      valoracion: number;
      energia: number;
      semanasLesionado: number;
      semanasSancionado: number;
      clubId: string;
      salarioAcordado?: number;
      aniosContrato: number;
    }[] = [];

    for (const j of club.plantel) {
      if (j.esPrestamo) continue; // Vencen los préstamos de 1 año
      if (j.edad + 1 >= 40) continue; // A los 40 años el jugador se retira del fútbol profesional

      if (esUsuario && renovacionesUsuario) {
        if (j.aniosContrato > 1) {
          plantelNuevo.push({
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
            aniosContrato: j.aniosContrato - 1,
          });
        } else if (renovacionesUsuario[j.id]) {
          const ac = renovacionesUsuario[j.id];
          plantelNuevo.push({
            id: j.id,
            nombre: j.nombre,
            edad: j.edad + 1,
            posicion: j.posicion,
            valoracion: j.valoracion,
            energia: 96,
            semanasLesionado: 0,
            semanasSancionado: 0,
            clubId: club.id,
            salarioAcordado: ac.salarioSemanal,
            aniosContrato: nuevaCat === 'PRIMERA' ? ac.aniosContrato : 1,
          });
        } else {
          // Queda libre y se incorpora a otro club acorde a su valoración
          libresDelUsuario.push({
            id: j.id,
            nombre: j.nombre,
            edad: j.edad + 1,
            posicion: j.posicion,
            valoracion: j.valoracion,
          });
        }
      } else {
        plantelNuevo.push({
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
          aniosContrato: nuevaCat === 'PRIMERA' ? Math.max(1, j.aniosContrato - 1 || 2) : 1,
        });
      }
    }

    // Si al usuario se le fueron jugadores libres, damos una ayuda moderada con tope
    // (sin inflar la caja: obliga a combinar préstamos y fichajes bien pensados)
    let bonusPorLibres = 0;
    if (esUsuario && libresDelUsuario.length > 0) {
      const [porJugador, topeBonus] =
        nuevaCat === 'PRIMERA'
          ? [80_000, 600_000]
          : nuevaCat === 'B_NACIONAL'
            ? [15_000, 150_000]
            : nuevaCat === 'B_METRO'
              ? [10_000, 90_000]
              : [8_000, 70_000];
      bonusPorLibres = Math.min(topeBonus, libresDelUsuario.length * porJugador);

      // Seguridad: si el plantel quedó con menos de 13 jugadores, subimos juveniles de reserva con nombres argentinos reales
      const posOrden: ('ARQ' | 'DEF' | 'MED' | 'DEL')[] = ['ARQ', 'DEF', 'MED', 'DEL'];
      const nombresUsados = new Set(plantelNuevo.map((j) => j.nombre));
      let idxPibe = 1;
      while (plantelNuevo.length < 13) {
        const pos = posOrden[plantelNuevo.length % posOrden.length];
        const nuevoPibe = {
          id: `${club.id}_reserva_${resumen.temporada + 1}_${idxPibe}`,
          nombre: generarNombreJuvenilArg(nombresUsados),
          edad: 18 + Math.floor(Math.random() * 3),
          posicion: pos,
          valoracion: valoracionJuvenilCantera(nuevaCat),
          energia: 98,
          semanasLesionado: 0,
          semanasSancionado: 0,
          clubId: club.id,
          salarioAcordado: nuevaCat === 'PRIMERA' ? 1_200 : 700,
          aniosContrato: 1,
        };
        plantelNuevo.push(nuevoPibe);
        juvenilesSubidosUsuario.push({
          id: nuevoPibe.id,
          nombre: nuevoPibe.nombre,
          edad: nuevoPibe.edad,
          posicion: nuevoPibe.posicion,
          valoracion: nuevoPibe.valoracion,
          salarioSemanal: nuevoPibe.salarioAcordado,
        });
        idxPibe++;
      }
    } else if (!esUsuario && plantelNuevo.length < 15) {
      // Reposición automática de juveniles en clubes de IA cuando se retiran veteranos a los 40
      const posOrden: ('ARQ' | 'DEF' | 'MED' | 'DEL')[] = ['ARQ', 'DEF', 'MED', 'DEL'];
      const nombresUsados = new Set(plantelNuevo.map((j) => j.nombre));
      let idxPibe = 1;
      while (plantelNuevo.length < 15) {
        const pos = posOrden[plantelNuevo.length % posOrden.length];
        plantelNuevo.push({
          id: `${club.id}_cantera_${resumen.temporada + 1}_${idxPibe}`,
          nombre: generarNombreJuvenilArg(nombresUsados),
          edad: 18 + Math.floor(Math.random() * 3),
          posicion: pos,
          valoracion: valoracionJuvenilCantera(nuevaCat),
          energia: 96,
          semanasLesionado: 0,
          semanasSancionado: 0,
          clubId: club.id,
          aniosContrato: nuevaCat === 'PRIMERA' ? 2 : 1,
        });
        idxPibe++;
      }
    }

    const pisoFichajes = subenAPrimera.has(club.id)
      ? 3_500_000
      : nuevaCat === 'PRIMERA'
        ? 1_800_000
        : 140_000;

    const nuevoPresupuestoFichajes = Math.max(
      pisoFichajes,
      club.presupuestoFichajes + bonusFichajes + bonusPorLibres
    );

    const masaPlantelNuevo = plantelNuevo.reduce(
      (acc, j) => acc + (j.salarioAcordado ?? Math.max(600, Math.round((Math.pow(j.valoracion / 4.5, 2.8) * 1_200) / 100) * 100)),
      0
    );

    const nuevoTopeSalarial = subenAPrimera.has(club.id)
      ? Math.min(75_000, Math.max(club.presupuestoSalarial, masaPlantelNuevo + 44_000))
      : subenABNacional.has(club.id)
        ? Math.min(48_000, Math.max(club.presupuestoSalarial, masaPlantelNuevo + 20_000))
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
      _libresSalientes: libresDelUsuario,
    };
  });

  // Reubicar jugadores que quedaron LIBRES del club del usuario en otros clubes acordes a su valoración
  const libresGlobales = clubesData.flatMap((c) => c._libresSalientes);
  const otrosClubes = clubesData.filter((c) => c.id !== clubUsuarioId);
  for (const libre of libresGlobales) {
    if (otrosClubes.length === 0) break;
    // Elegimos un club cuyo promedio de plantel sea lo más cercano posible a la valoración del jugador
    let mejorClub = otrosClubes[0];
    let menorDiff = Infinity;
    for (const cand of otrosClubes) {
      if (cand.plantel.length >= 22) continue;
      const prom =
        cand.plantel.reduce((acc, j) => acc + j.valoracion, 0) / Math.max(1, cand.plantel.length);
      const diff = Math.abs(prom - libre.valoracion) + Math.random() * 0.25;
      if (diff < menorDiff) {
        menorDiff = diff;
        mejorClub = cand;
      }
    }
    mejorClub.plantel.push({
      id: libre.id,
      nombre: libre.nombre,
      edad: libre.edad,
      posicion: libre.posicion,
      valoracion: libre.valoracion,
      energia: 96,
      semanasLesionado: 0,
      semanasSancionado: 0,
      clubId: mejorClub.id,
      aniosContrato: mejorClub.categoria === 'PRIMERA' ? 2 : 1,
    });
  }

  // Rebalancear B Metropolitana y Federal A con la Bolsa Invisible (Primera C y Regional Amateur)
  // para mantener siempre fijo el número exacto de equipos en cada categoría.
  const idsActivos = new Set(clubesData.map((c) => c.id));
  const listaFinal = [...clubesData];

  const equilibrarCategoria = (
    cat: 'B_METRO' | 'FEDERAL_A',
    target: number,
    origenBolsa: 'PRIMERA_C' | 'REGIONAL'
  ) => {
    let actuales = listaFinal.filter((c) => c.categoria === cat);

    // Si sobran equipos (bajaron más de B Nacional que los que ascendieron), baja el de menor valoración (nunca el usuario)
    while (actuales.length > target) {
      const candidatosBaja = actuales
        .filter((c) => c.id !== clubUsuarioId && !bajanABMetro.has(c.id) && !bajanAFederalA.has(c.id))
        .sort((a, b) => {
          const promA = a.plantel.reduce((s, j) => s + j.valoracion, 0) / Math.max(1, a.plantel.length);
          const promB = b.plantel.reduce((s, j) => s + j.valoracion, 0) / Math.max(1, b.plantel.length);
          return promA - promB;
        });
      const saliente = candidatosBaja[0];
      if (!saliente) break;
      const idx = listaFinal.findIndex((c) => c.id === saliente.id);
      if (idx !== -1) listaFinal.splice(idx, 1);
      idsActivos.delete(saliente.id);
      actuales = listaFinal.filter((c) => c.categoria === cat);
    }

    // Si faltan equipos, asciende un club real de la Bolsa de Primera C o Regional Amateur
    while (actuales.length < target) {
      const entrante = crearClubDesdeBolsa(origenBolsa, idsActivos);
      if (!entrante) break;
      idsActivos.add(entrante.id);
      listaFinal.push({
        id: entrante.id,
        nombre: entrante.nombre,
        sigla: entrante.sigla,
        colorPrimario: entrante.colorPrimario,
        colorSecundario: entrante.colorSecundario,
        patronEscudo: entrante.patronEscudo,
        escudoUrl: entrante.escudoUrl,
        categoria: entrante.categoria,
        zona: (entrante.zona ?? (cat === 'B_METRO' ? 'UNICA' : '1')) as ZonaLiga,
        rivalClasicoId: entrante.rivalClasicoId,
        popularidad: entrante.popularidad,
        capacidadEstadio: entrante.capacidadEstadio,
        presupuestoFichajes: entrante.presupuestoFichajes,
        presupuestoSalarial: entrante.presupuestoSalarial,
        objetivo: entrante.objetivo,
        plantel: entrante.plantel.map((j) => ({
          ...j,
          semanasSancionado: j.semanasSancionado ?? 0,
          aniosContrato: j.aniosContrato ?? 1,
        })),
        _libresSalientes: [],
      });
      actuales = listaFinal.filter((c) => c.categoria === cat);
    }
  };

  equilibrarCategoria('B_METRO', targetBMetro, 'PRIMERA_C');
  equilibrarCategoria('FEDERAL_A', targetFedA, 'REGIONAL');

  // Rebalancear zonas y emparejar los clásicos reales según las categorías actualizadas tras ascensos/descensos
  asignarZonasYClasicosTodasCategorias(listaFinal);

  const clubesNuevos = listaFinal.map((d) => new Club(d));
  const partidosNuevos = generarFixtureCompleto(clubesNuevos);
  const clubUserNuevo = clubesNuevos.find((c) => c.id === clubUsuarioId)!;
  const titularesNuevos = seleccionarMejorOnce(clubUserNuevo, '4-4-2');

  return { clubesNuevos, partidosNuevos, titularesNuevos, juvenilesSubidosUsuario };
}
