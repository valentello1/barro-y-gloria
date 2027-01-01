import type { Categoria, ZonaLiga } from '../models';

export interface ConfigLiga {
  id: Categoria;
  nombre: string;
  nombreCorto: string;
  zonas: ZonaLiga[];
  formatoResumen: string;
  formatoAscensos: string;
  leyendaZonas: { color: string; texto: string }[];
  maxScoutingFiltros: number;
}

export const CATEGORIAS_ORDEN: Categoria[] = [
  'PRIMERA',
  'B_NACIONAL',
  'B_METRO',
  'FEDERAL_A',
];

export const CONFIG_LIGAS: Record<Categoria, ConfigLiga> = {
  PRIMERA: {
    id: 'PRIMERA',
    nombre: 'Liga Profesional Argentina',
    nombreCorto: 'Primera División',
    zonas: ['A', 'B'],
    formatoResumen: '2 Zonas (A y B) • Apertura y Clausura + Fecha de Clásicos por ronda',
    formatoAscensos:
      'Top 8 de cada zona clasifican a Playoffs de Apertura y Clausura. Últimos descienden a Primera Nacional.',
    leyendaZonas: [
      { color: 'bg-amber-400', texto: '1° a 8° Playoffs (Octavos)' },
      { color: 'bg-rose-500', texto: 'Último: Zona de Descenso' },
    ],
    maxScoutingFiltros: 3,
  },
  B_NACIONAL: {
    id: 'B_NACIONAL',
    nombre: 'Primera Nacional (B Nacional)',
    nombreCorto: 'Primera Nacional',
    zonas: ['A', 'B'],
    formatoResumen: '2 Zonas (A y B) • Ida y vuelta en cada zona + Final y Reducido',
    formatoAscensos:
      '1° de Zona A vs 1° de Zona B juegan la Final por el 1° Ascenso. Del 2° al 8° de cada zona clasifican al Reducido por el 2° Ascenso.',
    leyendaZonas: [
      { color: 'bg-emerald-500', texto: '1° Final por el 1° Ascenso' },
      { color: 'bg-sky-400', texto: '2° a 8° Torneo Reducido' },
      { color: 'bg-rose-500', texto: 'Último: Descenso' },
    ],
    maxScoutingFiltros: 2,
  },
  B_METRO: {
    id: 'B_METRO',
    nombre: 'Primera B Metropolitana',
    nombreCorto: 'B Metropolitana',
    zonas: ['UNICA'],
    formatoResumen: 'Tabla Única • Torneo Apertura + Clausura + Reducido',
    formatoAscensos:
      'Campeón de Apertura vs Campeón de Clausura juegan Final por el 1° Ascenso a la B Nacional. Puestos 2° a 7° juegan Reducido por el 2° ascenso.',
    leyendaZonas: [
      { color: 'bg-emerald-500', texto: '1° Campeón / Final Ascenso' },
      { color: 'bg-sky-400', texto: '2° a 7° Torneo Reducido' },
      { color: 'bg-rose-500', texto: 'Último: Descenso a Primera C' },
    ],
    maxScoutingFiltros: 1,
  },
  FEDERAL_A: {
    id: 'FEDERAL_A',
    nombre: 'Torneo Federal A',
    nombreCorto: 'Federal A',
    zonas: ['1', '2', '3', '4'],
    formatoResumen: '4 Zonas Regionales (1 a 4) • Fase Regular + Zona Campeonato y Reválida',
    formatoAscensos:
      'Los 4 mejores de cada zona pasan a Zona Campeonato por el 1° Ascenso a la B Nacional. El resto juega Reválida por el 2° Ascenso y permanencia.',
    leyendaZonas: [
      { color: 'bg-emerald-500', texto: '1° a 4° Zona Campeonato' },
      { color: 'bg-sky-400', texto: '5° a 8° Fase Reválida' },
      { color: 'bg-rose-500', texto: 'Último: Zona de Descenso' },
    ],
    maxScoutingFiltros: 1,
  },
};

