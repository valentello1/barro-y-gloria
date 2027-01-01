import type { ClubData, JugadorData, PatronEscudo, Posicion } from '../models';

/**
 * Clubes directamente afiliados a AFA (AMBA, La Plata, Rosario, Zárate, Campana, Luján, etc.)
 * que al descender de Primera Nacional bajan a la Primera B Metropolitana.
 * El resto (clubes del interior indirectamente afiliados) bajan al Torneo Federal A.
 */
export const CLUBES_DIRECTAMENTE_AFILIADOS = new Set<string>([
  // Primera División (AMBA / La Plata / Rosario)
  'river', 'boca', 'racing', 'independiente', 'san-lorenzo', 'huracan', 'velez',
  'estudiantes', 'gimnasia-lp', 'lanus', 'banfield', 'argentinos', 'platense',
  'tigre', 'defensa', 'barracas', 'riestra', 'sarmiento', 'rosario-central', 'newells',
  // Primera Nacional (AMBA / directamente afiliados)
  'quilmes', 'ferro', 'chacarita', 'nueva-chicago', 'temperley', 'atlanta',
  'deportivo-moron', 'all-boys', 'almagro', 'defensores-de-belgrano', 'san-telmo',
  'ca-estudiantes', 'tristan-suarez', 'almirante-brown', 'san-miguel', 'los-andes',
  'midland', 'acassuso', 'colegiales', 'agropecuario',
  // B Metropolitana (todos directamente afiliados)
  'arsenal-sarandi', 'brown-de-adrogue', 'talleres-remedios', 'defensores-unidos',
  'flandria', 'villa-dalmine', 'deportivo-laferrere', 'sacachispas', 'uai-urquiza',
  'deportivo-armenio', 'dock-sud', 'argentino-de-merlo', 'comunicaciones', 'fenix',
  'argentino-quilmes', 'villa-san-carlos', 'deportivo-merlo', 'excursionistas',
  'san-martin-burzaco', 'sportivo-italiano', 'liniers',
  // Bolsa Primera C
  'berazategui', 'ituzaingo', 'central-cordoba-rosario', 'general-lamadrid',
  'el-porvenir', 'leandro-n-alem',
]);

interface SemillaBolsa {
  id: string;
  nombre: string;
  sigla: string;
  colorPrimario: string;
  colorSecundario: string;
  patronEscudo: PatronEscudo;
  popularidad: number;
  capacidadEstadio: number;
}

const NOMBRES = [
  'Lucas', 'Matías', 'Nicolás', 'Facundo', 'Lautaro', 'Tomás', 'Ignacio', 'Gonzalo',
  'Sebastián', 'Federico', 'Ezequiel', 'Julián', 'Ramiro', 'Nahuel', 'Rodrigo', 'Franco',
];
const APELLIDOS = [
  'Gómez', 'Fernández', 'Rodríguez', 'López', 'Martínez', 'Díaz', 'Pérez', 'Sánchez',
  'Romero', 'Sosa', 'Torres', 'Ruiz', 'Ramírez', 'Flores', 'Benítez', 'Acosta',
];

function generarPlantelBolsa(clubId: string, nivelBase: number): JugadorData[] {
  const posiciones: Posicion[] = [
    'ARQ', 'ARQ',
    'DEF', 'DEF', 'DEF', 'DEF', 'DEF',
    'MED', 'MED', 'MED', 'MED', 'MED',
    'DEL', 'DEL', 'DEL', 'DEL',
  ];
  const hashClub = clubId.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);

  return posiciones.map((pos, idx) => {
    const h = (hashClub + idx * 37) % 100;
    const nombre = `${NOMBRES[(hashClub + idx) % NOMBRES.length]} ${
      APELLIDOS[(hashClub * 3 + idx * 5) % APELLIDOS.length]
    }`;
    const edad = 19 + ((hashClub + idx * 3) % 15);
    const variacion = ((h % 9) - 4) * 0.1;
    const valoracion = Math.round(Math.max(4.2, Math.min(5.8, nivelBase + variacion)) * 10) / 10;

    return {
      id: `${clubId}_j${idx + 1}`,
      nombre,
      edad,
      posicion: pos,
      valoracion,
      energia: 96,
      semanasLesionado: 0,
      semanasSancionado: 0,
      clubId,
      aniosContrato: 1,
    };
  });
}

