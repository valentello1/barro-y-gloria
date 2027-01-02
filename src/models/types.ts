export type Posicion = 'ARQ' | 'DEF' | 'MED' | 'DEL';

export type Categoria = 'PRIMERA' | 'B_NACIONAL' | 'B_METRO' | 'FEDERAL_A';

export type ZonaLiga = 'UNICA' | 'A' | 'B' | '1' | '2' | '3' | '4';

export type ObjetivoClub = 'ASCENSO' | 'REDUCIDO' | 'MITAD_TABLA' | 'PERMANENCIA';

export type PatronEscudo = 'BASTONES' | 'FRANJA' | 'BANDA' | 'MITADES' | 'CRUZ';

export type EstadoFisico = 'OPTIMO' | 'CANSADO' | 'ENTRE_ALGODONES';

export type EnfoqueEntrenamiento =
  | 'INTENSIDAD_FISICA'
  | 'TACTICA_DEFENSIVA'
  | 'TACTICA_OFENSIVA'
  | 'RECUPERACION';

export type Formacion = '4-4-2' | '4-3-3' | '5-3-2' | '4-2-3-1' | '4-3-1-2' | '3-4-3';

export type PosturaTactica = 'DEFENSIVO_RUSTICO' | 'EQUILIBRADO' | 'OFENSIVO';

export interface JugadorData {
  id: string;
  nombre: string;
  edad: number;
  posicion: Posicion;
  valoracion: number;
  energia: number;
  semanasLesionado: number;
  semanasSancionado?: number;
  clubId: string;
  categoriaClub?: Categoria;
  salarioAcordado?: number;
  aniosContrato?: number;
  esTransferible?: boolean;
  esPrestamo?: boolean;
  clubPropietarioNombre?: string;
}

export interface ClubData {
  id: string;
  nombre: string;
  sigla: string;
  colorPrimario: string;
  colorSecundario: string;
  patronEscudo: PatronEscudo;
  escudoUrl?: string;
  categoria: Categoria;
  zona?: ZonaLiga;
  rivalClasicoId?: string;
  popularidad: number;
  capacidadEstadio: number;
  presupuestoFichajes: number;
  presupuestoSalarial: number;
  objetivo: ObjetivoClub;
  plantel: JugadorData[];
}

export interface ConfigTactica {
  entrenamiento: EnfoqueEntrenamiento;
  formacion: Formacion;
  postura: PosturaTactica;
  titularesIds: string[];
}

export interface GolEvento {
  minuto: number;
  jugadorId: string;
  jugadorNombre: string;
  clubId: string;
}

export interface Partido {
  id: string;
  fecha: number;
  categoria: Categoria;
  zona?: ZonaLiga;
  torneo?: 'APERTURA' | 'CLAUSURA' | 'REGULAR';
  esClasico?: boolean;
  localId: string;
  visitanteId: string;
  jugado: boolean;
  golesLocal?: number;
  golesVisitante?: number;
  penalesLocal?: number;
  penalesVisitante?: number;
  etiquetaInstancia?: string;
  goleadores?: GolEvento[];
  figura?: {
    jugadorId: string;
    jugadorNombre: string;
    clubId: string;
    puntaje: number;
  };
}

export interface FilaTabla {
  clubId: string;
  clubNombre: string;
  clubSigla: string;
  colorPrimario: string;
  colorSecundario: string;
  patronEscudo: PatronEscudo;
  escudoUrl?: string;
  pj: number;
  g: number;
  e: number;
  p: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
}

export interface EventoMedico {
  jugadorId: string;
  jugadorNombre: string;
  posicion: Posicion;
  tipo: 'NUEVA_LESION' | 'RECUPERADO';
  semanas?: number;
  motivo?: string;
}

export interface BalanceSemanal {
  esLocal: boolean;
  recaudacionEntradas: number;
  espectadoresEstimados: number;
  operativoPolicial: number;
  costoViaje: number;
  masaSalarial: number;
  saldoNeto: number;
  presupuestoAnterior: number;
  presupuestoNuevo: number;
}

export interface ResumenFechaUsuario {
  fecha: number;
  partido: Partido;
  esLocal: boolean;
  rivalId: string;
  rivalNombre: string;
  eventosMedicos: EventoMedico[];
  balance: BalanceSemanal;
  progresiones: {
    jugadorNombre: string;
    delta: number;
    nuevaValoracion: number;
  }[];
}

export type RangoValoracionScouting =
  | 'CUALQUIERA'
  | '5.0-5.7'
  | '5.8-6.4'
  | '6.5-7.2'
  | '7.3+';

