import {
  Club,
  Jugador,
  type EventoAleatorio,
  type JugadorData,
  type ModificadoresFechaEvento,
  type Posicion,
  type TipoEventoAleatorio,
} from '../models';

export const MODIFICADORES_NEUTROS: ModificadoresFechaEvento = {
  bonusGeneral: 0,
  factorGoles: 1,
  desgasteExtra: 0,
  aPuertasCerradas: false,
  bonusConcurrencia: 0,
};

const NOMBRES_PIBES = [
  'Bautista', 'Thiago', 'Santino', 'Mateo', 'Tiziano', 'Benjamín', 'Valentino', 'Gael', 'Tobías', 'Luca',
];
const APELLIDOS_PIBES = [
  'Ledesma', 'Ferreyra', 'Gómez', 'Pereyra', 'Molina', 'Almada', 'Acosta', 'Paz', 'Bustos', 'Herrera',
];

function crearJuvenilReserva(club: Club, semana: number): JugadorData {
  const n = NOMBRES_PIBES[Math.floor(Math.random() * NOMBRES_PIBES.length)];
  const a = APELLIDOS_PIBES[Math.floor(Math.random() * APELLIDOS_PIBES.length)];
  const posiciones: Posicion[] = ['DEF', 'MED', 'DEL', 'ARQ'];
  const posicion = posiciones[Math.floor(Math.random() * 3)]; // Mayormente campo
  const edad = Math.random() < 0.5 ? 18 : 19;

  let baseVal = 5.4;
  if (club.categoria === 'PRIMERA') baseVal = 6.7;
  else if (club.categoria === 'B_NACIONAL') baseVal = 5.7;
  else if (club.categoria === 'B_METRO') baseVal = 5.0;
  else baseVal = 4.6;

  const valoracion = Math.round((baseVal + (Math.random() * 0.5 - 0.1)) * 10) / 10;

  return {
    id: `${club.id}_pibe_s${semana}_${Math.floor(Math.random() * 9999)}`,
    nombre: `${n} ${a}`,
    edad,
    posicion,
    valoracion,
    energia: 98,
    semanasLesionado: 0,
    clubId: club.id,
    salarioAcordado: club.categoria === 'PRIMERA' ? 1_200 : 700,
  };
}

/**
 * Genera un evento aleatorio típico del fútbol argentino (~52% por fecha, 70% en clásicos,
 * y garantizado si pasaron 2 fechas seguidas sin eventos).
 */