const SEMILLAS_PRIMERA_C: SemillaBolsa[] = [
  { id: 'berazategui', nombre: 'Berazategui', sigla: 'BER', colorPrimario: '#ea580c', colorSecundario: '#ffffff', patronEscudo: 'FRANJA', popularidad: 42, capacidadEstadio: 8000 },
  { id: 'ituzaingo', nombre: 'Ituzaingó', sigla: 'ITU', colorPrimario: '#007a3d', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', popularidad: 40, capacidadEstadio: 7000 },
  { id: 'central-cordoba-rosario', nombre: 'Central Córdoba (R)', sigla: 'CCR', colorPrimario: '#003882', colorSecundario: '#d91c24', patronEscudo: 'BASTONES', popularidad: 44, capacidadEstadio: 15000 },
  { id: 'general-lamadrid', nombre: 'General Lamadrid', sigla: 'LAM', colorPrimario: '#003882', colorSecundario: '#ffffff', patronEscudo: 'FRANJA', popularidad: 34, capacidadEstadio: 4500 },
  { id: 'el-porvenir', nombre: 'El Porvenir', sigla: 'POR', colorPrimario: '#18181b', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', popularidad: 36, capacidadEstadio: 11000 },
  { id: 'leandro-n-alem', nombre: 'Leandro N. Alem', sigla: 'ALE', colorPrimario: '#18181b', colorSecundario: '#facc15', patronEscudo: 'BASTONES', popularidad: 35, capacidadEstadio: 5000 },
];

const SEMILLAS_REGIONAL: SemillaBolsa[] = [
  { id: 'guarani-antonio-franco', nombre: 'Guaraní Antonio Franco', sigla: 'GAF', colorPrimario: '#ffffff', colorSecundario: '#d91c24', patronEscudo: 'FRANJA', popularidad: 44, capacidadEstadio: 12000 },
  { id: 'ben-hur-rafaela', nombre: 'Ben Hur (Rafaela)', sigla: 'BEN', colorPrimario: '#003882', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', popularidad: 40, capacidadEstadio: 11000 },
  { id: 'racing-olavarria', nombre: 'Racing de Olavarría', sigla: 'ROL', colorPrimario: '#0ea5e9', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', popularidad: 38, capacidadEstadio: 9000 },
  { id: 'costa-brava-pico', nombre: 'Costa Brava (G. Pico)', sigla: 'CBP', colorPrimario: '#c8102e', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', popularidad: 36, capacidadEstadio: 6500 },
  { id: 'boxing-club-rg', nombre: 'Boxing Club (R. Gallegos)', sigla: 'BOX', colorPrimario: '#007a3d', colorSecundario: '#ffffff', patronEscudo: 'FRANJA', popularidad: 35, capacidadEstadio: 6000 },
  { id: 'altos-hornos-zapla', nombre: 'Altos Hornos Zapla', sigla: 'AHZ', colorPrimario: '#003882', colorSecundario: '#ffffff', patronEscudo: 'MITADES', popularidad: 41, capacidadEstadio: 10000 },
];

export function crearClubDesdeBolsa(
  origen: 'PRIMERA_C' | 'REGIONAL',
  idsYaEnJuego: Set<string>
): ClubData | null {
  const lista = origen === 'PRIMERA_C' ? SEMILLAS_PRIMERA_C : SEMILLAS_REGIONAL;
  const semilla = lista.find((s) => !idsYaEnJuego.has(s.id));
  if (!semilla) return null;

  const categoria = origen === 'PRIMERA_C' ? 'B_METRO' : 'FEDERAL_A';
  const nivelBase = origen === 'PRIMERA_C' ? 5.1 : 4.9;
  const plantel = generarPlantelBolsa(semilla.id, nivelBase);

  return {
    id: semilla.id,
    nombre: semilla.nombre,
    sigla: semilla.sigla,
    colorPrimario: semilla.colorPrimario,
    colorSecundario: semilla.colorSecundario,
    patronEscudo: semilla.patronEscudo,
    categoria,
    zona: origen === 'PRIMERA_C' ? 'UNICA' : '1',
    popularidad: semilla.popularidad,
    capacidadEstadio: semilla.capacidadEstadio,
    presupuestoFichajes: origen === 'PRIMERA_C' ? 85_000 : 65_000,
    presupuestoSalarial: origen === 'PRIMERA_C' ? 28_000 : 24_000,
    objetivo: 'PERMANENCIA',
    plantel,
  };
}
