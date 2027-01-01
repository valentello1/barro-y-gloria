import { Club, Jugador, type Categoria, type ClubData, type JugadorData, type ObjetivoClub, type PatronEscudo, type Posicion, type ZonaLiga } from '../models';
import apiSnapshotRaw from './apiSnapshot.json';

/**
 * Formato Snapshot JSON-ready.
 * En futuras fases se puede reemplazar la carga local por un fetch('/api/snapshot.json').
 */
export interface DatabaseSnapshot {
  version: string;
  temporada: number;
  clubes: ClubData[];
}

interface ClubSeed {
  id: string;
  nombre: string;
  sigla: string;
  colorPrimario: string;
  colorSecundario: string;
  patronEscudo: PatronEscudo;
  categoria: Categoria;
  popularidad: number;
  capacidadEstadio: number;
  presupuestoFichajes: number;
  margenSalarialExtra: number; // Margen salarial semanal libre inicial sobre la masa del plantel
  objetivo: ObjetivoClub;
  nivelBase: number; // Valoración media objetivo del plantel
}

const NOMBRES_ARG = [
  'Agustín', 'Lucas', 'Matías', 'Nicolás', 'Facundo', 'Lautaro', 'Tomás', 'Ignacio',
  'Gonzalo', 'Sebastián', 'Federico', 'Ezequiel', 'Julián', 'Ramiro', 'Nahuel', 'Rodrigo',
  'Franco', 'Leandro', 'Cristian', 'Damián', 'Martín', 'Juan Cruz', 'Santiago', 'Braian',
  'Axel', 'Enzo', 'Alan', 'Kevin', 'Gastón', 'Maximiliano', 'Diego', 'Pablo',
  'Mariano', 'Alexis', 'Luciano', 'Emiliano', 'Valentín', 'Joaquín', 'Benjamín', 'Bruno',
  'Esteban', 'Marcos', 'Hernán', 'Claudio', 'Mauro', 'Gabriel', 'Iván', 'Milton',
];

const APELLIDOS_ARG = [
  'Fernández', 'González', 'Rodríguez', 'López', 'Martínez', 'García', 'Pérez', 'Sánchez',
  'Romero', 'Sosa', 'Torres', 'Álvarez', 'Ruiz', 'Ramírez', 'Flores', 'Acosta',
  'Medina', 'Benítez', 'Herrera', 'Gómez', 'Díaz', 'Castro', 'Molina', 'Suárez',
  'Morales', 'Ortega', 'Delgado', 'Rojas', 'Silva', 'Cabrera', 'Vega', 'Pereyra',
  'Domínguez', 'Giménez', 'Vázquez', 'Navarro', 'Ríos', 'Godoy', 'Arias', 'Ponce',
  'Ledesma', 'Ferreyra', 'Paz', 'Bustos', 'Correa', 'Quinteros', 'Maidana', 'Villarreal',
  'Mansilla', 'Ibarra', 'Cáceres', 'Ojeda', 'Cardozo', 'Almada', 'Galeano', 'Soria',
];

// Distribución fija de 16 jugadores por club: 2 ARQ, 5 DEF, 5 MED, 4 DEL
const PLANTEL_POSICIONES: Posicion[] = [
  'ARQ', 'ARQ',
  'DEF', 'DEF', 'DEF', 'DEF', 'DEF',
  'MED', 'MED', 'MED', 'MED', 'MED',
  'DEL', 'DEL', 'DEL', 'DEL',
];

