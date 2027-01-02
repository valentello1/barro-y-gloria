import {
  Club,
  type Categoria,
  type ConfigTactica,
  type CruceEliminatorio,
  type EquipoLibertadores,
  type EstadoLibertadores,
  type FaseLibertadores,
  type FilaGrupoLibertadores,
  type GrupoLibertadores,
  type Partido,
  type ResultadoCruceEliminatorio,
  type ResumenFechaUsuario,
} from '../models';
import { CLUBES_SUDAMERICA_LIBERTADORES } from '../data/clubesSudamerica';
import { calcularTabla } from './standings';

export const PREMIOS_LIBERTADORES = {
  VICTORIA_GRUPO: 150_000,
  EMPATE_GRUPO: 50_000,
  OCTAVOS: 400_000,
  CUARTOS: 600_000,
  SEMIS: 1_000_000,
  FINAL: 2_500_000,
};

const LETRAS_GRUPOS: GrupoLibertadores['letra'][] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

// Emparejamientos fijos de 6 fechas (ida y vuelta) para grupos de 4 equipos [0,1,2,3]
const CALENDARIO_GRUPO_4: [number, number][][] = [
  [[0, 1], [2, 3]],
  [[0, 2], [1, 3]],
  [[0, 3], [1, 2]],
  [[1, 0], [3, 2]],
  [[2, 0], [3, 1]],
  [[3, 0], [2, 1]],
];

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

export function etiquetaFaseLibertadores(
  fase: FaseLibertadores,
  fechaGrupos = 1,
  esVuelta = false
): string {
  switch (fase) {
    case 'GRUPOS':
      return `Fase de Grupos • Fecha ${fechaGrupos}/6`;
    case 'OCTAVOS':
      return esVuelta ? 'Octavos de Final (Vuelta)' : 'Octavos de Final (Ida)';
    case 'CUARTOS':
      return esVuelta ? 'Cuartos de Final (Vuelta)' : 'Cuartos de Final (Ida)';
    case 'SEMIS':
      return esVuelta ? 'Semifinal (Vuelta)' : 'Semifinal (Ida)';
    case 'FINAL':
      return 'Gran Final de América (Partido Único)';
    case 'TERMINADA':
      return 'Finalizada';
  }
}

/**
 * 13 jornadas de Libertadores intercaladas a lo largo del año:
 * 6 fechas de Grupos + Octavos (Ida/Vuelta) + Cuartos (Ida/Vuelta) + Semis (Ida/Vuelta) + Gran Final.
 */
export function fechasDisparoLibertadores(categoria: Categoria): number[] {
  switch (categoria) {
    case 'PRIMERA':
      return [2, 5, 8, 10, 12, 14, 17, 19, 21, 23, 25, 27, 29];
    case 'B_NACIONAL':
      return [3, 5, 8, 10, 13, 15, 18, 20, 23, 25, 28, 30, 33];
    case 'B_METRO':
      return [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39];
    case 'FEDERAL_A':
      return [2, 3, 4, 5, 6, 7, 9, 10, 12, 13, 15, 16, 18];
  }
}

export function tocaJornadaLibertadoresEnFecha(
  lib: EstadoLibertadores | null,
  categoriaUsuario: Categoria,
  fechaTorneo: number
): boolean {
  if (!lib || lib.fase === 'TERMINADA') return false;
  const fechas = fechasDisparoLibertadores(categoriaUsuario);
  const objetivo = fechas[lib.jornadasJugadas];
  if (objetivo === undefined) return false;
  return fechaTorneo >= objetivo;
}

/**
 * 6 representantes argentinos iniciales para la Temporada 1 (2026).
 */
export function obtenerClasificadosLibertadoresIniciales(clubes: Club[]): string[] {
  const preferidos = ['river', 'boca', 'racing', 'velez', 'estudiantes', 'talleres'];
  const mapa = new Map(clubes.map((c) => [c.id, c]));
  const ids: string[] = [];
  for (const id of preferidos) {
    if (mapa.has(id)) ids.push(id);
  }
  const primeraOrdenados = clubes
    .filter((c) => c.categoria === 'PRIMERA' && !ids.includes(c.id))
    .sort((a, b) => b.valoracionGeneral - a.valoracionGeneral);
  while (ids.length < 6 && primeraOrdenados.length > 0) {
    ids.push(primeraOrdenados.shift()!.id);
  }
  return ids;
}

