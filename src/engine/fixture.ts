import { Club, type Categoria, type Partido, type ZonaLiga } from '../models';

/**
 * Genera 1 rueda todos contra todos (circle method).
 * Soporta cantidad par o impar de equipos (si es impar, 1 equipo queda libre por fecha).
 */
function generarUnaRueda(
  equiposIds: string[],
  categoria: Categoria,
  zona: ZonaLiga,
  fechaInicio: number,
  torneo: 'APERTURA' | 'CLAUSURA' | 'REGULAR',
  invertirLocaliaBase = false
): { partidos: Partido[]; siguienteFecha: number } {
  if (equiposIds.length < 2) {
    return { partidos: [], siguienteFecha: fechaInicio };
  }

  const lista = [...equiposIds];
  if (lista.length % 2 === 1) {
    lista.push('__BYE__');
  }

  const n = lista.length;
  const totalFechas = n - 1;
  const partidosPorFecha = n / 2;
  const partidos: Partido[] = [];
  const rotacion = [...lista];

  for (let r = 0; r < totalFechas; r++) {
    const fecha = fechaInicio + r;
    for (let i = 0; i < partidosPorFecha; i++) {
      const a = rotacion[i];
      const b = rotacion[n - 1 - i];
      if (a === '__BYE__' || b === '__BYE__') continue;

      // Algoritmo de Berger: el pivote (i===0) alterna por fecha (r%2),
      // y el resto alterna por posición (i%2) ya que cada fecha avanzan +1 en la rotación.
      const invertirBase = i === 0 ? r % 2 === 1 : i % 2 === 1;
      const invertir = invertirBase !== invertirLocaliaBase;
      const localId = invertir ? b : a;
      const visitanteId = invertir ? a : b;

      partidos.push({
        id: `${categoria}_${zona}_${torneo}_f${fecha}_${i + 1}`,
        fecha,
        categoria,
        zona,
        torneo,
        localId,
        visitanteId,
        jugado: false,
      });
    }

    const ultimo = rotacion.pop()!;
    rotacion.splice(1, 0, ultimo);
  }

  return { partidos, siguienteFecha: fechaInicio + totalFechas };
}

/**
 * Empareja clásicos interzonales entre Zona A y Zona B para la Liga Profesional.
 */
function generarFechaClasicos(
  zonaA: Club[],
  zonaB: Club[],
  fecha: number,
  torneo: 'APERTURA' | 'CLAUSURA',
  invertirLocalia: boolean
): Partido[] {
  const partidos: Partido[] = [];
  const usadosA = new Set<string>();
  const usadosB = new Set<string>();
  const mapaB = new Map(zonaB.map((c) => [c.id, c]));

  // 1. Emparejar clásicos explícitos (ej. Boca-River, Racing-Independiente, etc.)
  let idx = 1;
  for (const clubA of zonaA) {
    if (clubA.rivalClasicoId && mapaB.has(clubA.rivalClasicoId) && !usadosB.has(clubA.rivalClasicoId)) {
      const clubB = mapaB.get(clubA.rivalClasicoId)!;
      usadosA.add(clubA.id);
      usadosB.add(clubB.id);
      const localId = invertirLocalia ? clubB.id : clubA.id;
      const visitanteId = invertirLocalia ? clubA.id : clubB.id;
      partidos.push({
        id: `PRIMERA_CLASICO_${torneo}_f${fecha}_${idx++}`,
        fecha,
        categoria: 'PRIMERA',
        torneo,
        esClasico: true,
        localId,
        visitanteId,
        jugado: false,
      });
    }
  }

  // 2. Emparejar el resto de equipos de Zona A vs Zona B como interzonales
  const restantesA = zonaA.filter((c) => !usadosA.has(c.id));
  const restantesB = zonaB.filter((c) => !usadosB.has(c.id));
  const pares = Math.min(restantesA.length, restantesB.length);

  for (let i = 0; i < pares; i++) {
    const a = restantesA[i];
    const b = restantesB[i];
    const localId = invertirLocalia ? b.id : a.id;
    const visitanteId = invertirLocalia ? a.id : b.id;
    partidos.push({
      id: `PRIMERA_INTER_${torneo}_f${fecha}_${idx++}`,
      fecha,
      categoria: 'PRIMERA',
      torneo,
      esClasico: true,
      localId,
      visitanteId,
      jugado: false,
    });
  }

  return partidos;
}

/**
 * Genera el fixture oficial según el formato real de cada categoría argentina:
 * - PRIMERA: 2 Zonas (A y B), Apertura + 1 Fecha de Clásicos + Clausura (revanchas) + 1 Fecha de Clásicos
 * - B_NACIONAL: 2 Zonas (A y B), ida y vuelta en cada zona
 * - B_METRO: Zona única, Apertura + Clausura (ida y vuelta)
 * - FEDERAL_A: 4 Zonas regionales (1, 2, 3, 4), ida y vuelta en cada zona
 */
