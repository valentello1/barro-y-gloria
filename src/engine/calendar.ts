import {
  Club,
  Jugador,
  type BoletinMercadoSemanal,
  type Categoria,
  type EncargoScoutingFiltros,
  type FilaTabla,
  type MotivoDespido,
  type OfertaJugador,
  type PedidoScoutingIndividual,
  type RangoValoracionScouting,
  type ReporteScouting,
} from '../models';
import { obtenerPosicionClub } from './standings';

export const SEMANAS_MERCADO_INICIAL = 5;
export const SEMANAS_MERCADO_INVIERNO = 5;
export const MAX_SCOUTING_INDIVIDUAL_SEMANAL = 3;

/**
 * Cantidad de encargos de scouting por filtros simultáneos según la categoría:
 * - Primera División: 3
 * - Primera Nacional (B Nacional): 2
 * - Resto de categorías inferiores: 1
 */
export function obtenerMaxEncargosScouting(categoria: Categoria | string): number {
  if (categoria === 'PRIMERA') return 3;
  if (categoria === 'B_NACIONAL') return 2;
  return 1;
}

export function crearEncargosIniciales(categoria: Categoria): EncargoScoutingFiltros[] {
  const max = obtenerMaxEncargosScouting(categoria);
  const presets: { posicion: 'CUALQUIERA' | 'ARQ' | 'DEF' | 'MED' | 'DEL'; rango: RangoValoracionScouting }[] = [
    { posicion: 'DEL', rango: '5.8-6.4' },
    { posicion: 'DEF', rango: '5.8-6.4' },
    { posicion: 'MED', rango: '6.5-7.2' },
  ];

  return Array.from({ length: max }, (_, idx) => ({
    id: `encargo_${idx + 1}`,
    activo: false,
    posicion: presets[idx]?.posicion ?? 'CUALQUIERA',
    rangoValoracion: presets[idx]?.rango ?? '5.8-6.4',
  }));
}

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

function elegirPorHash(lista: string[], seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return lista[h % lista.length];
}