/**
 * Calcula los 6 clasificados argentinos reales para la Libertadores de la próxima temporada:
 * 1) Campeón Apertura, 2) Campeón Clausura, 3) Campeón Copa Argentina,
 * y los mejores restantes de la Tabla Anual de Primera División.
 */
export function calcularClasificadosLibertadoresSiguiente(params: {
  clubes: Club[];
  partidos: Partido[];
  campeonAperturaNombre?: string;
  campeonClausuraNombre?: string;
  campeonCopaArgentinaId?: string;
}): string[] {
  const {
    clubes,
    partidos,
    campeonAperturaNombre,
    campeonClausuraNombre,
    campeonCopaArgentinaId,
  } = params;

  const ids: string[] = [];
  const agregar = (id?: string) => {
    if (id && !ids.includes(id) && clubes.some((c) => c.id === id)) {
      ids.push(id);
    }
  };

  if (campeonAperturaNombre) {
    agregar(clubes.find((c) => c.nombre === campeonAperturaNombre)?.id);
  }
  if (campeonClausuraNombre) {
    agregar(clubes.find((c) => c.nombre === campeonClausuraNombre)?.id);
  }
  if (campeonCopaArgentinaId) {
    agregar(campeonCopaArgentinaId);
  }

  const tablaAnualPrimera = calcularTabla(clubes, partidos, 'PRIMERA', undefined);
  for (const fila of tablaAnualPrimera) {
    if (ids.length >= 6) break;
    agregar(fila.clubId);
  }

  // Fallback por si faltara completar 6
  const resto = clubes
    .filter((c) => c.categoria === 'PRIMERA' && !ids.includes(c.id))
    .sort((a, b) => b.valoracionGeneral - a.valoracionGeneral);
  while (ids.length < 6 && resto.length > 0) {
    ids.push(resto.shift()!.id);
  }

  return ids.slice(0, 6);
}

function crearCrucesFechaGrupos(
  grupos: GrupoLibertadores[],
  fechaGrupos: number
): CruceEliminatorio[] {
  const pares = CALENDARIO_GRUPO_4[Math.min(5, Math.max(0, fechaGrupos - 1))];
  const cruces: CruceEliminatorio[] = [];
  for (const g of grupos) {
    for (const [iA, iB] of pares) {
      const localId = g.equiposIds[iA];
      const visitanteId = g.equiposIds[iB];
      if (localId && visitanteId) {
        cruces.push({
          localId,
          visitanteId,
          etiqueta: `Grupo ${g.letra} • Fecha ${fechaGrupos}`,
        });
      }
    }
  }
  return cruces;
}

function ordenarTablaGrupo(tabla: FilaGrupoLibertadores[]): FilaGrupoLibertadores[] {
  return [...tabla].sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.dg !== a.dg) return b.dg - a.dg;
    return b.gf - a.gf;
  });
}

/**
 * Arma la Copa Libertadores de la temporada con los 6 clubes argentinos clasificados
 * + los 26 clubes sudamericanos (8 grupos de 4, evitando argentinos en el mismo grupo).
 */