export interface EncargoScoutingFiltros {
  id: string;
  activo: boolean;
  posicion: 'CUALQUIERA' | Posicion;
  rangoValoracion: RangoValoracionScouting;
}

export interface PedidoScoutingIndividual {
  jugadorId: string;
  clubId: string;
  jugadorNombre: string;
  posicion: Posicion;
  edad: number;
  clubNombre: string;
}

export interface ReporteScouting {
  id: string;
  jugadorId: string;
  semana: number;
  origen: 'FILTROS' | 'EQUIPO';
  jugadorNombre: string;
  posicion: Posicion;
  edad: number;
  valoracion: number;
  valorMercado: number;
  salarioSemanal: number;
  clubOrigenId: string;
  clubOrigenNombre: string;
  clubOrigenSigla: string;
  clubOrigenColorPrimario: string;
  clubOrigenColorSecundario: string;
  clubOrigenPatronEscudo: PatronEscudo;
  clubOrigenEscudoUrl?: string;
  notaOjeador: string;
}

export interface OfertaJugador {
  id: string;
  semana: number;
  jugadorId: string;
  jugadorNombre: string;
  edad: number;
  posicion: Posicion;
  valoracion: number;
  clubOferenteId: string;
  clubOferenteNombre: string;
  clubOferenteSigla: string;
  clubOferenteColorPrimario: string;
  clubOferenteColorSecundario: string;
  clubOferentePatronEscudo: PatronEscudo;
  clubOferenteEscudoUrl?: string;
  montoOfrecido: number;
  salarioLiberado: number;
  estado: 'PENDIENTE' | 'ACEPTADA' | 'RECHAZADA';
}

export interface BoletinMercadoSemanal {
  semanaMercado: number;
  etiquetaFecha: string;
  nuevosReportes: ReporteScouting[];
  nuevasOfertas: OfertaJugador[];
}

export interface MotivoDespido {
  titulo: string;
  detalle: string;
  derrotasConsecutivas: number;
  posicionFinal: number;
}

export type TipoEventoAleatorio =
  | 'BOLICHE'
  | 'ASADO'
  | 'CRUCE_ENTRENAMIENTO'
  | 'HUELGA_PREMIOS'
  | 'DILUVIO_BARRO'
  | 'MICRO_ROTO'
  | 'PUERTAS_CERRADAS'
  | 'CAMPANA_SOCIOS'
  | 'PIBE_INFERIORES'
  | 'BANDERAZO'
  | 'MOLESTIA_ENTRADA_CALOR'
  | 'ARBITRO_POLEMICO'
  | 'BRUJA_TRIBUNA'
  | 'AUTO_QUEMADO';

export interface ModificadoresFechaEvento {
  bonusGeneral: number;
  factorGoles: number;
  desgasteExtra: number;
  aPuertasCerradas: boolean;
  bonusConcurrencia: number;
  etiquetaActiva?: string;
}

export interface OpcionEventoAleatorio {
  id: string;
  label: string;
  descripcion: string;
  estilo: 'PRIMARIO' | 'PELIGRO' | 'NEUTRO';
}

export interface EventoAleatorio {
  id: string;
  tipo: TipoEventoAleatorio;
  categoriaVisual: 'VESTUARIO' | 'CLIMA' | 'ECONOMIA' | 'MISTICA';
  titulo: string;
  subtitulo: string;
  descripcion: string;
  detalleEfecto: string;
  jugadorAfectadoId?: string;
  jugadorAfectadoNombre?: string;
  jugadorAfectadoPosicion?: Posicion;
  juvenilPropuesto?: JugadorData;
  imagenUrl?: string;
  imagenEtiqueta?: string;
  imagenPie?: string;
  opciones?: OpcionEventoAleatorio[];
}

export interface CruceEliminatorio {
  localId: string;
  visitanteId: string;
  etiqueta?: string;
}

export interface ResultadoCruceEliminatorio {
  ronda: string;
  localId: string;
  localNombre: string;
  visitanteId: string;
  visitanteNombre: string;
  golesLocal: number;
  golesVisitante: number;
  penalesLocal?: number;
  penalesVisitante?: number;
  ganadorId: string;
}

export type FasePostTemporada =
  | 'INICIO_FINAL_Y_OCTAVOS'
  | 'CUARTOS'
  | 'SEMIS'
  | 'FINAL'
  | 'TERMINADO';

