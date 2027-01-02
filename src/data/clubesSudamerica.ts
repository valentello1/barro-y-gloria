import type { EquipoLibertadores } from '../models';

/**
 * 26 clubes reales de Sudamérica (sin necesidad de descargar escudos ni planteles)
 * con valoraciones aproximadas realistas para completar el cuadro de 32 de la Copa Libertadores
 * junto a los 6 clasificados de Argentina.
 */
export const CLUBES_SUDAMERICA_LIBERTADORES: EquipoLibertadores[] = [
  // Brasil (7)
  { id: 'lib_flamengo', nombre: 'Flamengo', sigla: 'FLA', pais: 'BRA', colorPrimario: '#d91c24', colorSecundario: '#111111', patronEscudo: 'FRANJA', valoracion: 8.5, esArgentino: false },
  { id: 'lib_palmeiras', nombre: 'Palmeiras', sigla: 'PAL', pais: 'BRA', colorPrimario: '#006437', colorSecundario: '#ffffff', patronEscudo: 'MITADES', valoracion: 8.5, esArgentino: false },
  { id: 'lib_botafogo', nombre: 'Botafogo', sigla: 'BOT', pais: 'BRA', colorPrimario: '#111111', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', valoracion: 8.3, esArgentino: false },
  { id: 'lib_atletico_mg', nombre: 'Atlético Mineiro', sigla: 'CAM', pais: 'BRA', colorPrimario: '#111111', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', valoracion: 8.2, esArgentino: false },
  { id: 'lib_sao_paulo', nombre: 'São Paulo', sigla: 'SAO', pais: 'BRA', colorPrimario: '#ffffff', colorSecundario: '#d91c24', patronEscudo: 'FRANJA', valoracion: 8.1, esArgentino: false },
  { id: 'lib_internacional', nombre: 'Internacional', sigla: 'INT', pais: 'BRA', colorPrimario: '#d91c24', colorSecundario: '#ffffff', patronEscudo: 'MITADES', valoracion: 8.0, esArgentino: false },
  { id: 'lib_fluminense', nombre: 'Fluminense', sigla: 'FLU', pais: 'BRA', colorPrimario: '#7f1d1d', colorSecundario: '#15803d', patronEscudo: 'BASTONES', valoracion: 8.0, esArgentino: false },

  // Uruguay (2)
  { id: 'lib_penarol', nombre: 'Peñarol', sigla: 'PEÑ', pais: 'URU', colorPrimario: '#facc15', colorSecundario: '#111111', patronEscudo: 'BASTONES', valoracion: 7.8, esArgentino: false },
  { id: 'lib_nacional_uru', nombre: 'Nacional (Uru)', sigla: 'NAC', pais: 'URU', colorPrimario: '#ffffff', colorSecundario: '#1d4ed8', patronEscudo: 'FRANJA', valoracion: 7.7, esArgentino: false },

  // Paraguay (3)
  { id: 'lib_olimpia', nombre: 'Olimpia', sigla: 'OLI', pais: 'PAR', colorPrimario: '#ffffff', colorSecundario: '#111111', patronEscudo: 'FRANJA', valoracion: 7.6, esArgentino: false },
  { id: 'lib_cerro_porteno', nombre: 'Cerro Porteño', sigla: 'CER', pais: 'PAR', colorPrimario: '#b91c1c', colorSecundario: '#1d4ed8', patronEscudo: 'BASTONES', valoracion: 7.5, esArgentino: false },
  { id: 'lib_libertad', nombre: 'Libertad', sigla: 'LIB', pais: 'PAR', colorPrimario: '#111111', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', valoracion: 7.5, esArgentino: false },

  // Ecuador (3)
  { id: 'lib_idv', nombre: 'Ind. del Valle', sigla: 'IDV', pais: 'ECU', colorPrimario: '#1e3a8a', colorSecundario: '#111111', patronEscudo: 'BASTONES', valoracion: 7.9, esArgentino: false },
  { id: 'lib_ldu_quito', nombre: 'LDU Quito', sigla: 'LDU', pais: 'ECU', colorPrimario: '#ffffff', colorSecundario: '#1e3a8a', patronEscudo: 'MITADES', valoracion: 7.8, esArgentino: false },
  { id: 'lib_barcelona_sc', nombre: 'Barcelona SC', sigla: 'BSC', pais: 'ECU', colorPrimario: '#facc15', colorSecundario: '#111111', patronEscudo: 'MITADES', valoracion: 7.5, esArgentino: false },

  // Chile (2)
  { id: 'lib_colo_colo', nombre: 'Colo-Colo', sigla: 'COL', pais: 'CHI', colorPrimario: '#ffffff', colorSecundario: '#111111', patronEscudo: 'MITADES', valoracion: 7.6, esArgentino: false },
  { id: 'lib_u_chile', nombre: 'Univ. de Chile', sigla: 'UCH', pais: 'CHI', colorPrimario: '#1d4ed8', colorSecundario: '#dc2626', patronEscudo: 'MITADES', valoracion: 7.4, esArgentino: false },

  // Colombia (3)
  { id: 'lib_atl_nacional', nombre: 'Atl. Nacional', sigla: 'ATN', pais: 'COL', colorPrimario: '#15803d', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', valoracion: 7.7, esArgentino: false },
  { id: 'lib_millonarios', nombre: 'Millonarios', sigla: 'MIL', pais: 'COL', colorPrimario: '#1d4ed8', colorSecundario: '#ffffff', patronEscudo: 'MITADES', valoracion: 7.5, esArgentino: false },
  { id: 'lib_junior', nombre: 'Junior', sigla: 'JUN', pais: 'COL', colorPrimario: '#dc2626', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', valoracion: 7.4, esArgentino: false },

  // Bolivia (2)
  { id: 'lib_bolivar', nombre: 'Bolívar', sigla: 'BOL', pais: 'BOL', colorPrimario: '#38bdf8', colorSecundario: '#ffffff', patronEscudo: 'MITADES', valoracion: 7.5, esArgentino: false },
  { id: 'lib_strongest', nombre: 'The Strongest', sigla: 'STR', pais: 'BOL', colorPrimario: '#facc15', colorSecundario: '#111111', patronEscudo: 'BASTONES', valoracion: 7.3, esArgentino: false },

  // Perú (2)
  { id: 'lib_universitario', nombre: 'Universitario', sigla: 'UNI', pais: 'PER', colorPrimario: '#f5f0dc', colorSecundario: '#7f1d1d', patronEscudo: 'MITADES', valoracion: 7.4, esArgentino: false },
  { id: 'lib_alianza_lima', nombre: 'Alianza Lima', sigla: 'ALI', pais: 'PER', colorPrimario: '#1e3a8a', colorSecundario: '#ffffff', patronEscudo: 'BASTONES', valoracion: 7.2, esArgentino: false },

  // Venezuela (2)
  { id: 'lib_tachira', nombre: 'Dep. Táchira', sigla: 'TAC', pais: 'VEN', colorPrimario: '#facc15', colorSecundario: '#111111', patronEscudo: 'BASTONES', valoracion: 7.1, esArgentino: false },
  { id: 'lib_caracas', nombre: 'Caracas FC', sigla: 'CAR', pais: 'VEN', colorPrimario: '#dc2626', colorSecundario: '#111111', patronEscudo: 'MITADES', valoracion: 7.0, esArgentino: false },
];