export function iniciarCopaLibertadores(params: {
  clubes: Club[];
  clasificadosArgIds: string[];
  clubUsuarioId: string;
  temporada: number;
}): EstadoLibertadores {
  const { clubes, clasificadosArgIds, clubUsuarioId, temporada } = params;
  const mapaClubes = new Map(clubes.map((c) => [c.id, c]));

  const equiposMap: Record<string, EquipoLibertadores> = {};
  const argentinos: EquipoLibertadores[] = [];

  for (const id of clasificadosArgIds.slice(0, 6)) {
    const c = mapaClubes.get(id);
    if (!c) continue;
    const eq: EquipoLibertadores = {
      id: c.id,
      nombre: c.nombre,
      sigla: c.sigla,
      pais: 'ARG',
      colorPrimario: c.colorPrimario,
      colorSecundario: c.colorSecundario,
      patronEscudo: c.patronEscudo,
      escudoUrl: c.escudoUrl,
      valoracion: c.valoracionGeneral,
      esArgentino: true,
    };
    equiposMap[eq.id] = eq;
    argentinos.push(eq);
  }

  const sudamericanos = mezclar(CLUBES_SUDAMERICA_LIBERTADORES);
  for (const s of sudamericanos) {
    equiposMap[s.id] = s;
  }

  // Armar 8 grupos de 4: repartir los 6 argentinos en grupos distintos (A..F) + completar con sudamericanos
  const argMezclados = mezclar(argentinos);
  const buckets: string[][] = Array.from({ length: 8 }, () => []);
  argMezclados.forEach((arg, idx) => {
    buckets[idx % 8].push(arg.id);
  });

  // Ordenar sudamericanos en bombos por nivel para grupos equilibrados
  const sudOrdenados = [...sudamericanos].sort((a, b) => b.valoracion - a.valoracion);
  const bombo1 = mezclar(sudOrdenados.slice(0, 8));
  const bombo2 = mezclar(sudOrdenados.slice(8, 17));
  const bombo3 = mezclar(sudOrdenados.slice(17));
  const colaSud = [...bombo1, ...bombo2, ...bombo3];

  for (const s of colaSud) {
    const grupoConLugar = buckets.find((b) => b.length < 4);
    if (grupoConLugar) grupoConLugar.push(s.id);
  }

  const grupos: GrupoLibertadores[] = LETRAS_GRUPOS.map((letra, idx) => {
    const ids = buckets[idx];
    return {
      letra,
      equiposIds: ids,
      tabla: ids.map((equipoId) => ({
        equipoId,
        pj: 0,
        g: 0,
        e: 0,
        p: 0,
        gf: 0,
        gc: 0,
        dg: 0,
        pts: 0,
      })),
    };
  });

  const crucesFecha1 = crearCrucesFechaGrupos(grupos, 1);
  const cruceUsuario =
    crucesFecha1.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ??
    null;
  const usuarioParticipa = clasificadosArgIds.includes(clubUsuarioId);

  return {
    temporada,
    fase: 'GRUPOS',
    etiquetaFase: etiquetaFaseLibertadores('GRUPOS', 1),
    fechaGruposActual: 1,
    jornadasJugadas: 0,
    equipos: equiposMap,
    grupos,
    crucesActuales: crucesFecha1,
    cruceUsuario,
    usuarioParticipa,
    usuarioEliminado: !usuarioParticipa,
    historial: [],
  };
}