export function generarEventoAleatorioSemanal(params: {
  clubUsuario: Club;
  esLocalProximo: boolean;
  esClasicoProximo: boolean;
  semanaCalendario: number;
  semanasSinEvento?: number;
  juvenilesOfrecidosTemporada?: number;
  conteoEventosTemporada?: Partial<Record<TipoEventoAleatorio, number>>;
  ultimoTipoEvento?: TipoEventoAleatorio | null;
}): EventoAleatorio | null {
  const {
    clubUsuario,
    esLocalProximo,
    esClasicoProximo,
    semanaCalendario,
    semanasSinEvento = 0,
    juvenilesOfrecidosTemporada = 0,
    conteoEventosTemporada = {},
    ultimoTipoEvento = null,
  } = params;

  // Garantía: si pasaron 2 fechas seguidas sin evento, dispara seguro; si no, 46% (65% en clásico)
  const forzar = semanasSinEvento >= 2;
  const prob = esClasicoProximo ? 0.65 : 0.46;
  if (!forzar && Math.random() > prob) return null;

  const sanos = clubUsuario.plantel.filter((j) => !j.noDisponible);
  const jugadorRandom =
    sanos.length > 0 ? sanos[Math.floor(Math.random() * sanos.length)] : undefined;

  const veces = (t: TipoEventoAleatorio) => conteoEventosTemporada[t] ?? 0;

  const candidatos: TipoEventoAleatorio[] = ['ASADO', 'DILUVIO_BARRO'];

  // Banderazo aleatorio poco frecuente (máximo 1 por temporada, los clásicos ya tienen el suyo)
  if (!esClasicoProximo && veces('BANDERAZO') < 1 && Math.random() < 0.35) {
    candidatos.push('BANDERAZO');
  }

  // Campaña de socios limitada a máximo 2 veces por temporada
  if (veces('CAMPANA_SOCIOS') < 2) {
    candidatos.push('CAMPANA_SOCIOS');
  }

  // Máximo 3 juveniles recomendados por temporada
  if (juvenilesOfrecidosTemporada < 3 && Math.random() < 0.45) {
    candidatos.push('PIBE_INFERIORES');
  }

  if (jugadorRandom) {
    candidatos.push('BOLICHE', 'CRUCE_ENTRENAMIENTO');
  }

  if (clubUsuario.presupuestoFichajes < 0 && veces('HUELGA_PREMIOS') < 2) {
    candidatos.push('HUELGA_PREMIOS');
  }

  // Micro roto SOLO para ascenso de visitante y máximo 2 veces por temporada
  if (clubUsuario.categoria !== 'PRIMERA' && !esLocalProximo && veces('MICRO_ROTO') < 2) {
    candidatos.push('MICRO_ROTO');
  }

  if (esLocalProximo && veces('PUERTAS_CERRADAS') < 2) {
    candidatos.push('PUERTAS_CERRADAS');
  }

  // Evitar repetir exactamente el mismo evento dos veces seguidas
  const sinRepetir = candidatos.filter((t) => t !== ultimoTipoEvento);
  const poolFinal = sinRepetir.length > 0 ? sinRepetir : candidatos;

  const tipo = poolFinal[Math.floor(Math.random() * poolFinal.length)];
  const id = `ev_${tipo}_${semanaCalendario}_${Math.floor(Math.random() * 1000)}`;

  switch (tipo) {
    case 'BOLICHE': {
      const j = jugadorRandom!;
      return {
        id,
        tipo,
        categoriaVisual: 'VESTUARIO',
        titulo: '¡ESCRACHE EN EL BOLICHE!',
        subtitulo: 'SALIDA NOCTURNA ANTES DEL PARTIDO',
        descripcion: 'Lo engancharon saliendo a las 5 AM y llegó fusilado a la práctica.',
        detalleEfecto: 'Elegí cómo actuás:',
        jugadorAfectadoId: j.id,
        jugadorAfectadoNombre: j.nombre,
        jugadorAfectadoPosicion: j.posicion,
        opciones: [
          {
            id: 'SANCIONAR',
            label: 'Sancionarlo 1 fecha',
            descripcion: 'No juega esta fecha. El resto del plantel suma +4% energía.',
            estilo: 'PELIGRO',
          },
          {
            id: 'DEJAR_JUGAR',
            label: 'Dejarlo jugar igual',
            descripcion: 'Queda disponible, pero pierde -35% de energía.',
            estilo: 'NEUTRO',
          },
        ],
      };
    }

    case 'ASADO':
      return {
        id,
        tipo,
        categoriaVisual: 'MISTICA',
        titulo: 'ASADO EN EL PREDIO',
        subtitulo: 'GRAN CLIMA EN EL VESTUARIO',
        descripcion: 'El capitán armó un asado grupal tras el entrenamiento.',
        detalleEfecto: 'Todo el plantel: +10% energía y +0.2 general esta fecha.',
      };

    case 'CRUCE_ENTRENAMIENTO': {
      const j = jugadorRandom!;
      return {
        id,
        tipo,
        categoriaVisual: 'VESTUARIO',
        titulo: '¡CRUCE EN LA PRÁCTICA!',
        subtitulo: 'PATADA FUERTE Y EMPUJONES',
        descripcion: 'Fue con los tapones de punta y casi se agarra a las piñas en el reducido.',
        detalleEfecto: 'Elegí cómo resolverlo:',
        jugadorAfectadoId: j.id,
        jugadorAfectadoNombre: j.nombre,
        jugadorAfectadoPosicion: j.posicion,
        opciones: [
          {
            id: 'SEPARAR',
            label: 'Sancionarlo 1 fecha',
            descripcion: 'Queda afuera 1 fecha para calmar el vestuario.',
            estilo: 'PELIGRO',
          },
          {
            id: 'ARREGLAR',
            label: 'Arreglarlo adentro',
            descripcion: 'Sigue disponible, pero termina golpeado (-18% energía).',
            estilo: 'NEUTRO',
          },
        ],
      };
    }

    case 'HUELGA_PREMIOS':
      return {
        id,
        tipo,
        categoriaVisual: 'ECONOMIA',
        titulo: 'HUELGA POR PREMIOS',
        subtitulo: 'CAJA EN ROJO',
        descripcion: 'Por el presupuesto negativo, el plantel no entrenó un día.',
        detalleEfecto: 'Penalización: -0.3 al rendimiento general esta fecha.',
      };

    case 'DILUVIO_BARRO':
      return {
        id,
        tipo,
        categoriaVisual: 'CLIMA',
        titulo: '¡DILUVIO Y BARRIAL!',
        subtitulo: 'CANCHA PESADÍSIMA',
        descripcion: 'Llovió toda la madrugada y el campo está lleno de charcos.',
        detalleEfecto: 'Partido con menos goles y +6% de desgaste físico.',
      };

    case 'MICRO_ROTO':
      return {
        id,
        tipo,
        categoriaVisual: 'CLIMA',
        titulo: '¡SE ROMPIÓ EL MICRO!',
        subtitulo: 'VARADOS EN LA RUTA',
        descripcion: 'El micro pinchó camino al estadio y llegaron sobre la hora.',
        detalleEfecto: 'Todo el plantel arranca con -6% de energía.',
      };

    case 'PUERTAS_CERRADAS':
      return {
        id,
        tipo,
        categoriaVisual: 'ECONOMIA',
        titulo: 'A PUERTAS CERRADAS',
        subtitulo: 'SANCIÓN POR BENGALAS',
        descripcion: 'Clausuraron las tribunas: jugás de local sin público.',
        detalleEfecto: 'Recaudación $0 esta fecha (baja el operativo policial).',
      };

    case 'CAMPANA_SOCIOS': {
      const ingreso =
        clubUsuario.categoria === 'PRIMERA'
          ? 140_000
          : clubUsuario.categoria === 'B_NACIONAL'
            ? 45_000
            : 25_000;
      return {
        id,
        tipo,
        categoriaVisual: 'ECONOMIA',
        titulo: '¡CAMPAÑA DE SOCIOS!',
        subtitulo: 'ÉXITO TOTAL EN LA SEDE',
        descripcion: 'La rifa y campaña de nuevos socios explotó en el barrio.',
        detalleEfecto: `+3 Popularidad y +$${ingreso.toLocaleString('es-AR')} a Fichajes.`,
      };
    }

    case 'PIBE_INFERIORES': {
      const pibe = crearJuvenilReserva(clubUsuario, semanaCalendario);
      return {
        id,
        tipo,
        categoriaVisual: 'MISTICA',
        titulo: '¡UN PIBE PIDE PISTA!',
        subtitulo: 'LA ROMPE EN RESERVA',
        descripcion: 'El coordinador de inferiores recomienda subirlo al plantel profesional.',
        detalleEfecto: `Sueldo mínimo: $${(pibe.salarioAcordado ?? 700).toLocaleString('es-AR')}/sem (pase gratis).`,
        juvenilPropuesto: pibe,
        opciones: [
          {
            id: 'SUBIR_PIBE',
            label: `Subir a ${pibe.nombre}`,
            descripcion: `Se suma ya al plantel (${pibe.posicion} • Val. ${pibe.valoracion.toFixed(1)}).`,
            estilo: 'PRIMARIO',
          },
          {
            id: 'DEJAR_RESERVA',
            label: 'Dejarlo en Reserva',
            descripcion: 'Mantenés tu plantel actual sin cambios.',
            estilo: 'NEUTRO',
          },
        ],
      };
    }

    case 'BANDERAZO':
      return {
        id,
        tipo,
        categoriaVisual: 'MISTICA',
        titulo: '¡BANDERAZO DE LA HINCHADA!',
        subtitulo: 'LOCURA EN LA PREVIA',
        descripcion: 'La gente copó el predio con bombos y trapos antes del partido.',
        detalleEfecto: '+0.35 general esta fecha (+15% público si jugás de local).',
      };
  }
}