function generarNotaOjeador(jugador: Jugador): string {
  const key = `${jugador.id}_${jugador.nombre}`;

  // 1. Juveniles (<= 21 años)
  if (jugador.edad <= 21) {
    if (jugador.valoracion >= 7.2) {
      return elegirPorHash(
        [
          'Joya joven con enorme proyección: ya rinde hoy y puede multiplicar su valor.',
          'Desfachatado y con techo altísimo; los clubes grandes ya lo tienen en carpeta.',
          'Tiene una madurez impropia de su edad: titular hoy y venta millonaria mañana.',
          'Diamante en bruto que desequilibra en el uno contra uno y no le pesa la camiseta.',
        ],
        key
      );
    }
    return elegirPorHash(
      [
        'Pibe con piernas frescas y proyección, ideal para sumar minutos y crecer.',
        'Atrevido y con hambre de gloria: necesita rodaje en primera para explotar.',
        'Buen proyecto de inferiores, corre todas las pelotas y se revaloriza rápido.',
        'Joven con buen despliegue físico; todavía irregular, pero con mucho margen de mejora.',
        'Promesa interesante para darle minutos desde el banco o traerlo a préstamo.',
      ],
      key
    );
  }

  // 2. Veteranos (>= 32 años)
  if (jugador.edad >= 32) {
    if (jugador.valoracion >= 7.5) {
      return elegirPorHash(
        [
          'Referente de jerarquía y mil batallas: ordena al equipo y pesa en partidos chivos.',
          'Voz de mando en el vestuario y calidad intacta cuando quema la pelota.',
          'Campeón con chapa: compensa la falta de velocidad leyendo la jugada antes que nadie.',
          'Cacique experimentado que marca diferencias en las paradas bravas.',
        ],
        key
      );
    }
    return elegirPorHash(
      [
        'Veterano con oficio y experiencia en la categoría; conviene dosificarle las cargas.',
        'Conoce todas las mañas del fútbol argentino y no se achica de visitante.',
        'Aporta orden, temple y buen vestuario, aunque ya siente el desgaste en seguidillas.',
        'Jugador de trayectoria que sabe enfriar partidos cerrados cuando vas ganando.',
        'Rinde parejo por inteligencia táctica; ideal para partidos trabados.',
      ],
      key
    );
  }

  // 3. Edad plena (22 a 31 años) según posición y valoración
  if (jugador.posicion === 'ARQ') {
    return elegirPorHash(
      jugador.valoracion >= 7.4
        ? [
            'Arquero gana-partidos, seguro bajo los tres palos y líder desde el fondo.',
            'Reflejos felinos en el mano a mano y mucha seguridad para descolgar centros.',
            'Da tranquilidad a toda la defensa: rara vez da rebote y achica muy bien.',
            'Atajador de penales y especialista en mantener el arco en cero de visitante.',
          ]
        : [
            'Arquero cumplidor, firme en centros cruzados y rápido en el mano a mano.',
            'Seguro en pelotas aéreas y con buen saque largo para salir de contra.',
            'Sobrio bajo los palos, sin lujos pero difícil de agarrar mal parado.',
            'Arquero regular que responde cuando lo llaman y ordena bien la barrera.',
          ],
      key
    );
  }

  if (jugador.posicion === 'DEF') {
    return elegirPorHash(
      jugador.valoracion >= 7.4
        ? [
            'Defensor de jerarquía, fuerte en el juego aéreo y con salida limpia desde abajo.',
            'Impasable en los cruces: gana casi todos los duelos individuales por arriba y por abajo.',
            'Tiempista y firme en la marca; además lastima seguido en pelota parada a favor.',
            'Caudillo del fondo que corrige errores ajenos y comanda la línea defensiva.',
          ]
        : [
            'Defensor áspero, se la banca en canchas chicas y mete pierna fuerte.',
            'Firme en la marca personal y sin problemas para revolearla a la tribuna si hace falta.',
            'Fuerte en el cuerpo a cuerpo y muy concentrado en pelotas detenidas.',
            'Cumplidor en el fondo, corre toda la banda y cierra bien a las espaldas.',
            'Rústico pero efectivo: ideal para aguantar resultados en partidos friccionados.',
          ],
      key
    );
  }

  if (jugador.posicion === 'MED') {
    return elegirPorHash(
      jugador.valoracion >= 7.4
        ? [
            'Cerebro del mediocampo: maneja los tiempos del partido y tiene gran pelota parada.',
            'Volante completo que recupera, pisa el área rival y filtra pases de gol.',
            'Motor del equipo: pide la pelota siempre y aclara las jugadas más difíciles.',
            'Tiene un guante en el pie para cambiar de frente y asistir a los delanteros.',
          ]
        : [
            'Volante de gran despliegue físico, ordenado y regular los 90 minutos.',
            'Raspa en la mitad de la cancha y entrega simple al compañero mejor ubicado.',
            'Equilibra el medio, ayuda a los laterales y rara vez baja de los 6 puntos.',
            'Mediocampista incansable que presiona la salida rival todo el partido.',
            'Buena pegada de media distancia y criterio para manejar la contra.',
          ],
      key
    );
  }

  // DEL
  return elegirPorHash(
    jugador.valoracion >= 7.4
      ? [
          'Delantero letal en el área: necesita media ocasión para mandarla a guardar.',
          'Goleador de raza que se desmarca con inteligencia y define con las dos piernas.',
          'Desequilibrante en los últimos metros: te gana un partido cerrado con una genialidad.',
          'Tanque de área imposible de mover cuando aguanta de espaldas al arco.',
        ]
      : [
          'Punta picante, rápido de contraataque e incómodo para defensas pesadas.',
          'Atacante movedizo que tira diagonales constantes y presiona a los centrales.',
          'Luchador incansable arriba: baja pelotazos largos y genera faltas cerca del área.',
          'Explosivo por las bandas, encarador y con buen centro atrás.',
          'Delantero oportunista, siempre atento al rebote en el área chica.',
          'Buen juego aéreo y sacrificio para dar una mano en la primera presión.',
        ],
    key
  );
}

/**
 * Convierte el número de semana del calendario (1, 2, 3...) en "Semana X / Mes".
 */
export function formatearSemanaMes(semanaCalendario: number): string {
  const idx = Math.max(0, semanaCalendario - 1);
  const semanaDelMes = (idx % 4) + 1;
  const mes = MESES[Math.floor(idx / 4) % MESES.length];
  return `Semana ${semanaDelMes} / ${mes}`;
}