export function etiquetaZona(zona: ZonaLiga): string {
  if (zona === 'UNICA') return 'Tabla Única';
  return `Zona ${zona}`;
}

export function nombreCategoria(cat: Categoria): string {
  return CONFIG_LIGAS[cat].nombreCorto;
}

/**
 * Distribución regional oficial del Torneo Federal A (4 Zonas de 10 equipos):
 * - Zona 1: Litoral / Norte Bonaerense / Santa Fe / Entre Ríos / Este de Córdoba
 * - Zona 2: Norte (NEA / NOA) + complemento
 * - Zona 3: Cuyo / Córdoba / La Pampa / Patagonia Norte
 * - Zona 4: Costa Atlántica / Sur Bonaerense / Patagonia Sur
 */
export const ZONAS_REGIONALES_FEDERAL_A: Record<string, ZonaLiga> = {
  // Zona 1 (10)
  '9-de-julio-rafaela': '1',
  'defensores-de-belgrano-vr': '1',
  'douglas-haig': '1',
  'el-linqueno': '1',
  'gimnasia-concepcion': '1',
  'independiente-de-chivilcoy': '1',
  'sportivo-belgrano': '1',
  'sportivo-las-parejas': '1',
  'union-sunchales': '1',
  'def-de-pronunciamiento': '1',

  // Zona 2 (10)
  'boca-unidos': '2',
  'juventud-antoniana': '2',
  'san-martin-formosa': '2',
  'sarmiento-de-la-banda': '2',
  'sarmiento-resistencia': '2',
  'sol-de-america': '2',
  'crucero-del-norte': '2',
  'central-norte': '2',
  'ciudad-de-bolivar': '2',
  'deportivo-camioneros': '2',

  // Zona 3 (10)
  'argentino-monte-maiz': '3',
  'atenas': '3',
  'cipolletti': '3',
  'deportivo-rincon': '3',
  'huracan-las-heras': '3',
  'juventud-unida-univ': '3',
  'san-martin-mendoza': '3',
  'gutierrez': '3',
  'estudiantes-s-l': '3',
  'ferro-carril-oeste-lp': '3',

  // Zona 4 (10)
  'alvarado': '4',
  'circulo-deportivo': '4',
  'germinal-de-rawson': '4',
  'guillermo-brown': '4',
  'kimberley-mar-del-plata': '4',
  'olimpo-bahia-blanca': '4',
  'santamarina': '4',
  'sol-de-mayo': '4',
  'villa-mitre': '4',
  'sansinena': '4',
};

/**
 * Asigna las 4 zonas regionales a los clubes del Federal A manteniendo el equilibrio
 * (máximo 10 por zona cuando hay 40 clubes). Los clubes con región conocida van a su
 * zona fija; los recién descendidos de B Nacional o ascendidos de la bolsa Regional
 * completan las zonas con menos equipos.
 */
export function asignarZonasRegionalesFederalA<T extends { id: string; zona?: ZonaLiga }>(
  equipos: T[]
): void {
  const zonas: ZonaLiga[] = ['1', '2', '3', '4'];
  const cupoMax = Math.ceil(equipos.length / 4);
  const conteo: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0 };
  const sinAsignar: T[] = [];

  for (const club of equipos) {
    const zonaPref = ZONAS_REGIONALES_FEDERAL_A[club.id];
    if (zonaPref && conteo[zonaPref] < cupoMax) {
      club.zona = zonaPref;
      conteo[zonaPref]++;
    } else {
      sinAsignar.push(club);
    }
  }

  for (const club of sinAsignar) {
    // Ubicar en la zona con menor cantidad de equipos
    const zonaMenor = zonas.reduce((best, z) => (conteo[z] < conteo[best] ? z : best), '1');
    club.zona = zonaMenor;
    conteo[zonaMenor]++;
  }
}

