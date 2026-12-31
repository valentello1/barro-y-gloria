import { Club, Jugador, type Formacion, type Posicion } from '../models';

export interface SlotCancha {
  indice: number;
  etiqueta: string;
  posicionRequerida: Posicion;
  /** Coordenada X en porcentaje (0 = izquierda, 100 = derecha) */
  x: number;
  /** Coordenada Y en porcentaje (0 = arco rival arriba, 100 = arco propio abajo) */
  y: number;
}

export const FORMACIONES: Record<Formacion, SlotCancha[]> = {
  '4-4-2': [
    { indice: 0, etiqueta: 'ARQ', posicionRequerida: 'ARQ', x: 50, y: 89 },
    { indice: 1, etiqueta: 'LI', posicionRequerida: 'DEF', x: 16, y: 71 },
    { indice: 2, etiqueta: 'DC', posicionRequerida: 'DEF', x: 38, y: 74 },
    { indice: 3, etiqueta: 'DC', posicionRequerida: 'DEF', x: 62, y: 74 },
    { indice: 4, etiqueta: 'LD', posicionRequerida: 'DEF', x: 84, y: 71 },
    { indice: 5, etiqueta: 'MI', posicionRequerida: 'MED', x: 16, y: 46 },
    { indice: 6, etiqueta: 'MC', posicionRequerida: 'MED', x: 39, y: 50 },
    { indice: 7, etiqueta: 'MC', posicionRequerida: 'MED', x: 61, y: 50 },
    { indice: 8, etiqueta: 'MD', posicionRequerida: 'MED', x: 84, y: 46 },
    { indice: 9, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 36, y: 20 },
    { indice: 10, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 64, y: 20 },
  ],
  '4-3-3': [
    { indice: 0, etiqueta: 'ARQ', posicionRequerida: 'ARQ', x: 50, y: 89 },
    { indice: 1, etiqueta: 'LI', posicionRequerida: 'DEF', x: 16, y: 72 },
    { indice: 2, etiqueta: 'DC', posicionRequerida: 'DEF', x: 38, y: 75 },
    { indice: 3, etiqueta: 'DC', posicionRequerida: 'DEF', x: 62, y: 75 },
    { indice: 4, etiqueta: 'LD', posicionRequerida: 'DEF', x: 84, y: 72 },
    { indice: 5, etiqueta: 'MC', posicionRequerida: 'MED', x: 26, y: 48 },
    { indice: 6, etiqueta: 'MCD', posicionRequerida: 'MED', x: 50, y: 54 },
    { indice: 7, etiqueta: 'MC', posicionRequerida: 'MED', x: 74, y: 48 },
    { indice: 8, etiqueta: 'EI', posicionRequerida: 'DEL', x: 20, y: 23 },
    { indice: 9, etiqueta: 'DC', posicionRequerida: 'DEL', x: 50, y: 17 },
    { indice: 10, etiqueta: 'ED', posicionRequerida: 'DEL', x: 80, y: 23 },
  ],
  '5-3-2': [
    { indice: 0, etiqueta: 'ARQ', posicionRequerida: 'ARQ', x: 50, y: 89 },
    { indice: 1, etiqueta: 'CAI', posicionRequerida: 'DEF', x: 13, y: 66 },
    { indice: 2, etiqueta: 'DC', posicionRequerida: 'DEF', x: 32, y: 75 },
    { indice: 3, etiqueta: 'LIB', posicionRequerida: 'DEF', x: 50, y: 77 },
    { indice: 4, etiqueta: 'DC', posicionRequerida: 'DEF', x: 68, y: 75 },
    { indice: 5, etiqueta: 'CAD', posicionRequerida: 'DEF', x: 87, y: 66 },
    { indice: 6, etiqueta: 'MC', posicionRequerida: 'MED', x: 26, y: 47 },
    { indice: 7, etiqueta: 'MC', posicionRequerida: 'MED', x: 50, y: 51 },
    { indice: 8, etiqueta: 'MC', posicionRequerida: 'MED', x: 74, y: 47 },
    { indice: 9, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 36, y: 20 },
    { indice: 10, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 64, y: 20 },
  ],
  '4-2-3-1': [
    { indice: 0, etiqueta: 'ARQ', posicionRequerida: 'ARQ', x: 50, y: 89 },
    { indice: 1, etiqueta: 'LI', posicionRequerida: 'DEF', x: 16, y: 73 },
    { indice: 2, etiqueta: 'DC', posicionRequerida: 'DEF', x: 38, y: 76 },
    { indice: 3, etiqueta: 'DC', posicionRequerida: 'DEF', x: 62, y: 76 },
    { indice: 4, etiqueta: 'LD', posicionRequerida: 'DEF', x: 84, y: 73 },
    { indice: 5, etiqueta: 'MCD', posicionRequerida: 'MED', x: 37, y: 57 },
    { indice: 6, etiqueta: 'MCD', posicionRequerida: 'MED', x: 63, y: 57 },
    { indice: 7, etiqueta: 'MI', posicionRequerida: 'MED', x: 20, y: 37 },
    { indice: 8, etiqueta: 'ENG', posicionRequerida: 'MED', x: 50, y: 35 },
    { indice: 9, etiqueta: 'MD', posicionRequerida: 'MED', x: 80, y: 37 },
    { indice: 10, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 50, y: 17 },
  ],
  '4-3-1-2': [
    { indice: 0, etiqueta: 'ARQ', posicionRequerida: 'ARQ', x: 50, y: 89 },
    { indice: 1, etiqueta: 'LI', posicionRequerida: 'DEF', x: 16, y: 72 },
    { indice: 2, etiqueta: 'DC', posicionRequerida: 'DEF', x: 38, y: 75 },
    { indice: 3, etiqueta: 'DC', posicionRequerida: 'DEF', x: 62, y: 75 },
    { indice: 4, etiqueta: 'LD', posicionRequerida: 'DEF', x: 84, y: 72 },
    { indice: 5, etiqueta: 'MI', posicionRequerida: 'MED', x: 24, y: 53 },
    { indice: 6, etiqueta: '5', posicionRequerida: 'MED', x: 50, y: 57 },
    { indice: 7, etiqueta: 'MD', posicionRequerida: 'MED', x: 76, y: 53 },
    { indice: 8, etiqueta: 'ENG', posicionRequerida: 'MED', x: 50, y: 36 },
    { indice: 9, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 35, y: 18 },
    { indice: 10, etiqueta: 'DEL', posicionRequerida: 'DEL', x: 65, y: 18 },
  ],
  '3-4-3': [
    { indice: 0, etiqueta: 'ARQ', posicionRequerida: 'ARQ', x: 50, y: 89 },
    { indice: 1, etiqueta: 'DC', posicionRequerida: 'DEF', x: 25, y: 74 },
    { indice: 2, etiqueta: 'LIB', posicionRequerida: 'DEF', x: 50, y: 76 },
    { indice: 3, etiqueta: 'DC', posicionRequerida: 'DEF', x: 75, y: 74 },
    { indice: 4, etiqueta: 'VI', posicionRequerida: 'MED', x: 15, y: 49 },
    { indice: 5, etiqueta: 'MC', posicionRequerida: 'MED', x: 39, y: 52 },
    { indice: 6, etiqueta: 'MC', posicionRequerida: 'MED', x: 61, y: 52 },
    { indice: 7, etiqueta: 'VD', posicionRequerida: 'MED', x: 85, y: 49 },
    { indice: 8, etiqueta: 'EI', posicionRequerida: 'DEL', x: 20, y: 23 },
    { indice: 9, etiqueta: '9', posicionRequerida: 'DEL', x: 50, y: 17 },
    { indice: 10, etiqueta: 'ED', posicionRequerida: 'DEL', x: 80, y: 23 },
  ],
};

function puntajeSeleccion(j: Jugador, posReq: Posicion): number {
  let score = j.valoracion;
  if (j.noDisponible) score -= 20;
  if (j.posicion !== posReq) {
    // Arquero fuera de puesto o jugador de campo al arco penaliza fuerte
    if (j.posicion === 'ARQ' || posReq === 'ARQ') score -= 4.5;
    else score -= 0.9;
  }
  if (j.energia < 60) score -= 1.2;
  else if (j.energia < 80) score -= 0.4;
  return score;
}

/**
 * Elige automáticamente el mejor 11 titular respetando la formación y priorizando jugadores sanos y descansados.
 */
export function seleccionarMejorOnce(club: Club, formacion: Formacion): string[] {
  const slots = FORMACIONES[formacion];
  const disponibles = [...club.plantel];
  const elegidos: string[] = [];

  for (const slot of slots) {
    disponibles.sort(
      (a, b) =>
        puntajeSeleccion(b, slot.posicionRequerida) -
        puntajeSeleccion(a, slot.posicionRequerida)
    );
    const mejor = disponibles.shift();
    if (mejor) {
      elegidos.push(mejor.id);
    }
  }

  return elegidos;
}