function simularPartidoLibertadores(params: {
  local: EquipoLibertadores;
  visitante: EquipoLibertadores;
  etiqueta: string;
  esMataMata: boolean;
  esNeutral: boolean;
  clubUsuarioId?: string;
  tacticaUsuario?: ConfigTactica;
  bonusFinalUsuario?: number;
}): { resultado: ResultadoCruceEliminatorio; partido: Partido } {
  const {
    local,
    visitante,
    etiqueta,
    esMataMata,
    esNeutral,
    clubUsuarioId,
    tacticaUsuario,
    bonusFinalUsuario = 0,
  } = params;

  const localEsUser = local.id === clubUsuarioId;
  const visEsUser = visitante.id === clubUsuarioId;

  let fLocal = local.valoracion + (esNeutral ? 0 : 0.25);
  let fVis = visitante.valoracion;

  if (localEsUser && tacticaUsuario) {
    if (tacticaUsuario.entrenamiento === 'INTENSIDAD_FISICA') fLocal += 0.2;
    if (
      tacticaUsuario.entrenamiento === 'TACTICA_OFENSIVA' ||
      tacticaUsuario.entrenamiento === 'TACTICA_DEFENSIVA'
    ) {
      fLocal += 0.15;
    }
    if (bonusFinalUsuario > 0) fLocal += bonusFinalUsuario;
  }
  if (visEsUser && tacticaUsuario) {
    if (tacticaUsuario.entrenamiento === 'INTENSIDAD_FISICA') fVis += 0.2;
    if (
      tacticaUsuario.entrenamiento === 'TACTICA_OFENSIVA' ||
      tacticaUsuario.entrenamiento === 'TACTICA_DEFENSIVA'
    ) {
      fVis += 0.15;
    }
    if (bonusFinalUsuario > 0) fVis += bonusFinalUsuario;
  }

  const diff = fLocal - fVis;
  const espLocal = Math.max(0.25, Math.min(3.3, 1.2 + diff * 0.58));
  const espVis = Math.max(0.25, Math.min(3.3, 1.05 - diff * 0.58));

  const gl = poisson(espLocal);
  const gv = poisson(espVis);

  let penalesLocal: number | undefined;
  let penalesVisitante: number | undefined;
  let ganadorId = gl > gv ? local.id : gv > gl ? visitante.id : '';

  if (esMataMata && gl === gv) {
    const pen = definirPenales();
    penalesLocal = pen.pl;
    penalesVisitante = pen.pv;
    ganadorId = pen.pl > pen.pv ? local.id : visitante.id;
  }

  const resultado: ResultadoCruceEliminatorio = {
    ronda: etiqueta,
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

  const partido: Partido = {
    id: `LIB_${etiqueta.replace(/\s+/g, '_')}_${local.id}_${visitante.id}`,
    fecha: 99,
    categoria: 'PRIMERA',
    torneo: 'REGULAR',
    etiquetaInstancia: `Libertadores • ${etiqueta}`,
    localId: local.id,
    visitanteId: visitante.id,
    golesLocal: gl,
    golesVisitante: gv,
    penalesLocal,
    penalesVisitante,
    jugado: true,
  };

  return { resultado, partido };
}

/**
 * Avanza 1 jornada de Copa Libertadores (una fecha de Fase de Grupos o una ronda de Mata-Mata).
 */
export function avanzarJornadaLibertadores(params: {
  lib: EstadoLibertadores;
  clubes: Club[];
  clubUsuarioId: string;
  tacticaUsuario?: ConfigTactica;
  bonusFinalUsuario?: number;
}): {
  nuevaLib: EstadoLibertadores;
  clubesActualizados: Club[];
  resumenUsuario: ResumenFechaUsuario | null;
  usuarioSalioCampeonLib: boolean;
} {
  const { lib, clubes, clubUsuarioId, tacticaUsuario, bonusFinalUsuario = 0 } = params;
  if (lib.fase === 'TERMINADA') {
    return {
      nuevaLib: lib,
      clubesActualizados: clubes,
      resumenUsuario: null,
      usuarioSalioCampeonLib: false,
    };
  }

  const clubesClon = clubes.map((c) => c.clonar());
  const mapaClubes = new Map(clubesClon.map((c) => [c.id, c]));

  // Actualizar valoraciones en vivo de los clubes argentinos dentro del mapa de Libertadores
  const equiposAct: Record<string, EquipoLibertadores> = { ...lib.equipos };
  for (const eq of Object.values(equiposAct)) {
    if (eq.esArgentino) {
      const c = mapaClubes.get(eq.id);
      if (c) equiposAct[eq.id] = { ...eq, valoracion: c.valoracionGeneral };
    }
  }

  let resumenUsuario: ResumenFechaUsuario | null = null;
  const resultadosRonda: ResultadoCruceEliminatorio[] = [];

  if (lib.fase === 'GRUPOS') {
    const gruposNuevos: GrupoLibertadores[] = lib.grupos.map((g) => ({
      ...g,
      tabla: g.tabla.map((f) => ({ ...f })),
    }));
    const mapaFila = new Map<string, FilaGrupoLibertadores>();
    gruposNuevos.forEach((g) => g.tabla.forEach((f) => mapaFila.set(f.equipoId, f)));

    for (const cruce of lib.crucesActuales) {
      const loc = equiposAct[cruce.localId];
      const vis = equiposAct[cruce.visitanteId];
      if (!loc || !vis) continue;

      const { resultado, partido } = simularPartidoLibertadores({
        local: loc,
        visitante: vis,
        etiqueta: cruce.etiqueta ?? `Grupos F${lib.fechaGruposActual}`,
        esMataMata: false,
        esNeutral: false,
        clubUsuarioId,
        tacticaUsuario,
      });
      resultadosRonda.push(resultado);

      const fLoc = mapaFila.get(loc.id);
      const fVis = mapaFila.get(vis.id);
      if (fLoc && fVis) {
        fLoc.pj++;
        fVis.pj++;
        fLoc.gf += resultado.golesLocal;
        fLoc.gc += resultado.golesVisitante;
        fLoc.dg = fLoc.gf - fLoc.gc;
        fVis.gf += resultado.golesVisitante;
        fVis.gc += resultado.golesLocal;
        fVis.dg = fVis.gf - fVis.gc;
        if (resultado.golesLocal > resultado.golesVisitante) {
          fLoc.g++;
          fLoc.pts += 3;
          fVis.p++;
        } else if (resultado.golesLocal < resultado.golesVisitante) {
          fVis.g++;
          fVis.pts += 3;
          fLoc.p++;
        } else {
          fLoc.e++;
          fLoc.pts += 1;
          fVis.e++;
          fVis.pts += 1;
        }
      }

      if (loc.id === clubUsuarioId || vis.id === clubUsuarioId) {
        const esLocal = loc.id === clubUsuarioId;
        const clubUser = mapaClubes.get(clubUsuarioId);
        const rival = esLocal ? vis : loc;
        if (clubUser) {
          if (tacticaUsuario) {
            const setTit = new Set(tacticaUsuario.titularesIds);
            clubUser.plantel.forEach((j) => {
              if (j.noDisponible) return;
              if (setTit.has(j.id)) j.ajustarEnergia(-8);
              else j.ajustarEnergia(10);
            });
          }
          const gf = esLocal ? resultado.golesLocal : resultado.golesVisitante;
          const gc = esLocal ? resultado.golesVisitante : resultado.golesLocal;
          const premio =
            gf > gc
              ? PREMIOS_LIBERTADORES.VICTORIA_GRUPO
              : gf === gc
                ? PREMIOS_LIBERTADORES.EMPATE_GRUPO
                : 0;
          const presuAnt = clubUser.presupuestoFichajes;
          clubUser.presupuestoFichajes += premio;

          resumenUsuario = {
            fecha: 99,
            partido,
            esLocal,
            rivalId: rival.id,
            rivalNombre: `${rival.nombre} (${rival.pais})`,
            eventosMedicos: [],
            balance: {
              esLocal,
              recaudacionEntradas: premio,
              espectadoresEstimados: esLocal ? Math.round(clubUser.capacidadEstadio * 0.96) : 35_000,
              operativoPolicial: 0,
              costoViaje: 0,
              masaSalarial: 0,
              saldoNeto: premio,
              presupuestoAnterior: presuAnt,
              presupuestoNuevo: clubUser.presupuestoFichajes,
            },
            progresiones: [],
          };
        }
      }
    }

    const gruposOrdenados = gruposNuevos.map((g) => ({
      ...g,
      tabla: ordenarTablaGrupo(g.tabla),
    }));
    const historialNuevo = [...lib.historial, ...resultadosRonda];

    if (lib.fechaGruposActual < 6) {
      const proxFecha = lib.fechaGruposActual + 1;
      const proxCruces = crearCrucesFechaGrupos(gruposOrdenados, proxFecha);
      const cruceUser =
        proxCruces.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ??
        null;
      return {
        nuevaLib: {
          ...lib,
          equipos: equiposAct,
          grupos: gruposOrdenados,
          fechaGruposActual: proxFecha,
          etiquetaFase: etiquetaFaseLibertadores('GRUPOS', proxFecha),
          jornadasJugadas: lib.jornadasJugadas + 1,
          crucesActuales: proxCruces,
          cruceUsuario: cruceUser,
          historial: historialNuevo,
        },
        clubesActualizados: clubesClon,
        resumenUsuario,
        usuarioSalioCampeonLib: false,
      };
    }

    // Terminó la Fase de Grupos -> Armar OCTAVOS DE FINAL (Ida: el 2° arranca de local, el 1° define en casa la Vuelta!)
    const crucesOctavosIda: CruceEliminatorio[] = [];
    for (let i = 0; i < 8; i += 2) {
      const g1 = gruposOrdenados[i];
      const g2 = gruposOrdenados[i + 1];
      if (g1.tabla[0] && g2.tabla[1]) {
        crucesOctavosIda.push({
          localId: g2.tabla[1].equipoId,
          visitanteId: g1.tabla[0].equipoId,
          etiqueta: 'Octavos de Final (Ida)',
        });
      }
      if (g2.tabla[0] && g1.tabla[1]) {
        crucesOctavosIda.push({
          localId: g1.tabla[1].equipoId,
          visitanteId: g2.tabla[0].equipoId,
          etiqueta: 'Octavos de Final (Ida)',
        });
      }
    }

    const cruceUserOct =
      crucesOctavosIda.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ??
      null;

    return {
      nuevaLib: {
        ...lib,
        equipos: equiposAct,
        grupos: gruposOrdenados,
        fase: 'OCTAVOS',
        esVuelta: false,
        resultadosIda: {},
        etiquetaFase: etiquetaFaseLibertadores('OCTAVOS', 1, false),
        jornadasJugadas: lib.jornadasJugadas + 1,
        crucesActuales: crucesOctavosIda,
        cruceUsuario: cruceUserOct,
        usuarioEliminado: cruceUserOct === null,
        historial: historialNuevo,
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
      usuarioSalioCampeonLib: false,
    };
  }

  // ==================== MATA-MATA: OCTAVOS / CUARTOS / SEMIS (IDA Y VUELTA) + FINAL (PARTIDO ÚNICO) ====================
  const esFinal = lib.fase === 'FINAL';
  const esVuelta = Boolean(lib.esVuelta);

  // CASO 1: PARTIDO DE IDA (en Octavos, Cuartos o Semifinales) -> Nadie queda eliminado todavía!
  if (!esFinal && !esVuelta) {
    const nuevosResultadosIda: Record<
      string,
      { localId: string; visitanteId: string; golesLocal: number; golesVisitante: number }
    > = {};
    const crucesVuelta: CruceEliminatorio[] = [];
    const etiquetaIda = etiquetaFaseLibertadores(lib.fase, 1, false);
    const etiquetaVueltaBase = etiquetaFaseLibertadores(lib.fase, 1, true);

    for (const cruce of lib.crucesActuales) {
      const loc = equiposAct[cruce.localId];
      const vis = equiposAct[cruce.visitanteId];
      if (!loc || !vis) continue;

      const { resultado, partido } = simularPartidoLibertadores({
        local: loc,
        visitante: vis,
        etiqueta: etiquetaIda,
        esMataMata: false, // En la Ida puede empatar y no hay penales
        esNeutral: false,
        clubUsuarioId,
        tacticaUsuario,
      });
      resultadosRonda.push(resultado);

      // Guardamos el resultado de la Ida indexado por la pareja invertida (localVuelta__visVuelta)
      const claveVuelta = `${vis.id}__${loc.id}`;
      nuevosResultadosIda[claveVuelta] = {
        localId: loc.id,
        visitanteId: vis.id,
        golesLocal: resultado.golesLocal,
        golesVisitante: resultado.golesVisitante,
      };

      crucesVuelta.push({
        localId: vis.id,
        visitanteId: loc.id,
        etiqueta: `${etiquetaVueltaBase} • Ida: ${resultado.golesVisitante}-${resultado.golesLocal}`,
      });

      if (loc.id === clubUsuarioId || vis.id === clubUsuarioId) {
        const esLocal = loc.id === clubUsuarioId;
        const clubUser = mapaClubes.get(clubUsuarioId);
        const rival = esLocal ? vis : loc;
        if (clubUser) {
          if (tacticaUsuario) {
            const setTit = new Set(tacticaUsuario.titularesIds);
            clubUser.plantel.forEach((j) => {
              if (j.noDisponible) return;
              if (setTit.has(j.id)) j.ajustarEnergia(-8);
              else j.ajustarEnergia(10);
            });
          }
          const presuAnt = clubUser.presupuestoFichajes;
          // Premio por localía / participación en partido de Ida
          const premioIda = esLocal ? 120_000 : 0;
          clubUser.presupuestoFichajes += premioIda;

          resumenUsuario = {
            fecha: 99,
            partido,
            esLocal,
            rivalId: rival.id,
            rivalNombre: `${rival.nombre} (${rival.pais})`,
            eventosMedicos: [],
            balance: {
              esLocal,
              recaudacionEntradas: premioIda,
              espectadoresEstimados: esLocal ? Math.round(clubUser.capacidadEstadio * 0.98) : 45_000,
              operativoPolicial: 0,
              costoViaje: 0,
              masaSalarial: 0,
              saldoNeto: premioIda,
              presupuestoAnterior: presuAnt,
              presupuestoNuevo: clubUser.presupuestoFichajes,
            },
            progresiones: [],
          };
        }
      }
    }

    const cruceUserVuelta =
      crucesVuelta.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ??
      null;

    return {
      nuevaLib: {
        ...lib,
        equipos: equiposAct,
        esVuelta: true,
        resultadosIda: nuevosResultadosIda,
        etiquetaFase: etiquetaVueltaBase,
        jornadasJugadas: lib.jornadasJugadas + 1,
        crucesActuales: crucesVuelta,
        cruceUsuario: cruceUserVuelta,
        usuarioEliminado: cruceUserVuelta === null,
        historial: [...lib.historial, ...resultadosRonda],
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
      usuarioSalioCampeonLib: false,
    };
  }

  // CASO 2: PARTIDO DE VUELTA (global + penales si empata el global) O GRAN FINAL (partido único)
  const ganadores: string[] = [];
  const premioRonda =
    lib.fase === 'OCTAVOS'
      ? PREMIOS_LIBERTADORES.OCTAVOS
      : lib.fase === 'CUARTOS'
        ? PREMIOS_LIBERTADORES.CUARTOS
        : lib.fase === 'SEMIS'
          ? PREMIOS_LIBERTADORES.SEMIS
          : PREMIOS_LIBERTADORES.FINAL;

  for (const cruce of lib.crucesActuales) {
    const loc = equiposAct[cruce.localId];
    const vis = equiposAct[cruce.visitanteId];
    if (!loc || !vis) continue;

    const claveVuelta = `${loc.id}__${vis.id}`;
    const ida = !esFinal ? lib.resultadosIda?.[claveVuelta] : undefined;

    const { resultado, partido } = simularPartidoLibertadores({
      local: loc,
      visitante: vis,
      etiqueta: esFinal ? etiquetaFaseLibertadores('FINAL') : etiquetaFaseLibertadores(lib.fase, 1, true),
      esMataMata: esFinal, // Si es Vuelta de ida/vuelta, calculamos global abajo
      esNeutral: esFinal,
      clubUsuarioId,
      tacticaUsuario,
      bonusFinalUsuario: esFinal ? bonusFinalUsuario : 0,
    });

    // Si es partido de Vuelta, definir por MARCADOR GLOBAL (+ penales si el global empata)
    if (!esFinal && ida) {
      // En la Ida: vis fue local (ida.golesLocal) y loc fue visitante (ida.golesVisitante)
      const globalLoc = resultado.golesLocal + ida.golesVisitante;
      const globalVis = resultado.golesVisitante + ida.golesLocal;
      if (globalLoc > globalVis) {
        resultado.ganadorId = loc.id;
      } else if (globalVis > globalLoc) {
        resultado.ganadorId = vis.id;
      } else {
        const pen = definirPenales();
        resultado.penalesLocal = pen.pl;
        resultado.penalesVisitante = pen.pv;
        partido.penalesLocal = pen.pl;
        partido.penalesVisitante = pen.pv;
        resultado.ganadorId = pen.pl > pen.pv ? loc.id : vis.id;
      }
      resultado.ronda = `${etiquetaFaseLibertadores(lib.fase, 1, true)} (Global ${globalLoc}-${globalVis})`;
      partido.etiquetaInstancia = `Libertadores • ${resultado.ronda}`;
    }

    resultadosRonda.push(resultado);
    ganadores.push(resultado.ganadorId);

    if (loc.id === clubUsuarioId || vis.id === clubUsuarioId) {
      const esLocal = loc.id === clubUsuarioId;
      const clubUser = mapaClubes.get(clubUsuarioId);
      const rival = esLocal ? vis : loc;
      const gano = resultado.ganadorId === clubUsuarioId;
      if (clubUser) {
        if (tacticaUsuario) {
          const setTit = new Set(tacticaUsuario.titularesIds);
          clubUser.plantel.forEach((j) => {
            if (j.noDisponible) return;
            if (setTit.has(j.id)) j.ajustarEnergia(-8);
            else j.ajustarEnergia(10);
          });
        }
        const premio = gano ? premioRonda : 0;
        const presuAnt = clubUser.presupuestoFichajes;
        clubUser.presupuestoFichajes += premio;

        resumenUsuario = {
          fecha: 99,
          partido,
          esLocal,
          rivalId: rival.id,
          rivalNombre: `${rival.nombre} (${rival.pais})`,
          eventosMedicos: [],
          balance: {
            esLocal: true,
            recaudacionEntradas: premio,
            espectadoresEstimados: 55_000,
            operativoPolicial: 0,
            costoViaje: 0,
            masaSalarial: 0,
            saldoNeto: premio,
            presupuestoAnterior: presuAnt,
            presupuestoNuevo: clubUser.presupuestoFichajes,
          },
          progresiones: [],
        };
      }
    }
  }

  const historialNuevo = [...lib.historial, ...resultadosRonda];

  if (esFinal || ganadores.length <= 1) {
    const campeonId = ganadores[0];
    const campeonNombre = campeonId ? equiposAct[campeonId]?.nombre : undefined;
    return {
      nuevaLib: {
        ...lib,
        equipos: equiposAct,
        fase: 'TERMINADA',
        esVuelta: false,
        resultadosIda: undefined,
        etiquetaFase: etiquetaFaseLibertadores('TERMINADA'),
        jornadasJugadas: lib.jornadasJugadas + 1,
        crucesActuales: [],
        cruceUsuario: null,
        usuarioEliminado: campeonId !== clubUsuarioId,
        campeonId,
        campeonNombre,
        historial: historialNuevo,
      },
      clubesActualizados: clubesClon,
      resumenUsuario,
      usuarioSalioCampeonLib: campeonId === clubUsuarioId,
    };
  }

  const proxFase: FaseLibertadores =
    lib.fase === 'OCTAVOS' ? 'CUARTOS' : lib.fase === 'CUARTOS' ? 'SEMIS' : 'FINAL';
  const etiquetaProx = etiquetaFaseLibertadores(proxFase, 1, false);
  const proxCruces: CruceEliminatorio[] = [];
  for (let i = 0; i + 1 < ganadores.length; i += 2) {
    proxCruces.push({
      localId: ganadores[i],
      visitanteId: ganadores[i + 1],
      etiqueta: etiquetaProx,
    });
  }
  const cruceUserProx =
    proxCruces.find((c) => c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId) ?? null;

  return {
    nuevaLib: {
      ...lib,
      equipos: equiposAct,
      fase: proxFase,
      esVuelta: false,
      resultadosIda: {},
      etiquetaFase: etiquetaProx,
      jornadasJugadas: lib.jornadasJugadas + 1,
      crucesActuales: proxCruces,
      cruceUsuario: cruceUserProx,
      usuarioEliminado: cruceUserProx === null,
      historial: historialNuevo,
    },
    clubesActualizados: clubesClon,
    resumenUsuario,
    usuarioSalioCampeonLib: false,
  };
}

export function completarLibertadoresSiPendiente(
  lib: EstadoLibertadores | null,
  clubes: Club[],
  clubUsuarioId: string
): EstadoLibertadores | null {
  if (!lib) return null;
  let actual = lib;
  let guard = 0;
  while (actual.fase !== 'TERMINADA' && guard < 18) {
    const res = avanzarJornadaLibertadores({
      lib: actual,
      clubes,
      clubUsuarioId,
    });
    actual = res.nuevaLib;
    guard++;
  }
  return actual;
}