/**
 * Clásicos reales del fútbol argentino ordenados por prioridad histórica.
 * Si dos clubes coinciden en la misma categoría (por ejemplo tras un ascenso como Colón-Unión,
 * San Martín Tucumán-Atlético Tucumán, Godoy Cruz-Independiente Rivadavia, Aldosivi-Alvarado, etc.),
 * se vinculan automáticamente como rivales clásicos.
 */
export const CLASICOS_ARGENTINOS_PRIORITARIOS: [string, string][] = [
  // Clásicos históricos principales (prioridad máxima si coinciden en categoría)
  ['river', 'boca'],
  ['racing', 'independiente'],
  ['san-lorenzo', 'huracan'],
  ['estudiantes', 'gimnasia-lp'],
  ['rosario-central', 'newells'],
  ['talleres', 'belgrano'],
  ['colon', 'union'],
  ['san-martin-tuc', 'atletico-tuc'],
  ['independ-rivadavia', 'gimnasia-mza'],
  ['independ-rivadavia', 'godoy-cruz'],
  ['aldosivi', 'alvarado'],
  ['lanus', 'banfield'],
  ['chacarita', 'atlanta'],
  ['nueva-chicago', 'all-boys'],
  ['almirante-brown', 'deportivo-moron'],
  ['instituto-cordoba', 'racing-cordoba'],
  ['quilmes', 'temperley'],
  ['ferro', 'almagro'],
  ['san-martin-s-j', 'godoy-cruz'],
  // Emparejamientos secundarios / interzonales de Primera y Ascenso
  ['velez', 'platense'],
  ['instituto-cordoba', 'estudiantes-de-rio-cuarto'],
  ['tigre', 'defensa'],
  ['argentinos', 'barracas'],
  ['union', 'atletico-tuc'],
  ['sarmiento', 'aldosivi'],
  ['central-cordoba-de-santiago', 'riestra'],
  ['san-martin-tuc', 'gimnasia-y-tiro'],
  ['atletico-mitre', 'club-atletico-guemes'],
  ['defensores-de-belgrano', 'ca-estudiantes'],
  ['los-andes', 'san-miguel'],
  ['colon', 'patronato'],
  ['racing-cordoba', 'deportivo-maipu'],
  ['deportivo-madryn', 'tristan-suarez'],
  ['brown-de-adrogue', 'arsenal-sarandi'],
  ['talleres-remedios', 'dock-sud'],
  ['deportivo-laferrere', 'deportivo-merlo'],
  ['excursionistas', 'comunicaciones'],
  ['villa-dalmine', 'flandria'],
  ['argentino-quilmes', 'villa-san-carlos'],
  ['olimpo-bahia-blanca', 'villa-mitre'],
  ['central-norte', 'juventud-antoniana'],
  ['huracan-las-heras', 'san-martin-mendoza'],
  ['estudiantes-s-l', 'juventud-unida-univ'],
  ['alvarado', 'kimberley-mar-del-plata'],
];

/**
 * Asigna zonas y rivales clásicos reales para las 4 categorías tanto al inicio de la partida
 * como al cambiar de temporada (después de ascensos y descensos):
 * - PRIMERA: 2 Zonas (A y B) ubicando cada par de clásicos en ZONAS OPUESTAS para la Fecha de Clásicos.
 * - B_NACIONAL: 2 Zonas (A y B) ubicando cada par de clásicos en la MISMA ZONA para que jueguen ida y vuelta.
 * - B_METRO: Zona única + clásicos mutuos.
 * - FEDERAL_A: 4 Zonas regionales oficiales (1..4) + clásicos mutuos.
 */
export function asignarZonasYClasicosTodasCategorias<
  T extends { id: string; categoria: Categoria; zona?: ZonaLiga; rivalClasicoId?: string }