// Generador pseudoaleatorio determinístico (Mulberry32) para snapshot consistente
function crearRng(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generarPlantel(seed: ClubSeed): JugadorData[] {
  const rng = crearRng(hashString(seed.id + '_2026'));
  const minVal = seed.categoria === 'PRIMERA' ? 6.5 : 4.5;
  const maxVal = seed.categoria === 'PRIMERA' ? 9.2 : 6.8;
  const usados = new Set<string>();

  return PLANTEL_POSICIONES.map((posicion, idx) => {
    let nombreCompleto = '';
    for (let intento = 0; intento < 20; intento++) {
      const n = NOMBRES_ARG[Math.floor(rng() * NOMBRES_ARG.length)];
      const a = APELLIDOS_ARG[Math.floor(rng() * APELLIDOS_ARG.length)];
      nombreCompleto = `${n} ${a}`;
      if (!usados.has(nombreCompleto)) {
        usados.add(nombreCompleto);
        break;
      }
    }

    // Titulares naturales (primeros de cada puesto) tienen un plus sobre suplentes
    const esTitularNatural =
      idx === 0 || (idx >= 2 && idx <= 5) || (idx >= 7 && idx <= 10) || (idx >= 12 && idx <= 13);

    const variacion = (rng() - 0.5) * 0.9 + (esTitularNatural ? 0.25 : -0.35);
    const rawVal = Math.min(maxVal, Math.max(minVal, seed.nivelBase + variacion));
    const valoracion = Math.round(rawVal * 10) / 10;

    // Edad realista por rol
    const edadBase = posicion === 'ARQ' ? 21 + Math.floor(rng() * 15) : 18 + Math.floor(rng() * 17);
    const energia = 88 + Math.floor(rng() * 13); // 88% a 100% al inicio

    return {
      id: `${seed.id}_j${idx + 1}`,
      nombre: nombreCompleto,
      edad: edadBase,
      posicion,
      valoracion,
      energia,
      semanasLesionado: 0,
      clubId: seed.id,
    };
  });
}

const CLUBES_SEED: ClubSeed[] = [
  // ==================== PRIMERA DIVISIÓN (12 CLUBES) ====================
  {
    id: 'river',
    nombre: 'River Plate',
    sigla: 'RIV',
    colorPrimario: '#ffffff',
    colorSecundario: '#d91c24',
    patronEscudo: 'BANDA',
    categoria: 'PRIMERA',
    popularidad: 98,
    capacidadEstadio: 84500,
    presupuestoFichajes: 12_500_000,
    margenSalarialExtra: 45_000,
    objetivo: 'ASCENSO',
    nivelBase: 8.35,
  },
  {
    id: 'boca',
    nombre: 'Boca Juniors',
    sigla: 'BOC',
    colorPrimario: '#00338d',
    colorSecundario: '#f5c400',
    patronEscudo: 'FRANJA',
    categoria: 'PRIMERA',
    popularidad: 98,
    capacidadEstadio: 54000,
    presupuestoFichajes: 12_000_000,
    margenSalarialExtra: 42_000,
    objetivo: 'ASCENSO',
    nivelBase: 8.3,
  },
  {
    id: 'racing',
    nombre: 'Racing Club',
    sigla: 'RAC',
    colorPrimario: '#38bdf8',
    colorSecundario: '#ffffff',
    patronEscudo: 'BASTONES',
    categoria: 'PRIMERA',
    popularidad: 85,
    capacidadEstadio: 51000,
    presupuestoFichajes: 7_500_000,
    margenSalarialExtra: 30_000,
    objetivo: 'ASCENSO',
    nivelBase: 7.8,
  },
  {
    id: 'velez',
    nombre: 'Vélez Sarsfield',
    sigla: 'VEL',
    colorPrimario: '#004b93',
    colorSecundario: '#ffffff',
    patronEscudo: 'CRUZ',
    categoria: 'PRIMERA',
    popularidad: 72,
    capacidadEstadio: 49500,
    presupuestoFichajes: 6_400_000,
    margenSalarialExtra: 26_000,
    objetivo: 'REDUCIDO',
    nivelBase: 7.65,
  },
  {
    id: 'talleres',
    nombre: 'Talleres',
    sigla: 'TAL',
    colorPrimario: '#0b2259',
    colorSecundario: '#ffffff',
    patronEscudo: 'BASTONES',
    categoria: 'PRIMERA',
    popularidad: 76,
    capacidadEstadio: 57000,
    presupuestoFichajes: 6_100_000,
    margenSalarialExtra: 25_000,
    objetivo: 'REDUCIDO',
    nivelBase: 7.6,
  },
  {
    id: 'estudiantes',
    nombre: 'Estudiantes LP',
    sigla: 'EST',
    colorPrimario: '#c8102e',
    colorSecundario: '#ffffff',
    patronEscudo: 'BASTONES',
    categoria: 'PRIMERA',
    popularidad: 78,
    capacidadEstadio: 32500,
    presupuestoFichajes: 5_900_000,
    margenSalarialExtra: 24_000,
    objetivo: 'REDUCIDO',
    nivelBase: 7.55,
  },
  {
    id: 'independiente',
    nombre: 'Independiente',
    sigla: 'IND',
    colorPrimario: '#d1151e',
    colorSecundario: '#ffffff',
    patronEscudo: 'MITADES',
    categoria: 'PRIMERA',
    popularidad: 84,
    capacidadEstadio: 48000,
    presupuestoFichajes: 5_200_000,
    margenSalarialExtra: 22_000,
    objetivo: 'REDUCIDO',
    nivelBase: 7.4,
  },
  {
    id: 'rosario-central',
    nombre: 'Rosario Central',
    sigla: 'CEN',
    colorPrimario: '#003087',
    colorSecundario: '#ffd100',
    patronEscudo: 'BASTONES',
    categoria: 'PRIMERA',
    popularidad: 80,
    capacidadEstadio: 46500,
    presupuestoFichajes: 5_000_000,
    margenSalarialExtra: 20_000,
    objetivo: 'MITAD_TABLA',
    nivelBase: 7.35,
  },
  {
    id: 'san-lorenzo',
    nombre: 'San Lorenzo',
    sigla: 'SLO',
    colorPrimario: '#102a63',
    colorSecundario: '#c8102e',
    patronEscudo: 'BASTONES',
    categoria: 'PRIMERA',
    popularidad: 82,
    capacidadEstadio: 47900,
    presupuestoFichajes: 4_700_000,
    margenSalarialExtra: 18_000,
    objetivo: 'MITAD_TABLA',
    nivelBase: 7.25,
  },
  {
    id: 'huracan',
    nombre: 'Huracán',
    sigla: 'HUR',
    colorPrimario: '#ffffff',
    colorSecundario: '#d91c24',
    patronEscudo: 'FRANJA',
    categoria: 'PRIMERA',
    popularidad: 72,
    capacidadEstadio: 48300,
    presupuestoFichajes: 4_300_000,
    margenSalarialExtra: 18_000,
    objetivo: 'MITAD_TABLA',
    nivelBase: 7.2,
  },
  {
    id: 'lanus',
    nombre: 'Lanús',
    sigla: 'LAN',
    colorPrimario: '#6d132b',
    colorSecundario: '#ffffff',
    patronEscudo: 'MITADES',
    categoria: 'PRIMERA',
    popularidad: 66,
    capacidadEstadio: 47000,
    presupuestoFichajes: 4_100_000,
    margenSalarialExtra: 17_000,
    objetivo: 'MITAD_TABLA',
    nivelBase: 7.15,
  },
  {
    id: 'belgrano',
    nombre: 'Belgrano',
    sigla: 'BEL',
    colorPrimario: '#009ee3',
    colorSecundario: '#ffffff',
    patronEscudo: 'FRANJA',
    categoria: 'PRIMERA',
    popularidad: 75,
    capacidadEstadio: 38000,
    presupuestoFichajes: 3_900_000,
    margenSalarialExtra: 16_000,
    objetivo: 'PERMANENCIA',
    nivelBase: 7.05,
  },

  // ==================== PRIMERA NACIONAL / B NACIONAL (12 CLUBES) ====================
  {
    id: 'colon',
    nombre: 'Colón',
    sigla: 'COL',
    colorPrimario: '#c8102e',
    colorSecundario: '#18181b',
    patronEscudo: 'MITADES',
    categoria: 'B_NACIONAL',
    popularidad: 78,
    capacidadEstadio: 40000,
    presupuestoFichajes: 520_000,
    margenSalarialExtra: 14_000,
    objetivo: 'ASCENSO',
    nivelBase: 6.5,
  },
  {
    id: 'san-martin-tuc',
    nombre: 'San Martín (T)',
    sigla: 'SMT',
    colorPrimario: '#d91c24',
    colorSecundario: '#ffffff',
    patronEscudo: 'BASTONES',
    categoria: 'B_NACIONAL',
    popularidad: 76,
    capacidadEstadio: 30500,
    presupuestoFichajes: 460_000,
    margenSalarialExtra: 12_500,
    objetivo: 'ASCENSO',
    nivelBase: 6.4,
  },
  {
    id: 'quilmes',
    nombre: 'Quilmes',
    sigla: 'QUI',
    colorPrimario: '#ffffff',
    colorSecundario: '#003882',
    patronEscudo: 'FRANJA',
    categoria: 'B_NACIONAL',
    popularidad: 70,
    capacidadEstadio: 30200,
    presupuestoFichajes: 390_000,
    margenSalarialExtra: 11_000,
    objetivo: 'ASCENSO',
    nivelBase: 6.2,
  },
  {
    id: 'gimnasia-mza',
    nombre: 'Gimnasia (Mza)',
    sigla: 'GME',
    colorPrimario: '#18181b',
    colorSecundario: '#ffffff',
    patronEscudo: 'BASTONES',
    categoria: 'B_NACIONAL',
    popularidad: 58,
    capacidadEstadio: 14000,
    presupuestoFichajes: 350_000,
    margenSalarialExtra: 10_000,
    objetivo: 'REDUCIDO',
    nivelBase: 6.1,
  },
  {
    id: 'ferro',
    nombre: 'Ferro Carril Oeste',
    sigla: 'FER',
    colorPrimario: '#007a3d',
    colorSecundario: '#ffffff',
    patronEscudo: 'FRANJA',
    categoria: 'B_NACIONAL',
    popularidad: 63,
    capacidadEstadio: 24000,
    presupuestoFichajes: 340_000,
    margenSalarialExtra: 9_500,
    objetivo: 'REDUCIDO',
    nivelBase: 5.95,
  },
  {
    id: 'chacarita',
    nombre: 'Chacarita Juniors',
    sigla: 'CHA',
    colorPrimario: '#c8102e',
    colorSecundario: '#18181b',
    patronEscudo: 'BASTONES',
    categoria: 'B_NACIONAL',
    popularidad: 68,
    capacidadEstadio: 24300,
    presupuestoFichajes: 320_000,
    margenSalarialExtra: 9_000,
    objetivo: 'REDUCIDO',
    nivelBase: 5.9,
  },
  {
    id: 'nueva-chicago',
    nombre: 'Nueva Chicago',
    sigla: 'CHI',
    colorPrimario: '#007a3d',
    colorSecundario: '#18181b',
    patronEscudo: 'BASTONES',
    categoria: 'B_NACIONAL',
    popularidad: 69,
    capacidadEstadio: 29000,
    presupuestoFichajes: 310_000,
    margenSalarialExtra: 8_500,
    objetivo: 'REDUCIDO',
    nivelBase: 5.85,
  },
  {
    id: 'patronato',
    nombre: 'Patronato',
    sigla: 'PAT',
    colorPrimario: '#b91c1c',
    colorSecundario: '#18181b',
    patronEscudo: 'BASTONES',
    categoria: 'B_NACIONAL',
    popularidad: 56,
    capacidadEstadio: 22000,
    presupuestoFichajes: 280_000,
    margenSalarialExtra: 7_500,
    objetivo: 'MITAD_TABLA',
    nivelBase: 5.65,
  },
  {
    id: 'temperley',
    nombre: 'Temperley',
    sigla: 'TEM',
    colorPrimario: '#0ea5e9',
    colorSecundario: '#ffffff',
    patronEscudo: 'FRANJA',
    categoria: 'B_NACIONAL',
    popularidad: 59,
    capacidadEstadio: 25000,
    presupuestoFichajes: 260_000,
    margenSalarialExtra: 7_000,
    objetivo: 'MITAD_TABLA',
    nivelBase: 5.55,
  },
  {
    id: 'gimnasia-jujuy',
    nombre: 'Gimnasia (J)',
    sigla: 'GJU',
    colorPrimario: '#0284c7',
    colorSecundario: '#ffffff',
    patronEscudo: 'BANDA',
    categoria: 'B_NACIONAL',
    popularidad: 57,
    capacidadEstadio: 23000,
    presupuestoFichajes: 250_000,
    margenSalarialExtra: 6_500,
    objetivo: 'MITAD_TABLA',
    nivelBase: 5.45,
  },
  {
    id: 'atlanta',
    nombre: 'Atlanta',
    sigla: 'ATL',
    colorPrimario: '#facc15',
    colorSecundario: '#1d4ed8',
    patronEscudo: 'BASTONES',
    categoria: 'B_NACIONAL',
    popularidad: 54,
    capacidadEstadio: 18000,
    presupuestoFichajes: 220_000,
    margenSalarialExtra: 5_500,
    objetivo: 'PERMANENCIA',
    nivelBase: 5.25,
  },
  {
    id: 'deportivo-moron',
    nombre: 'Deportivo Morón',
    sigla: 'MOR',
    colorPrimario: '#ffffff',
    colorSecundario: '#dc2626',
    patronEscudo: 'BANDA',
    categoria: 'B_NACIONAL',
    popularidad: 61,
    capacidadEstadio: 32000,
    presupuestoFichajes: 210_000,
    margenSalarialExtra: 5_000,
    objetivo: 'PERMANENCIA',
    nivelBase: 5.15,
  },
];

export const DATABASE_SNAPSHOT: DatabaseSnapshot = {
  version: '1.1.0-mvp',
  temporada: 2026,
  clubes: CLUBES_SEED.map((seed) => {
    const plantel = generarPlantel(seed);
    const masaInicial = plantel.reduce((acc, j) => acc + new Jugador(j).salarioSemanal, 0);
    const presupuestoSalarial =
      Math.round((masaInicial + seed.margenSalarialExtra) / 1_000) * 1_000;

    return {
      id: seed.id,
      nombre: seed.nombre,
      sigla: seed.sigla,
      colorPrimario: seed.colorPrimario,
      colorSecundario: seed.colorSecundario,
      patronEscudo: seed.patronEscudo,
      categoria: seed.categoria,
      popularidad: seed.popularidad,
      capacidadEstadio: seed.capacidadEstadio,
      presupuestoFichajes: seed.presupuestoFichajes,
      presupuestoSalarial,
      objetivo: seed.objetivo,
      plantel,
    };
  }),
};

// Clásicos de Primera División para ubicarlos siempre en zonas opuestas (A vs B)
const CLASICOS_PRIMERA: [string, string][] = [
  ['river', 'boca'],
  ['racing', 'independiente'],
  ['san-lorenzo', 'huracan'],
  ['estudiantes', 'gimnasia-lp'],
  ['rosario-central', 'newells'],
  ['talleres', 'belgrano'],
  ['lanus', 'banfield'],
  ['independ-rivadavia', 'gimnasia-mza'],
  ['velez', 'platense'],
  ['instituto-cordoba', 'estudiantes-de-rio-cuarto'],
  ['tigre', 'defensa'],
  ['argentinos', 'barracas'],
  ['union', 'atletico-tuc'],
  ['sarmiento', 'aldosivi'],
  ['central-cordoba-de-santiago', 'riestra'],
];

// Clásicos del Ascenso (si ambos clubes están en la misma categoría, se marcan como rivales clásicos)
const CLASICOS_ASCENSO: [string, string][] = [
  ['chacarita', 'atlanta'],
  ['nueva-chicago', 'all-boys'],
  ['almirante-brown', 'deportivo-moron'],
  ['quilmes', 'temperley'],
  ['ferro', 'almagro'],
  ['san-martin-s-j', 'godoy-cruz'],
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
];

function asignarZonasYClasicos(clubes: ClubData[]): ClubData[] {
  const porCategoria: Record<Categoria, ClubData[]> = {
    PRIMERA: [],
    B_NACIONAL: [],
    B_METRO: [],
    FEDERAL_A: [],
  };
  for (const c of clubes) {
    porCategoria[c.categoria]?.push({ ...c });
  }

  // 1. PRIMERA: 2 Zonas (A y B) separando clásicos
  const primera = porCategoria.PRIMERA;
  const mapaPrimera = new Map(primera.map((c) => [c.id, c]));
  const asignadosP = new Set<string>();
  let countA = 0;
  let countB = 0;

  for (const [idA, idB] of CLASICOS_PRIMERA) {
    const cA = mapaPrimera.get(idA);
    const cB = mapaPrimera.get(idB);
    if (cA && cB) {
      cA.zona = 'A';
      cB.zona = 'B';
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
      asignadosP.add(cA.id);
      asignadosP.add(cB.id);
      countA++;
      countB++;
    }
  }
  for (const c of primera) {
    if (asignadosP.has(c.id)) continue;
    if (countA <= countB) {
      c.zona = 'A';
      countA++;
    } else {
      c.zona = 'B';
      countB++;
    }
  }

  // 2. B_NACIONAL: 2 Zonas (A y B) equilibradas (poniendo clásicos en la misma zona para que se crucen!)
  const mapaBN = new Map(porCategoria.B_NACIONAL.map((c) => [c.id, c]));
  const asignadosBN = new Set<string>();
  let bnA = 0;
  let bnB = 0;
  for (const [idA, idB] of CLASICOS_ASCENSO) {
    const cA = mapaBN.get(idA);
    const cB = mapaBN.get(idB);
    if (cA && cB) {
      const z: ZonaLiga = bnA <= bnB ? 'A' : 'B';
      cA.zona = z;
      cB.zona = z;
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
      asignadosBN.add(cA.id);
      asignadosBN.add(cB.id);
      if (z === 'A') bnA += 2;
      else bnB += 2;
    }
  }
  for (const c of porCategoria.B_NACIONAL) {
    if (asignadosBN.has(c.id)) continue;
    if (bnA <= bnB) {
      c.zona = 'A';
      bnA++;
    } else {
      c.zona = 'B';
      bnB++;
    }
  }

  // 3. B_METRO: Zona única + asignación de rivales clásicos
  const mapaBM = new Map(porCategoria.B_METRO.map((c) => [c.id, c]));
  for (const [idA, idB] of CLASICOS_ASCENSO) {
    const cA = mapaBM.get(idA);
    const cB = mapaBM.get(idB);
    if (cA && cB) {
      cA.rivalClasicoId = cB.id;
      cB.rivalClasicoId = cA.id;
    }
  }
  porCategoria.B_METRO.forEach((c) => {
    c.zona = 'UNICA';
  });

  // 4. FEDERAL_A: 4 Zonas regionales (1, 2, 3, 4)
  const zonasFed: ZonaLiga[] = ['1', '2', '3', '4'];
  porCategoria.FEDERAL_A.forEach((c, idx) => {
    if (!c.zona || !zonasFed.includes(c.zona)) {
      c.zona = zonasFed[idx % 4];
    }
  });

  return [
    ...porCategoria.PRIMERA,
    ...porCategoria.B_NACIONAL,
    ...porCategoria.B_METRO,
    ...porCategoria.FEDERAL_A,
  ];
}

/**
 * Hidrata los modelos de dominio Club y Jugador.
 * Si existe un snapshot real descargado desde API-Football (src/data/apiSnapshot.json),
 * carga todos los clubes descargados (de las 4 categorías) y completa con el fallback si faltara alguno.
 */
export function cargarClubesIniciales(snapshot: DatabaseSnapshot = DATABASE_SNAPSHOT): Club[] {
  const apiSnapshot = apiSnapshotRaw as Partial<DatabaseSnapshot>;
  if (apiSnapshot?.clubes && apiSnapshot.clubes.length > 0) {
    const mapaApi = new Map<string, ClubData>(
      apiSnapshot.clubes.map((c) => [c.id, c])
    );
    const combinados: ClubData[] = [];
    const yaIncluidos = new Set<string>();

    // Primero los del snapshot real (incluye todos los nuevos clubes de las 4 ligas)
    for (const clubApi of apiSnapshot.clubes) {
      combinados.push(clubApi);
      yaIncluidos.add(clubApi.id);
    }
    // Completar con fallback solo si alguno de los 24 base faltara
    for (const clubBase of snapshot.clubes) {
      if (!yaIncluidos.has(clubBase.id)) {
        combinados.push(mapaApi.get(clubBase.id) ?? clubBase);
      }
    }

    return asignarZonasYClasicos(combinados).map((c) => new Club(c));
  }

  return asignarZonasYClasicos(snapshot.clubes).map((clubData) => new Club(clubData));
}