export function generarFixtureCategoria(clubes: Club[], categoria: Categoria): Partido[] {
  const equiposCat = clubes.filter((c) => c.categoria === categoria);
  if (equiposCat.length < 2) return [];

  if (categoria === 'PRIMERA') {
    const zonaA = equiposCat.filter((c) => c.zona === 'A');
    const zonaB = equiposCat.filter((c) => c.zona === 'B');

    // Si por algún motivo no hay zonas asignadas, repartir mitad y mitad
    const a = zonaA.length > 0 ? zonaA : equiposCat.slice(0, Math.ceil(equiposCat.length / 2));
    const b = zonaB.length > 0 ? zonaB : equiposCat.slice(Math.ceil(equiposCat.length / 2));

    // Apertura: todos contra todos en cada zona + Fecha de Clásicos al cierre de la ronda
    const apA = generarUnaRueda(a.map((c) => c.id), 'PRIMERA', 'A', 1, 'APERTURA', false);
    const apB = generarUnaRueda(b.map((c) => c.id), 'PRIMERA', 'B', 1, 'APERTURA', false);
    const fechaClasicoAp = Math.max(apA.siguienteFecha, apB.siguienteFecha);
    const clasicosAp = generarFechaClasicos(a, b, fechaClasicoAp, 'APERTURA', false);

    // Clausura: revanchas con localías invertidas + Fecha de Clásicos invertida
    const inicioClausura = fechaClasicoAp + 1;
    const clA = generarUnaRueda(a.map((c) => c.id), 'PRIMERA', 'A', inicioClausura, 'CLAUSURA', true);
    const clB = generarUnaRueda(b.map((c) => c.id), 'PRIMERA', 'B', inicioClausura, 'CLAUSURA', true);
    const fechaClasicoCl = Math.max(clA.siguienteFecha, clB.siguienteFecha);
    const clasicosCl = generarFechaClasicos(a, b, fechaClasicoCl, 'CLAUSURA', true);

    return [
      ...apA.partidos,
      ...apB.partidos,
      ...clasicosAp,
      ...clA.partidos,
      ...clB.partidos,
      ...clasicosCl,
    ];
  }

  if (categoria === 'B_NACIONAL') {
    const zonaA = equiposCat.filter((c) => c.zona === 'A');
    const zonaB = equiposCat.filter((c) => c.zona === 'B');
    const a = zonaA.length > 0 ? zonaA : equiposCat.slice(0, Math.ceil(equiposCat.length / 2));
    const b = zonaB.length > 0 ? zonaB : equiposCat.slice(Math.ceil(equiposCat.length / 2));

    const idaA = generarUnaRueda(a.map((c) => c.id), 'B_NACIONAL', 'A', 1, 'REGULAR', false);
    const idaB = generarUnaRueda(b.map((c) => c.id), 'B_NACIONAL', 'B', 1, 'REGULAR', false);
    const inicioVuelta = Math.max(idaA.siguienteFecha, idaB.siguienteFecha);
    const vueltaA = generarUnaRueda(a.map((c) => c.id), 'B_NACIONAL', 'A', inicioVuelta, 'REGULAR', true);
    const vueltaB = generarUnaRueda(b.map((c) => c.id), 'B_NACIONAL', 'B', inicioVuelta, 'REGULAR', true);

    return [...idaA.partidos, ...idaB.partidos, ...vueltaA.partidos, ...vueltaB.partidos];
  }

  if (categoria === 'B_METRO') {
    const ids = equiposCat.map((c) => c.id);
    const apertura = generarUnaRueda(ids, 'B_METRO', 'UNICA', 1, 'APERTURA', false);
    const clausura = generarUnaRueda(
      ids,
      'B_METRO',
      'UNICA',
      apertura.siguienteFecha,
      'CLAUSURA',
      true
    );
    return [...apertura.partidos, ...clausura.partidos];
  }

  // FEDERAL_A: 4 zonas regionales (1, 2, 3, 4), ida y vuelta en cada zona
  const zonasFed: ZonaLiga[] = ['1', '2', '3', '4'];
  const todosPartidos: Partido[] = [];
  for (const z of zonasFed) {
    const deZona = equiposCat.filter((c) => c.zona === z);
    if (deZona.length < 2) continue;
    const ida = generarUnaRueda(deZona.map((c) => c.id), 'FEDERAL_A', z, 1, 'REGULAR', false);
    const vuelta = generarUnaRueda(
      deZona.map((c) => c.id),
      'FEDERAL_A',
      z,
      ida.siguienteFecha,
      'REGULAR',
      true
    );
    todosPartidos.push(...ida.partidos, ...vuelta.partidos);
  }
  return todosPartidos;
}

export function generarFixtureCompleto(clubes: Club[]): Partido[] {
  return [
    ...generarFixtureCategoria(clubes, 'PRIMERA'),
    ...generarFixtureCategoria(clubes, 'B_NACIONAL'),
    ...generarFixtureCategoria(clubes, 'B_METRO'),
    ...generarFixtureCategoria(clubes, 'FEDERAL_A'),
  ];
}

export function obtenerTotalFechasCategoria(
  partidos: Partido[],
  categoria: Categoria
): number {
  let max = 0;
  for (const p of partidos) {
    if (p.categoria === categoria && p.fecha > max) {
      max = p.fecha;
    }
  }
  return max || 22;
}