function coincideRangoValoracion(
  valoracion: number,
  rango: RangoValoracionScouting
): boolean {
  switch (rango) {
    case 'CUALQUIERA':
      return true;
    case '5.0-5.7':
      return valoracion >= 4.8 && valoracion <= 5.8;
    case '5.8-6.4':
      return valoracion >= 5.7 && valoracion <= 6.5;
    case '6.5-7.2':
      return valoracion >= 6.4 && valoracion <= 7.3;
    case '7.3+':
      return valoracion >= 7.2;
  }
}

function crearReporteDesdeJugador(
  jugador: Jugador,
  club: Club,
  semana: number,
  origen: 'FILTROS' | 'EQUIPO'
): ReporteScouting {
  const nota = generarNotaOjeador(jugador);
  return {
    id: `scout_${origen.toLowerCase()}_s${semana}_${jugador.id}`,
    jugadorId: jugador.id,
    semana,
    origen,
    jugadorNombre: jugador.nombre,
    posicion: jugador.posicion,
    edad: jugador.edad,
    valoracion: jugador.valoracion,
    valorMercado: jugador.valorMercado,
    salarioSemanal: jugador.salarioSemanal,
    clubOrigenId: club.id,
    clubOrigenNombre: club.nombre,
    clubOrigenSigla: club.sigla,
    clubOrigenColorPrimario: club.colorPrimario,
    clubOrigenColorSecundario: club.colorSecundario,
    clubOrigenPatronEscudo: club.patronEscudo,
    clubOrigenEscudoUrl: club.escudoUrl,
    notaOjeador: nota,
  };
}

/**
 * Procesa el scouting al avanzar 1 semana:
 * 1) Completa los ojeos individuales por equipo (hasta 3 pedidos).
 * 2) Por cada encargo de filtros activo (hasta 2 en B Nacional, 3 en Primera, 1 en inferiores),
 *    trae 3 a 4 jugadores nuevos que coincidan.
 */
export function procesarScoutingSemanal(params: {
  semanaCalendario: number;
  clubUsuarioId: string;
  clubes: Club[];
  encargosFiltros: EncargoScoutingFiltros[];
  pedidosIndividuales: PedidoScoutingIndividual[];
  jugadoresYaOjeadosIds: Set<string>;
}): ReporteScouting[] {
  const {
    semanaCalendario,
    clubUsuarioId,
    clubes,
    encargosFiltros,
    pedidosIndividuales,
    jugadoresYaOjeadosIds,
  } = params;

  const nuevosReportes: ReporteScouting[] = [];
  const ojeadosEstaSemana = new Set<string>(jugadoresYaOjeadosIds);

  // 1. Pedidos individuales por equipo
  for (const pedido of pedidosIndividuales) {
    const club = clubes.find((c) => c.id === pedido.clubId);
    const jugador = club?.obtenerJugador(pedido.jugadorId);
    if (!club || !jugador) continue;
    if (ojeadosEstaSemana.has(jugador.id)) continue;

    ojeadosEstaSemana.add(jugador.id);
    nuevosReportes.push(
      crearReporteDesdeJugador(jugador, club, semanaCalendario, 'EQUIPO')
    );
  }

  // 2. Cada encargo por filtros activo trae 3 a 4 jugadores
  const otrosClubes = clubes.filter((c) => c.id !== clubUsuarioId);

  for (const encargo of encargosFiltros) {
    if (!encargo.activo) continue;

    const candidatos = otrosClubes.flatMap((club) =>
      club.plantel
        .filter((j) => {
          if (ojeadosEstaSemana.has(j.id)) return false;
          if (encargo.posicion !== 'CUALQUIERA' && j.posicion !== encargo.posicion) {
            return false;
          }
          return coincideRangoValoracion(j.valoracion, encargo.rangoValoracion);
        })
        .map((jugador) => ({ jugador, club }))
    );

    for (let i = candidatos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidatos[i], candidatos[j]] = [candidatos[j], candidatos[i]];
    }

    const cantidad = Math.random() < 0.5 ? 3 : 4;
    const elegidos = candidatos.slice(0, cantidad);

    for (const { jugador, club } of elegidos) {
      ojeadosEstaSemana.add(jugador.id);
      nuevosReportes.push(
        crearReporteDesdeJugador(jugador, club, semanaCalendario, 'FILTROS')
      );
    }
  }

  return nuevosReportes;
}

const NIVEL_CATEGORIA: Record<Categoria, number> = {
  FEDERAL_A: 1,
  B_METRO: 2,
  B_NACIONAL: 3,
  PRIMERA: 4,
};