>(clubes: T[]): void {
  const porCat: Record<Categoria, T[]> = {
    PRIMERA: [],
    B_NACIONAL: [],
    B_METRO: [],
    FEDERAL_A: [],
  };

  for (const c of clubes) {
    c.rivalClasicoId = undefined;
    porCat[c.categoria]?.push(c);
  }

  // 1. PRIMERA: Zonas opuestas (A vs B) para los clásicos que coincidan en Primera
  const mapaP = new Map(porCat.PRIMERA.map((c) => [c.id, c]));
  const asignadosP = new Set<string>();
  let countPA = 0;
  let countPB = 0;
  for (const [idA, idB] of CLASICOS_ARGENTINOS_PRIORITARIOS) {
    const cA = mapaP.get(idA);
    const cB = mapaP.get(idB);
    if (cA && cB && !asignadosP.has(cA.id) && !asignadosP.has(cB.id)) {
      cA.zona = 'A';
      cB.zona = 'B';
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
      asignadosP.add(cA.id);
      asignadosP.add(cB.id);
      countPA++;
      countPB++;
    }
  }
  for (const c of porCat.PRIMERA) {
    if (asignadosP.has(c.id)) continue;
    if (countPA <= countPB) {
      c.zona = 'A';
      countPA++;
    } else {
      c.zona = 'B';
      countPB++;
    }
  }

  // 2. B_NACIONAL: Misma zona para clásicos que coincidan en B Nacional
  const mapaBN = new Map(porCat.B_NACIONAL.map((c) => [c.id, c]));
  const asignadosBN = new Set<string>();
  let countBNA = 0;
  let countBNB = 0;
  for (const [idA, idB] of CLASICOS_ARGENTINOS_PRIORITARIOS) {
    const cA = mapaBN.get(idA);
    const cB = mapaBN.get(idB);
    if (cA && cB && !asignadosBN.has(cA.id) && !asignadosBN.has(cB.id)) {
      const z: ZonaLiga = countBNA <= countBNB ? 'A' : 'B';
      cA.zona = z;
      cB.zona = z;
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
      asignadosBN.add(cA.id);
      asignadosBN.add(cB.id);
      if (z === 'A') countBNA += 2;
      else countBNB += 2;
    }
  }
  for (const c of porCat.B_NACIONAL) {
    if (asignadosBN.has(c.id)) continue;
    if (countBNA <= countBNB) {
      c.zona = 'A';
      countBNA++;
    } else {
      c.zona = 'B';
      countBNB++;
    }
  }

  // 3. B_METRO: Zona única + clásicos mutuos
  const mapaBM = new Map(porCat.B_METRO.map((c) => [c.id, c]));
  const asignadosBM = new Set<string>();
  for (const [idA, idB] of CLASICOS_ARGENTINOS_PRIORITARIOS) {
    const cA = mapaBM.get(idA);
    const cB = mapaBM.get(idB);
    if (cA && cB && !asignadosBM.has(cA.id) && !asignadosBM.has(cB.id)) {
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
      asignadosBM.add(cA.id);
      asignadosBM.add(cB.id);
    }
  }
  porCat.B_METRO.forEach((c) => {
    c.zona = 'UNICA';
  });

  // 4. FEDERAL_A: 4 Zonas regionales oficiales (1..4) + clásicos regionales
  asignarZonasRegionalesFederalA(porCat.FEDERAL_A);
  const mapaFed = new Map(porCat.FEDERAL_A.map((c) => [c.id, c]));
  const asignadosFed = new Set<string>();
  for (const [idA, idB] of CLASICOS_ARGENTINOS_PRIORITARIOS) {
    const cA = mapaFed.get(idA);
    const cB = mapaFed.get(idB);
    if (cA && cB && !asignadosFed.has(cA.id) && !asignadosFed.has(cB.id)) {
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
      asignadosFed.add(cA.id);
      asignadosFed.add(cB.id);
    }
  }
}