export interface EstadoPostTemporada {
  categoria: Categoria;
  fase: FasePostTemporada;
  etiquetaFase: string;
  cruceUsuario: CruceEliminatorio | null;
  otrosCruces: CruceEliminatorio[];
  campeon1Id?: string;
  perdedorFinal1Id?: string;
  campeon2Id?: string;
  usuarioEliminado: boolean;
  usuarioAscendio: boolean;
  usuarioSalioCampeon: boolean;
  historial: ResultadoCruceEliminatorio[];
}

export type RondaCopaArgentina =
  | '32AVOS'
  | '16AVOS'
  | 'OCTAVOS'
  | 'CUARTOS'
  | 'SEMIS'
  | 'FINAL'
  | 'TERMINADA';

export interface EstadoCopaArgentina {
  temporada: number;
  rondaActual: RondaCopaArgentina;
  etiquetaRonda: string;
  crucesActuales: CruceEliminatorio[];
  cruceUsuario: CruceEliminatorio | null;
  usuarioEliminado: boolean;
  campeonId?: string;
  campeonNombre?: string;
  historial: ResultadoCruceEliminatorio[];
  rondasJugadas: number;
}

export type FaseLibertadores =
  | 'GRUPOS'
  | 'OCTAVOS'
  | 'CUARTOS'
  | 'SEMIS'
  | 'FINAL'
  | 'TERMINADA';

export interface EquipoLibertadores {
  id: string;
  nombre: string;
  sigla: string;
  pais: string;
  colorPrimario: string;
  colorSecundario: string;
  patronEscudo: PatronEscudo;
  escudoUrl?: string;
  valoracion: number;
  esArgentino: boolean;
}

export interface FilaGrupoLibertadores {
  equipoId: string;
  pj: number;
  g: number;
  e: number;
  p: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
}

export interface GrupoLibertadores {
  letra: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  equiposIds: string[];
  tabla: FilaGrupoLibertadores[];
}

export interface EstadoLibertadores {
  temporada: number;
  fase: FaseLibertadores;
  etiquetaFase: string;
  fechaGruposActual: number; // 1..6 durante GRUPOS
  jornadasJugadas: number; // 0..13 (6 de grupos + 2 Oct + 2 Cua + 2 Sem + 1 Fin)
  esVuelta?: boolean; // true en partidos de Vuelta de Octavos, Cuartos y Semifinales
  resultadosIda?: Record<
    string,
    { localId: string; visitanteId: string; golesLocal: number; golesVisitante: number }
  >;
  equipos: Record<string, EquipoLibertadores>;
  grupos: GrupoLibertadores[];
  crucesActuales: CruceEliminatorio[];
  cruceUsuario: CruceEliminatorio | null;
  usuarioParticipa: boolean;
  usuarioEliminado: boolean;
  campeonId?: string;
  campeonNombre?: string;
  historial: ResultadoCruceEliminatorio[];
}

export interface ResumenFinTemporada {
  temporada: number;
  esCierreApertura?: boolean;
  clubUsuarioId: string;
  clubUsuarioNombre: string;
  categoriaUsuario: Categoria;
  posicionFinalUsuario: number;
  usuarioAscendio: boolean;
  usuarioDescendio: boolean;
  usuarioSalioCampeon: boolean;
  campeonPrimera: string;
  campeonAperturaPrimera?: string;
  campeonClausuraPrimera?: string;
  campeonCopaArgentina?: string;
  usuarioGanoCopaArgentina?: boolean;
  campeonLibertadores?: string;
  usuarioGanoLibertadores?: boolean;
  usuarioClasificoLibertadores?: boolean;
  clasificadosLibertadoresSiguiente?: string[];
  descendidosPrimera: { id: string; nombre: string }[];
  ascendidosBNacional: { id: string; nombre: string }[];
  descendidosBNacional: { id: string; nombre: string; destino: 'B_METRO' | 'FEDERAL_A' }[];
  ascendidosBMetro: { id: string; nombre: string }[];
  ascendidosFederalA: { id: string; nombre: string }[];
  ajustesBolsa?: string[];
  historialPostUsuario: ResultadoCruceEliminatorio[];
}

export const TEMPORADA_INICIAL = 2026;
export const MAX_TEMPORADAS_CARRERA = 10;

export interface RegistroTemporadaDT {
  temporada: number;
  etiquetaTorneo: string; // ej. "Apertura 2026", "Clausura 2026", "Temporada 2026"
  clubId: string;
  clubNombre: string;
  clubSigla: string;
  categoria: Categoria;
  posicionFinal: number;
  campeon: boolean;
  copaArgentina?: boolean;
  libertadores?: boolean;
  ascendio: boolean;
  descendio: boolean;
  despedido: boolean;
}