/**
 * Genera entre 1 y 3 ofertas semanales por distintos jugadores del plantel del usuario,
 * aplicando criterio económico y deportivo realista (solo ofertan clubes que pueden pagarlo
 * y cuya categoría tiene sentido para ese jugador).
 */
export function generarOfertasSemanales(params: {
  semana: number;
  clubUsuario: Club;
  clubes: Club[];
}): OfertaJugador[] {
  const { semana, clubUsuario, clubes } = params;
  if (clubUsuario.plantel.length <= 12) return [];

  const roll = Math.random();
  const cantidadOfertas = roll < 0.25 ? 1 : roll < 0.7 ? 2 : 3;

  const propiosVendibles = clubUsuario.plantel.filter((j) => !j.esPrestamo);
  if (propiosVendibles.length === 0) return [];
  const ordenados = [...propiosVendibles].sort((a, b) => b.valoracion - a.valoracion);
  const top12 = ordenados.slice(0, Math.min(12, ordenados.length));
  const idsPool = new Set(top12.map((j) => j.id));
  // Aseguramos que TODOS los jugadores marcados como transferibles entren al pool de ofertas
  const transferiblesExtra = propiosVendibles.filter(
    (j) => j.esTransferible && !idsPool.has(j.id)
  );
  const poolJugadores = [...top12, ...transferiblesExtra];
  const nivelUsuario = NIVEL_CATEGORIA[clubUsuario.categoria];
  const ofertas: OfertaJugador[] = [];

  for (let i = 0; i < cantidadOfertas && poolJugadores.length > 0; i++) {
    // Los jugadores marcados como TRANSFERIBLES tienen 6x más probabilidad de recibir ofertas
    const pesos = poolJugadores.map((j) => (j.esTransferible ? 6.0 : 1.0));
    const totalPesos = pesos.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalPesos;
    let idxJugador = poolJugadores.length - 1;
    for (let k = 0; k < poolJugadores.length; k++) {
      r -= pesos[k];
      if (r <= 0) {
        idxJugador = k;
        break;
      }
    }
    const objetivo = poolJugadores.splice(idxJugador, 1)[0];
    const esSuplenteOTransferible =
      Boolean(objetivo.esTransferible) ||
      objetivo.valoracion <= clubUsuario.valoracionGeneral - 0.25;

    // Filtrar clubes oferentes realistas:
    // 1) Deben tener presupuesto suficiente para afrontar el pase
    // 2) Nivel deportivo acorde: un gigante (ej. River 8.1) NO oferta por un 5.0 de B Metro
    // 3) Diferencia máxima de 1 categoría hacia abajo (solo suplentes/transferibles) o hacia arriba (solo figuras/pibes)
    const esJuvenilPromesa = objetivo.edad <= 21;
    const minPresRatio = objetivo.esTransferible ? 0.62 : 0.75;
    const oferentesValidos = clubes.filter((c) => {
      if (c.id === clubUsuario.id) return false;
      const nivelOferente = NIVEL_CATEGORIA[c.categoria];
      if (nivelOferente < nivelUsuario - 1) return false;
      if (nivelOferente > nivelUsuario + 1) return false;
      if (nivelOferente < nivelUsuario && !esSuplenteOTransferible) return false;
      if (c.presupuestoFichajes < objetivo.valorMercado * minPresRatio) return false;

      // Criterio de nivel deportivo: el jugador debe rendir cerca del promedio del club interesado
      const margenNivel = esJuvenilPromesa ? 0.75 : 0.45;
      if (objetivo.valoracion < c.valoracionGeneral - margenNivel) return false;

      return true;
    });

    if (oferentesValidos.length === 0) continue;

    const clubOferente =
      oferentesValidos[Math.floor(Math.random() * oferentesValidos.length)];

    // Los jugadores jóvenes (<=22) con buena proyección reciben ofertas más altas (115% a 145%)
    const esJovenBuenaProyeccion =
      objetivo.edad <= 22 && objetivo.valoracion >= clubUsuario.valoracionGeneral - 0.35;
    const factor = esJovenBuenaProyeccion
      ? 1.15 + Math.random() * 0.3
      : 0.9 + Math.random() * 0.28;
    const paso = objetivo.valorMercado >= 1_000_000 ? 25_000 : 5_000;
    const montoTopeClub = Math.max(
      25_000,
      Math.floor((clubOferente.presupuestoFichajes * 0.95) / paso) * paso
    );
    const montoOfrecido = Math.min(
      montoTopeClub,
      Math.max(25_000, Math.round((objetivo.valorMercado * factor) / paso) * paso)
    );

    ofertas.push({
      id: `oferta_s${semana}_${i}_${objetivo.id}_${Math.floor(Math.random() * 1000)}`,
      semana,
      jugadorId: objetivo.id,
      jugadorNombre: objetivo.nombre,
      edad: objetivo.edad,
      posicion: objetivo.posicion,
      valoracion: objetivo.valoracion,
      clubOferenteId: clubOferente.id,
      clubOferenteNombre: clubOferente.nombre,
      clubOferenteSigla: clubOferente.sigla,
      clubOferenteColorPrimario: clubOferente.colorPrimario,
      clubOferenteColorSecundario: clubOferente.colorSecundario,
      clubOferentePatronEscudo: clubOferente.patronEscudo,
      clubOferenteEscudoUrl: clubOferente.escudoUrl,
      montoOfrecido,
      salarioLiberado: objetivo.salarioSemanal,
      estado: 'PENDIENTE',
    });
  }

  return ofertas;
}

