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