/**
 * Aplica las consecuencias del evento elegido sobre el club y devuelve los modificadores
 * que se usarán en la próxima simulación de partido.
 */
export function aplicarEventoAleatorio(params: {
  evento: EventoAleatorio;
  opcionId?: string;
  clubUsuario: Club;
}): {
  clubActualizado: Club;
  modificadores: ModificadoresFechaEvento;
} {
  const { evento, opcionId, clubUsuario } = params;
  const club = clubUsuario.clonar();
  const mod: ModificadoresFechaEvento = { ...MODIFICADORES_NEUTROS };

  switch (evento.tipo) {
    case 'BOLICHE': {
      const j = evento.jugadorAfectadoId
        ? club.obtenerJugador(evento.jugadorAfectadoId)
        : undefined;
      if (opcionId === 'SANCIONAR' && j) {
        j.semanasSancionado = Math.max(1, j.semanasSancionado);
        club.plantel.forEach((p) => {
          if (p.id !== j.id && !p.noDisponible) p.ajustarEnergia(4);
        });
      } else if (j) {
        j.ajustarEnergia(-35);
      }
      break;
    }

    case 'ASADO':
      club.plantel.forEach((j) => {
        if (!j.noDisponible) j.ajustarEnergia(10);
      });
      mod.bonusGeneral = 0.2;
      mod.etiquetaActiva = '🥩 Asado grupal (+0.2)';
      break;

    case 'CRUCE_ENTRENAMIENTO': {
      const j = evento.jugadorAfectadoId
        ? club.obtenerJugador(evento.jugadorAfectadoId)
        : undefined;
      if (opcionId === 'SEPARAR' && j) {
        j.semanasSancionado = Math.max(1, j.semanasSancionado);
      } else if (j) {
        j.ajustarEnergia(-18);
      }
      break;
    }

    case 'HUELGA_PREMIOS':
      mod.bonusGeneral = -0.3;
      mod.etiquetaActiva = '⚠ Huelga de premios (-0.3)';
      break;

    case 'DILUVIO_BARRO':
      mod.factorGoles = 0.74;
      mod.desgasteExtra = 6;
      mod.etiquetaActiva = '🌧️ Cancha con barro';
      break;

    case 'MICRO_ROTO':
      club.plantel.forEach((j) => {
        if (!j.noDisponible) j.ajustarEnergia(-6);
      });
      mod.etiquetaActiva = '🚌 Micro roto (-6% energía)';
      break;

    case 'PUERTAS_CERRADAS':
      mod.aPuertasCerradas = true;
      mod.etiquetaActiva = '🚪 A puertas cerradas';
      break;

    case 'CAMPANA_SOCIOS': {
      const ingreso =
        club.categoria === 'PRIMERA'
          ? 140_000
          : club.categoria === 'B_NACIONAL'
            ? 45_000
            : 25_000;
      club.popularidad = Math.min(100, club.popularidad + 3);
      club.presupuestoFichajes += ingreso;
      break;
    }

    case 'PIBE_INFERIORES':
      if (opcionId === 'SUBIR_PIBE' && evento.juvenilPropuesto) {
        club.plantel.push(new Jugador(evento.juvenilPropuesto));
      }
      break;

    case 'BANDERAZO':
      mod.bonusGeneral = 0.35;
      mod.bonusConcurrencia = 0.15;
      mod.etiquetaActiva = '🔥 Banderazo (+0.35)';
      break;
  }

  return { clubActualizado: club, modificadores: mod };
}