/**
 * Arma el boletín semanal durante la ventana de mercado de pases (5 semanas).
 */
export function generarBoletinMercado(params: {
  semanaMercado: number;
  clubUsuario: Club;
  clubes: Club[];
  nuevosReportes: ReporteScouting[];
}): BoletinMercadoSemanal {
  const { semanaMercado, clubUsuario, clubes, nuevosReportes } = params;
  const nuevasOfertas = generarOfertasSemanales({
    semana: semanaMercado,
    clubUsuario,
    clubes,
  });

  return {
    semanaMercado,
    etiquetaFecha: formatearSemanaMes(semanaMercado),
    nuevosReportes,
    nuevasOfertas,
  };
}

/**
 * Evalúa si la comisión directiva decide echar al DT por racha negativa o mal rendimiento general.
 */
export function evaluarDespidoDT(params: {
  clubUsuario: Club;
  tablaBNacional: FilaTabla[];
  derrotasConsecutivas: number;
}): MotivoDespido | null {
  const { clubUsuario, tablaBNacional, derrotasConsecutivas } = params;
  const posicion = obtenerPosicionClub(tablaBNacional, clubUsuario.id);
  const fila = tablaBNacional.find((f) => f.clubId === clubUsuario.id);
  const pj = fila?.pj ?? 0;
  const pts = fila?.pts ?? 0;
  const efectividad = pj > 0 ? pts / (pj * 3) : 1;

  if (derrotasConsecutivas >= 5) {
    return {
      titulo: '¡FIN DE CICLO! 5 DERROTAS AL HILO',
      detalle:
        'La comisión directiva perdió la paciencia tras cinco caídas consecutivas. La hinchada pidió tu renuncia en el alambrado y el presidente decidió buscarte reemplazo.',
      derrotasConsecutivas,
      posicionFinal: posicion,
    };
  }

  if (derrotasConsecutivas >= 4 && posicion >= 10) {
    return {
      titulo: 'LA DIRIGENCIA TE BAJÓ EL PULGAR',
      detalle: `Cuatro derrotas seguidas y el equipo hundido en el puesto ${posicion}°. La dirigencia de ${clubUsuario.nombre} resolvió dar un golpe de timón.`,
      derrotasConsecutivas,
      posicionFinal: posicion,
    };
  }

  if (pj >= 8) {
    const umbralMalo =
      clubUsuario.objetivo === 'ASCENSO'
        ? posicion >= 9 && efectividad < 0.34
        : clubUsuario.objetivo === 'REDUCIDO'
          ? posicion >= 11 && efectividad < 0.28
          : posicion === 12 && efectividad < 0.22;

    if (umbralMalo) {
      return {
        titulo: 'DESPEDIDO POR MALA CAMPAÑA',
        detalle: `Después de ${pj} fechas, ${clubUsuario.nombre} marcha ${posicion}° con apenas ${pts} puntos (${Math.round(
          efectividad * 100
        )}% de efectividad), muy lejos del objetivo pactado.`,
        derrotasConsecutivas,
        posicionFinal: posicion,
      };
    }
  }

  return null;
}
