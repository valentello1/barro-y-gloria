import { Club, Jugador, type Categoria } from '../models';

export interface RenovacionAcordada {
  salarioSemanal: number;
  aniosContrato: number;
}

export interface EvaluacionRenovacion {
  quiereIrseDivisionSuperior: boolean;
  salarioMinimoPedido: number;
  motivoInicial: string;
}

const TECHO_CATEGORIA: Record<Categoria, number> = {
  FEDERAL_A: 5.5,
  B_METRO: 5.9,
  B_NACIONAL: 6.7,
  PRIMERA: 9.8,
};

function calcularSalarioMercadoReferencia(valoracion: number, edad: number): number {
  const base = Math.pow(valoracion / 4.5, 2.8) * 1_200;
  let factorEdad = 1.0;
  if (edad <= 20) factorEdad = 0.72;
  else if (edad <= 24) factorEdad = 0.9;
  else if (edad <= 30) factorEdad = 1.08;
  else factorEdad = 0.95;

  return Math.max(600, Math.round((base * factorEdad) / 100) * 100);
}

/**
 * Evalúa la postura realista de un jugador al que se le vence el contrato a fin de año.
 * - Si creció mucho y supera ampliamente el techo de la categoría (y no es Primera),
 *   puede rechazar renovar directamente para irse libre a una división superior.
 * - Si está por encima del nivel del club o creció bastante, exige un aumento fuerte.
 * - Si está cómodo en la categoría (o es veterano), acepta con un ajuste razonable.
 */
export function analizarPosturaRenovacion(
  jugador: Jugador,
  club: Club,
  clubAscendio = false
): EvaluacionRenovacion {
  const techo = TECHO_CATEGORIA[club.categoria];
  const salarioMercado = calcularSalarioMercadoReferencia(jugador.valoracion, jugador.edad);
  // Referencia equilibrada: combina sueldo actual con el mercado para que renovar sea viable
  const salarioBase = Math.max(
    jugador.salarioSemanal,
    Math.round((jugador.salarioSemanal * 0.55 + salarioMercado * 0.45) / 100) * 100
  );

  const hash = jugador.id
    .split('')
    .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 100, 0);

  // 1. Jugador que explotó y le queda chica la categoría (solo si el club NO acaba de ascender)
  const excedenteTecho = jugador.valoracion - techo;
  const esJovenOPleno = jugador.edad <= 27;
  if (
    !clubAscendio &&
    club.categoria !== 'PRIMERA' &&
    excedenteTecho >= 0.45 &&
    (esJovenOPleno || excedenteTecho >= 0.7)
  ) {
    return {
      quiereIrseDivisionSuperior: true,
      salarioMinimoPedido: Math.round((salarioBase * 1.8) / 100) * 100,
      motivoInicial: `${jugador.nombre} creció muchísimo (${jugador.valoracion.toFixed(
        1
      )}) y siente que la categoría ya le queda chica: busca quedar libre para saltar a una división superior.`,
    };
  }

  // 2. Figura destacada / en crecimiento -> pide aumento importante
  const estaSobradoEnClub = jugador.valoracion >= club.valoracionGeneral + 0.35;
  const cercaDelTecho = !clubAscendio && club.categoria !== 'PRIMERA' && excedenteTecho >= 0.1;

  let multiplicador = 1.0 + (hash % 7) / 100; // 1.00 a 1.06 base (viable renovar a la mayoría)
  let motivoInicial = clubAscendio
    ? `¡Ilusionado con el ascenso! Quiere seguir en ${club.nombre} en la nueva categoría.`
    : `Dispuesto a seguir en ${club.nombre} si le mantenés o mejorás levemente el contrato.`;

  if (estaSobradoEnClub || cercaDelTecho) {
    multiplicador = 1.18 + (hash % 15) / 100; // +18% a +32%
    motivoInicial = `Fue una de las figuras del año (${jugador.valoracion.toFixed(
      1
    )}) y sabe que otros clubes lo miran: exige una mejora salarial importante para quedarse.`;
  } else if (jugador.edad >= 33) {
    multiplicador = 0.90 + (hash % 9) / 100; // Veteranos son más flexibles
    motivoInicial = `Está cómodo en el club y prioriza seguir jugando antes que buscar otro destino.`;
  } else if (jugador.edad <= 21) {
    multiplicador = 1.06 + (hash % 10) / 100;
    motivoInicial = `Juvenil con proyección: pide un ajuste acorde a los minutos que sumó esta temporada.`;
  }

  const salarioMinimoPedido = Math.max(
    700,
    Math.round((salarioBase * multiplicador) / 100) * 100
  );

  return {
    quiereIrseDivisionSuperior: false,
    salarioMinimoPedido,
    motivoInicial,
  };
}

export function evaluarOfertaRenovacion(params: {
  jugador: Jugador;
  club: Club;
  salarioPropuesto: number;
  aniosPropuestos: number;
  clubAscendio?: boolean;
}): {
  aceptada: boolean;
  rechazoDefinitivo: boolean;
  mensaje: string;
} {
  const { jugador, club, salarioPropuesto, aniosPropuestos, clubAscendio = false } = params;
  const analisis = analizarPosturaRenovacion(jugador, club, clubAscendio);

  if (analisis.quiereIrseDivisionSuperior) {
    return {
      aceptada: false,
      rechazoDefinitivo: true,
      mensaje: `${jugador.nombre} agradeció la propuesta, pero decidió NO renovar: quiere quedar libre para jugar en una categoría superior.`,
    };
  }

  // En Primera, un contrato de 2-3 años le da un pequeño incentivo al jugador
  const descuentoPlazo =
    club.categoria === 'PRIMERA' && aniosPropuestos >= 2 ? 0.96 : 1.0;
  const minimoEfectivo =
    Math.round((analisis.salarioMinimoPedido * descuentoPlazo) / 100) * 100;

  if (salarioPropuesto >= minimoEfectivo) {
    return {
      aceptada: true,
      rechazoDefinitivo: false,
      mensaje: `¡RENOVACIÓN CERRADA! ${jugador.nombre} firmó por ${aniosPropuestos} ${
        aniosPropuestos === 1 ? 'año' : 'años'
      } con un sueldo de $${salarioPropuesto.toLocaleString('es-AR')}/sem.`,
    };
  }

  const brecha = minimoEfectivo - salarioPropuesto;
  const pista =
    brecha > minimoEfectivo * 0.25
      ? 'La oferta está bastante lejos de lo que pretende su representante.'
      : 'Están cerca, pero pide estirar un poco más el salario semanal.';

  return {
    aceptada: false,
    rechazoDefinitivo: false,
    mensaje: `${jugador.nombre} rechazó la propuesta. ${pista}`,
  };
}
