import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Dashboard, DifficultyScreen, StartScreen, WelcomeScreen } from './components';
import type { ModoDificultad } from './components/DifficultyScreen';
import type { ConsecuenciaClasico } from './components/ClasicoResultadoModal';
import type { ResumenBloqueFechas } from './components/FastForwardSummaryModal';
import {
  ClubOffersModal,
  type OfertaClubFinTemporada,
} from './components/ClubOffersModal';
import { TovigginoFinalModal } from './components/TovigginoFinalModal';
import type { DatosDT } from './components/WelcomeScreen';
import { cargarClubesIniciales } from './data/database';
import {
  MAX_SCOUTING_INDIVIDUAL_SEMANAL,
  MODIFICADORES_NEUTROS,
  SEMANAS_MERCADO_INICIAL,
  SEMANAS_MERCADO_INVIERNO,
  aplicarEventoAleatorio,
  avanzarJornadaLibertadores,
  avanzarRondaCopaArgentina,
  avanzarRondaPostTemporada,
  calcularClasificadosLibertadoresSiguiente,
  calcularTabla,
  cerrarTemporadaCompleta,
  completarCopaArgentinaSiPendiente,
  completarLibertadoresSiPendiente,
  crearEncargosIniciales,
  evaluarDespidoDT,
  generarBoletinMercado,
  generarEventoAleatorioSemanal,
  generarFixtureCategoria,
  generarFixtureCompleto,
  iniciarCopaArgentina,
  iniciarCopaLibertadores,
  iniciarPostTemporada,
  obtenerClasificadosLibertadoresIniciales,
  obtenerTotalFechasCategoria,
  prepararSiguienteTemporada,
  procesarScoutingSemanal,
  seleccionarMejorOnce,
  simularFechaCompleta,
  soundEngine,
  tocaJornadaLibertadoresEnFecha,
  tocaRondaCopaEnFecha,
  type JuvenilSubidoInfo,
} from './engine';
import {
  Club,
  MAX_TEMPORADAS_CARRERA,
  TEMPORADA_INICIAL,
  type BoletinMercadoSemanal,
  type ConfigTactica,
  type EncargoScoutingFiltros,
  type EstadoCopaArgentina,
  type EstadoLibertadores,
  type EstadoPostTemporada,
  type EventoAleatorio,
  type ModificadoresFechaEvento,
  type MotivoDespido,
  type OfertaJugador,
  type Partido,
  type PedidoScoutingIndividual,
  type RegistroTemporadaDT,
  type ReporteScouting,
  type ResumenFechaUsuario,
  type ResumenFinTemporada,
  type TipoEventoAleatorio,
} from './models';

const TOTAL_FECHAS = 22;

type Pantalla = 'BIENVENIDA' | 'DIFICULTAD' | 'SELECCION_CLUB' | 'DASHBOARD';

function sortearOfertasAscenso(listaClubes: Club[], cantidad = 6): string[] {
  const delAscenso = listaClubes.filter((c) => c.categoria !== 'PRIMERA');
  const copia = [...delAscenso];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, cantidad).map((c) => c.id);
}

const NIVEL_DIVISION_OFERTA: Record<string, number> = {
  FEDERAL_A: 1,
  B_METRO: 1,
  B_NACIONAL: 2,
  PRIMERA: 3,
};

/**
 * Genera 6 ofertas realistas tras un despido:
 * - Nunca vuelve a ofertar el mismo club que te echó.
 * - Nunca te premia con una categoría superior a la que dirigías.
 */
function sortearOfertasTrasDespido(
  listaClubes: Club[],
  clubDespedido: Club,
  cantidad = 6
): string[] {
  const nivelMax = NIVEL_DIVISION_OFERTA[clubDespedido.categoria] ?? 1;
  const elegibles = listaClubes.filter((c) => {
    if (c.id === clubDespedido.id) return false;
    const nivel = NIVEL_DIVISION_OFERTA[c.categoria] ?? 1;
    if (nivel > nivelMax) return false;
    // Si te echaron de Primera, no te buscan los gigantes (River/Boca/etc.): solo mitad/abajo de Primera o B Nacional
    if (clubDespedido.categoria === 'PRIMERA' && c.categoria === 'PRIMERA' && c.valoracionGeneral >= 7.7) {
      return false;
    }
    return true;
  });

  const copia = [...elegibles];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, cantidad).map((c) => c.id);
}

export function App() {
  const [pantalla, setPantalla] = useState<Pantalla>('BIENVENIDA');
  const [audioMuted, setAudioMuted] = useState<boolean>(() => soundEngine.isMuted());

  useEffect(() => soundEngine.subscribe(setAudioMuted), []);
  const [nombreDT, setNombreDT] = useState<string>('');
  const [fotoDT, setFotoDT] = useState<string | undefined>(undefined);
  const [clubesOfertadosIds, setClubesOfertadosIds] = useState<string[] | null>(null);
  const [clubes, setClubes] = useState<Club[]>(() => cargarClubesIniciales());
  const [clubUsuarioId, setClubUsuarioId] = useState<string | null>(null);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [temporadaActual, setTemporadaActual] = useState<number>(2026);
  // Calendario global: semanas 1..5 son Ventana de Mercado de Pases; semana 6 = Fecha 1 del torneo
  const [semanaCalendario, setSemanaCalendario] = useState<number>(1);
  const [tactica, setTactica] = useState<ConfigTactica | null>(null);
  const [estadoPostTemporada, setEstadoPostTemporada] =
    useState<EstadoPostTemporada | null>(null);
  const [copaArgentina, setCopaArgentina] = useState<EstadoCopaArgentina | null>(null);
  const [libertadores, setLibertadores] = useState<EstadoLibertadores | null>(null);
  const [clasificadosLibProximoAnio, setClasificadosLibProximoAnio] = useState<string[]>([]);
  const [resumenFinTemporada, setResumenFinTemporada] =
    useState<ResumenFinTemporada | null>(null);
  const [mostrarRenovaciones, setMostrarRenovaciones] = useState<boolean>(false);
  const [ofertasFinTemporada, setOfertasFinTemporada] = useState<{
    categoriaProximaActual: Club['categoria'];
    motivoResumen: string;
    ofertas: OfertaClubFinTemporada[];
  } | null>(null);
  const [juvenilesSubidosAviso, setJuvenilesSubidosAviso] = useState<JuvenilSubidoInfo[]>([]);
  const [historialCarrera, setHistorialCarrera] = useState<RegistroTemporadaDT[]>([]);
  const [statsCarrera, setStatsCarrera] = useState<{ g: number; e: number; p: number }>({
    g: 0,
    e: 0,
    p: 0,
  });
  const [mostrarFinCarrera, setMostrarFinCarrera] = useState<boolean>(false);
  const [ultimoResumen, setUltimoResumen] = useState<ResumenFechaUsuario | null>(null);
  const [resumenBloque, setResumenBloque] = useState<ResumenBloqueFechas | null>(null);
  const [consecuenciaClasico, setConsecuenciaClasico] =
    useState<ConsecuenciaClasico | null>(null);
  const [derrotasConsecutivas, setDerrotasConsecutivas] = useState<number>(0);
  const [partidosSinGanar, setPartidosSinGanar] = useState<number>(0);
  const [mostrarConsejoAyudante, setMostrarConsejoAyudante] = useState<boolean>(false);
  const [motivoDespido, setMotivoDespido] = useState<MotivoDespido | null>(null);
  const [continuarTemporadaEnCurso, setContinuarTemporadaEnCurso] = useState<boolean>(false);
  const [mostrarIntroClub, setMostrarIntroClub] = useState<boolean>(false);
  const [eventoAleatorioActual, setEventoAleatorioActual] =
    useState<EventoAleatorio | null>(null);
  const [modificadoresEvento, setModificadoresEvento] =
    useState<ModificadoresFechaEvento>(MODIFICADORES_NEUTROS);
  const [semanasSinEvento, setSemanasSinEvento] = useState<number>(0);
  const [juvenilesOfrecidosTemporada, setJuvenilesOfrecidosTemporada] = useState<number>(0);
  const [conteoEventosTemporada, setConteoEventosTemporada] = useState<
    Partial<Record<TipoEventoAleatorio, number>>
  >({});
  const [ultimoTipoEvento, setUltimoTipoEvento] = useState<TipoEventoAleatorio | null>(null);
  const [chiquiEnContra, setChiquiEnContra] = useState<boolean>(false);
  const [ultimaSemanaArbitro, setUltimaSemanaArbitro] = useState<number | null>(null);
  const [fechasBrujaRestantes, setFechasBrujaRestantes] = useState<number>(0);
  const [fechasAutoQuemadoRestantes, setFechasAutoQuemadoRestantes] = useState<number>(0);
  const [mostrarOfertaToviggino, setMostrarOfertaToviggino] = useState<boolean>(false);
  const [tovigginoParaCopa, setTovigginoParaCopa] = useState<boolean>(false);

  // Estado del mercado de pases y sistema de scouting
  const [boletinMercadoActual, setBoletinMercadoActual] =
    useState<BoletinMercadoSemanal | null>(null);
  const [reportesScouting, setReportesScouting] = useState<ReporteScouting[]>([]);
  const [ofertasRecibidas, setOfertasRecibidas] = useState<OfertaJugador[]>([]);
  const [banderazosAplicados, setBanderazosAplicados] = useState<string[]>([]);
  const [semestrePrimera, setSemestrePrimera] = useState<'APERTURA' | 'CLAUSURA'>('APERTURA');
  const [campeonAperturaGuardado, setCampeonAperturaGuardado] = useState<string | undefined>(
    undefined
  );
  const [offsetFechaClausura, setOffsetFechaClausura] = useState<number>(0);
  const [fechaTorneo, setFechaTorneo] = useState<number>(1);
  const [mercadoInvierno, setMercadoInvierno] = useState<{
    activo: boolean;
    semana: number;
    yaOcurrio: boolean;
  }>({ activo: false, semana: 0, yaOcurrio: false });
  const [encargosFiltros, setEncargosFiltros] = useState<EncargoScoutingFiltros[]>(() =>
    crearEncargosIniciales('B_NACIONAL')
  );
  const [pedidosIndividuales, setPedidosIndividuales] = useState<PedidoScoutingIndividual[]>([]);

  const clubUsuarioActual = clubes.find((c) => c.id === clubUsuarioId);
  const totalFechasUsuario = clubUsuarioActual
    ? obtenerTotalFechasCategoria(partidos, clubUsuarioActual.categoria)
    : TOTAL_FECHAS;
  const enMercadoInicial = semanaCalendario <= SEMANAS_MERCADO_INICIAL;
  const enVentanaMercado = enMercadoInicial || mercadoInvierno.activo;
  const semanaMercadoActual = mercadoInvierno.activo
    ? mercadoInvierno.semana
    : Math.min(semanaCalendario, SEMANAS_MERCADO_INICIAL);
  const totalSemanasMercado = mercadoInvierno.activo
    ? SEMANAS_MERCADO_INVIERNO
    : SEMANAS_MERCADO_INICIAL;
  const fechaMitadTemporada =
    clubUsuarioActual && clubUsuarioActual.categoria !== 'PRIMERA'
      ? Math.floor(totalFechasUsuario / 2)
      : null;

  // Al avanzar de pantalla (Bienvenida -> Selección de Club -> Dashboard), mostrar siempre desde arriba
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pantalla]);

  // Desbloquea el motor de audio (y bombos.mp3 si existe) en el primer clic del usuario
  useEffect(() => {
    const desbloquear = () => soundEngine.unlock();
    window.addEventListener('pointerdown', desbloquear, { once: true });
    return () => window.removeEventListener('pointerdown', desbloquear);
  }, []);

  const handleConfirmarDT = (dt: DatosDT) => {
    soundEngine.playClick();
    setNombreDT(dt.nombre);
    setFotoDT(dt.fotoUrl);
    setPantalla('DIFICULTAD');
  };

  const handleElegirDificultad = (modo: ModoDificultad) => {
    soundEngine.playClick();
    if (modo === 'OFERTAS_ASCENSO') {
      setClubesOfertadosIds(sortearOfertasAscenso(clubes, 6));
    } else {
      setClubesOfertadosIds(null);
    }
    setPantalla('SELECCION_CLUB');
  };

  const handleSeleccionarClub = (clubId: string) => {
    soundEngine.playOferta();
    if (continuarTemporadaEnCurso && partidos.length > 0) {
      // Tras un despido: mantenemos la misma fecha, tablas, posiciones y año en curso
      const clubElegido = clubes.find((c) => c.id === clubId);
      if (!clubElegido) return;
      const onceInicial = seleccionarMejorOnce(clubElegido, '4-4-2');

      setClubUsuarioId(clubId);
      setUltimoResumen(null);
      setDerrotasConsecutivas(0);
      setPartidosSinGanar(0);
      setMostrarConsejoAyudante(false);
      setMotivoDespido(null);
      setContinuarTemporadaEnCurso(false);
      setMostrarIntroClub(true);
      setEventoAleatorioActual(null);
      setModificadoresEvento(MODIFICADORES_NEUTROS);
      setSemanasSinEvento(0);
      setChiquiEnContra(false);
      setUltimaSemanaArbitro(null);
      setFechasBrujaRestantes(0);
    setFechasAutoQuemadoRestantes(0);
      setOfertasRecibidas([]);
      setEncargosFiltros(crearEncargosIniciales(clubElegido.categoria));
      setPedidosIndividuales([]);
      setBoletinMercadoActual(null);
      setTactica({
        entrenamiento: 'TACTICA_DEFENSIVA',
        formacion: '4-4-2',
        postura: 'EQUILIBRADO',
        titularesIds: onceInicial,
      });
      setPantalla('DASHBOARD');
      return;
    }

    const clubesNuevos = cargarClubesIniciales();
    const clubElegido = clubesNuevos.find((c) => c.id === clubId);
    if (!clubElegido) return;

    const fixture = generarFixtureCompleto(clubesNuevos);
    const onceInicial = seleccionarMejorOnce(clubElegido, '4-4-2');

    setClubes(clubesNuevos);
    setPartidos(fixture);
    setClubUsuarioId(clubId);
    setTemporadaActual(2026);
    setSemanaCalendario(1);
    setEstadoPostTemporada(null);
    setCopaArgentina(iniciarCopaArgentina(clubesNuevos, clubId, 2026));
    const clasifInit = obtenerClasificadosLibertadoresIniciales(clubesNuevos);
    setClasificadosLibProximoAnio(clasifInit);
    setLibertadores(
      iniciarCopaLibertadores({
        clubes: clubesNuevos,
        clasificadosArgIds: clasifInit,
        clubUsuarioId: clubId,
        temporada: 2026,
      })
    );
    setResumenFinTemporada(null);
    setUltimoResumen(null);
    setDerrotasConsecutivas(0);
    setPartidosSinGanar(0);
    setMostrarConsejoAyudante(false);
    setMotivoDespido(null);
    setMostrarIntroClub(true);
    setEventoAleatorioActual(null);
    setModificadoresEvento(MODIFICADORES_NEUTROS);
    setSemanasSinEvento(0);
    setJuvenilesOfrecidosTemporada(0);
    setConteoEventosTemporada({});
    setUltimoTipoEvento(null);
    setChiquiEnContra(false);
    setUltimaSemanaArbitro(null);
    setFechasBrujaRestantes(0);
    setFechasAutoQuemadoRestantes(0);
    // Empieza en Semana 1 sin jugadores ojeados ni ofertas aún: el DT configura su scouting primero
    setReportesScouting([]);
    setOfertasRecibidas([]);
    setBanderazosAplicados([]);
    setSemestrePrimera('APERTURA');
    setOffsetFechaClausura(0);
    setFechaTorneo(1);
    setMercadoInvierno({ activo: false, semana: 0, yaOcurrio: false });
    setEncargosFiltros(crearEncargosIniciales(clubElegido.categoria));
    setPedidosIndividuales([]);
    setBoletinMercadoActual(null);
    setTactica({
      entrenamiento: 'TACTICA_DEFENSIVA',
      formacion: '4-4-2',
      postura: 'EQUILIBRADO',
      titularesIds: onceInicial,
    });
    setPantalla('DASHBOARD');
  };

  const handleActualizarEncargoFiltros = (
    indice: number,
    nuevo: EncargoScoutingFiltros
  ) => {
    setEncargosFiltros((prev) =>
      prev.map((item, idx) => (idx === indice ? nuevo : item))
    );
  };

  const handleTogglePedidoIndividual = (pedido: PedidoScoutingIndividual) => {
    setPedidosIndividuales((prev) => {
      const existe = prev.some((p) => p.jugadorId === pedido.jugadorId);
      if (existe) {
        return prev.filter((p) => p.jugadorId !== pedido.jugadorId);
      }
      if (prev.length >= MAX_SCOUTING_INDIVIDUAL_SEMANAL) {
        return prev;
      }
      return [...prev, pedido];
    });
  };

  const handleSaltearMercado = () => {
    if (!clubUsuarioId || !enVentanaMercado) return;
    const clubesActualizados = clubes.map((c) => {
      const clon = c.clonar();
      clon.plantel.forEach((j) => j.ajustarEnergia(100));
      return clon;
    });
    setClubes(clubesActualizados);

    // Al cerrar el mercado de pases se borran todos los jugadores ojeados y pedidos pendientes
    setReportesScouting([]);
    setPedidosIndividuales([]);
    setOfertasRecibidas([]);
    setBoletinMercadoActual(null);

    if (mercadoInvierno.activo) {
      setMercadoInvierno({ activo: false, semana: 0, yaOcurrio: true });
    } else {
      setSemanaCalendario(SEMANAS_MERCADO_INICIAL + 1);
    }
  };

  const handleAvanzarSemanaMercado = () => {
    if (!clubUsuarioId || !enVentanaMercado) return;

    // Recuperar un poco de energía en el receso
    const clubesActualizados = clubes.map((c) => {
      const clon = c.clonar();
      clon.plantel.forEach((j) => j.ajustarEnergia(10));
      return clon;
    });
    const clubUsuario = clubesActualizados.find((c) => c.id === clubUsuarioId)!;
    const siguienteSemana = semanaCalendario + 1;

    // Procesar scouting semanal SOLO mientras el mercado está abierto
    const yaOjeadosIds = new Set(reportesScouting.map((r) => r.jugadorId));
    const nuevosReportes = procesarScoutingSemanal({
      semanaCalendario: siguienteSemana,
      clubUsuarioId,
      clubes: clubesActualizados,
      encargosFiltros,
      pedidosIndividuales,
      jugadoresYaOjeadosIds: yaOjeadosIds,
    });

    setClubes(clubesActualizados);
    setSemanaCalendario(siguienteSemana);
    setPedidosIndividuales([]); // Se renueva el cupo de 3 ojeos individuales

    // Caso A: Mercado de Pases de Invierno (mitad de temporada en el ascenso)
    if (mercadoInvierno.activo) {
      const sigSemInv = mercadoInvierno.semana + 1;
      if (sigSemInv <= SEMANAS_MERCADO_INVIERNO) {
        if (nuevosReportes.length > 0) {
          setReportesScouting((prev) => [...nuevosReportes, ...prev]);
        }
        setMercadoInvierno({ activo: true, semana: sigSemInv, yaOcurrio: false });
        const boletin = generarBoletinMercado({
          semanaMercado: sigSemInv,
          clubUsuario,
          clubes: clubesActualizados,
          nuevosReportes,
        });
        if (boletin.nuevasOfertas.length > 0) {
          setOfertasRecibidas((prev) => [...boletin.nuevasOfertas, ...prev]);
        }
        setBoletinMercadoActual(boletin);
      } else {
        // Cierra el mercado de invierno -> se borran los jugadores ojeados y sigue la segunda rueda
        setMercadoInvierno({ activo: false, semana: 0, yaOcurrio: true });
        setReportesScouting([]);
        setPedidosIndividuales([]);
        setOfertasRecibidas([]);
        setBoletinMercadoActual(null);
      }
      return;
    }

    // Caso B: Mercado Inicial de Pretemporada (5 semanas)
    if (siguienteSemana <= SEMANAS_MERCADO_INICIAL) {
      if (nuevosReportes.length > 0) {
        setReportesScouting((prev) => [...nuevosReportes, ...prev]);
      }
      const boletin = generarBoletinMercado({
        semanaMercado: siguienteSemana,
        clubUsuario,
        clubes: clubesActualizados,
        nuevosReportes,
      });
      if (boletin.nuevasOfertas.length > 0) {
        setOfertasRecibidas((prev) => [...boletin.nuevasOfertas, ...prev]);
      }
      setBoletinMercadoActual(boletin);
    } else {
      // Cierra el mercado inicial -> se borran los jugadores ojeados y arranca la Fecha 1
      setReportesScouting([]);
      setPedidosIndividuales([]);
      setOfertasRecibidas([]);
      setBoletinMercadoActual(null);
      const primerPartido = partidos.find(
        (p) =>
          p.fecha === 1 &&
          p.categoria === clubUsuario.categoria &&
          (p.localId === clubUsuarioId || p.visitanteId === clubUsuarioId)
      );
      const eventoDebut = generarEventoAleatorioSemanal({
        clubUsuario,
        esLocalProximo: primerPartido?.localId === clubUsuarioId,
        esClasicoProximo: Boolean(primerPartido?.esClasico),
        semanaCalendario: siguienteSemana,
        semanasSinEvento: 1,
        juvenilesOfrecidosTemporada,
        chiquiEnContra,
        ultimaSemanaArbitro,
      });
      setEventoAleatorioActual(eventoDebut);
      setSemanasSinEvento(eventoDebut ? 0 : 1);
      if (eventoDebut?.tipo === 'ARBITRO_POLEMICO') {
        setUltimaSemanaArbitro(siguienteSemana);
      }
      if (eventoDebut?.tipo === 'PIBE_INFERIORES') {
        setJuvenilesOfrecidosTemporada((c) => c + 1);
      }
    }
  };

  const handleAceptarOferta = (ofertaId: string) => {
    if (!clubUsuarioId || !tactica) return;
    const oferta = ofertasRecibidas.find((o) => o.id === ofertaId);
    if (!oferta || oferta.estado !== 'PENDIENTE') return;

    const clubesActualizados = clubes.map((c) => c.clonar());
    const clubUsuario = clubesActualizados.find((c) => c.id === clubUsuarioId);
    if (!clubUsuario || clubUsuario.plantel.length <= 12) return;

    const existe = clubUsuario.obtenerJugador(oferta.jugadorId);
    if (!existe) return;

    // Vender jugador: suma al presupuesto de fichajes y libera automáticamente su salario
    clubUsuario.plantel = clubUsuario.plantel.filter((j) => j.id !== oferta.jugadorId);
    clubUsuario.presupuestoFichajes += oferta.montoOfrecido;

    // Si era titular, reemplazar su lugar por el primer suplente sano disponible
    const nuevosTitulares = [...tactica.titularesIds];
    const idxTitular = nuevosTitulares.indexOf(oferta.jugadorId);
    if (idxTitular !== -1) {
      const setTitulares = new Set(nuevosTitulares);
      const reemplazo = clubUsuario.plantel.find(
        (j) => !setTitulares.has(j.id) && !j.estaLesionado
      );
      if (reemplazo) {
        nuevosTitulares[idxTitular] = reemplazo.id;
      }
    }

    setClubes(clubesActualizados);
    setTactica({ ...tactica, titularesIds: nuevosTitulares });
    setOfertasRecibidas((prev) =>
      prev.map((o) => (o.id === ofertaId ? { ...o, estado: 'ACEPTADA' } : o))
    );
    setBoletinMercadoActual((prev) =>
      prev
        ? {
            ...prev,
            nuevasOfertas: prev.nuevasOfertas.map((o) =>
              o.id === ofertaId ? { ...o, estado: 'ACEPTADA' } : o
            ),
          }
        : prev
    );
  };

  const handleRechazarOferta = (ofertaId: string) => {
    setOfertasRecibidas((prev) =>
      prev.map((o) => (o.id === ofertaId ? { ...o, estado: 'RECHAZADA' } : o))
    );
    setBoletinMercadoActual((prev) =>
      prev
        ? {
            ...prev,
            nuevasOfertas: prev.nuevasOfertas.map((o) =>
              o.id === ofertaId ? { ...o, estado: 'RECHAZADA' } : o
            ),
          }
        : prev
    );
  };

  const handleFicharJugador = (params: {
    reporte: ReporteScouting;
    modalidad: 'COMPRA' | 'PRESTAMO';
    montoTransferencia: number;
    salarioSemanal: number;
  }) => {
    if (!clubUsuarioId) return;
    const { reporte, modalidad, montoTransferencia, salarioSemanal } = params;

    const clubesActualizados = clubes.map((c) => c.clonar());
    const clubUsuario = clubesActualizados.find((c) => c.id === clubUsuarioId);
    const clubVendedor = clubesActualizados.find((c) => c.id === reporte.clubOrigenId);
    if (!clubUsuario || !clubVendedor) return;

    const jugador = clubVendedor.obtenerJugador(reporte.jugadorId);
    if (!jugador) return;

    // Transferir el jugador al plantel del usuario (compra definitiva o préstamo)
    clubVendedor.plantel = clubVendedor.plantel.filter((j) => j.id !== jugador.id);
    clubVendedor.presupuestoFichajes += montoTransferencia;

    jugador.clubId = clubUsuario.id;
    jugador.salarioAcordado = salarioSemanal;
    jugador.aniosContrato =
      modalidad === 'PRESTAMO'
        ? 1
        : clubUsuario.categoria === 'PRIMERA'
          ? jugador.edad <= 25
            ? 3
            : 2
          : 1;
    jugador.esPrestamo = modalidad === 'PRESTAMO';
    jugador.categoriaClub = clubUsuario.categoria;
    jugador.clubPropietarioNombre =
      modalidad === 'PRESTAMO' ? clubVendedor.nombre : undefined;
    clubUsuario.plantel.push(jugador);
    clubUsuario.presupuestoFichajes -= montoTransferencia;

    setClubes(clubesActualizados);
  };

  const handleSimularFecha = () => {
    if (
      !clubUsuarioId ||
      !tactica ||
      enVentanaMercado ||
      fechaTorneo > totalFechasUsuario
    ) {
      return;
    }

    const resultado = simularFechaCompleta({
      fecha: fechaTorneo,
      clubes,
      partidos,
      clubUsuarioId,
      tacticaUsuario: tactica,
      modificadoresEventoUsuario: modificadoresEvento,
    });

    const siguienteSemana = semanaCalendario + 1;
    const proximaFecha = fechaTorneo + 1;

    // Calcular racha de derrotas, partidos sin ganar y consecuencias si fue un CLÁSICO
    let nuevaRachaDerrotas = derrotasConsecutivas;
    let nuevaRachaSinGanar = partidosSinGanar;
    let modPostClasico: ModificadoresFechaEvento = MODIFICADORES_NEUTROS;
    let nuevaConsecuenciaClasico: ConsecuenciaClasico | null = null;

    if (resultado.resumenUsuario) {
      const { partido, esLocal } = resultado.resumenUsuario;
      const gl = partido.golesLocal ?? 0;
      const gv = partido.golesVisitante ?? 0;
      const gano = esLocal ? gl > gv : gv > gl;
      const perdio = esLocal ? gl < gv : gv < gl;
      setStatsCarrera((prev) => ({
        g: prev.g + (gano ? 1 : 0),
        e: prev.e + (!gano && !perdio ? 1 : 0),
        p: prev.p + (perdio ? 1 : 0),
      }));
      nuevaRachaDerrotas = perdio ? derrotasConsecutivas + 1 : 0;
      nuevaRachaSinGanar = gano ? 0 : partidosSinGanar + 1;

      const rivalId = esLocal ? partido.visitanteId : partido.localId;
      const clubUserPost = resultado.clubesActualizados.find((c) => c.id === clubUsuarioId);
      const rivalClub = resultado.clubesActualizados.find((c) => c.id === rivalId);
      const fueClasico = Boolean(
        clubUserPost &&
          rivalClub &&
          (partido.esClasico || rivalClub.id === clubUserPost.rivalClasicoId)
      );

      if (fueClasico && clubUserPost && rivalClub && (gano || perdio)) {
        const gp = esLocal ? gl : gv;
        const gr = esLocal ? gv : gl;
        if (gano) {
          // Victoria en clásico: +15% energía a todo el plantel sano + envión anímico + popularidad
          clubUserPost.plantel.forEach((j) => {
            if (!j.estaLesionado) j.ajustarEnergia(15);
          });
          clubUserPost.popularidad = Math.min(100, clubUserPost.popularidad + 2);
          modPostClasico = {
            ...MODIFICADORES_NEUTROS,
            bonusGeneral: 0.25,
            etiquetaActiva: '🔥 Envión del clásico (plus de nivel)',
          };
        } else {
          // Derrota en clásico: golpe anímico (-12% energía, piso 45%), presión de la tribuna y -2 popularidad
          clubUserPost.plantel.forEach((j) => {
            if (!j.estaLesionado) {
              j.energia = Math.max(45, j.energia - 12);
            }
          });
          clubUserPost.popularidad = Math.max(15, clubUserPost.popularidad - 2);
          modPostClasico = {
            ...MODIFICADORES_NEUTROS,
            bonusGeneral: -0.2,
            etiquetaActiva: '😡 Presión post-clásico (baja el rendimiento)',
          };
        }

        nuevaConsecuenciaClasico = {
          gano,
          rivalNombre: rivalClub.nombre,
          rivalSigla: rivalClub.sigla,
          rivalColorPrimario: rivalClub.colorPrimario,
          rivalColorSecundario: rivalClub.colorSecundario,
          rivalPatronEscudo: rivalClub.patronEscudo,
          rivalEscudoUrl: rivalClub.escudoUrl,
          marcador: `${gp} - ${gr}`,
          esLocal,
        };
      }
    }

    // Evaluar si la dirigencia echa al DT
    const clubUsuarioActualizado = resultado.clubesActualizados.find(
      (c) => c.id === clubUsuarioId
    )!;
    const tablaActualizada = calcularTabla(
      resultado.clubesActualizados,
      resultado.partidosActualizados,
      clubUsuarioActualizado.categoria,
      clubUsuarioActualizado.zona
    );
    const despido = evaluarDespidoDT({
      clubUsuario: clubUsuarioActualizado,
      tablaBNacional: tablaActualizada,
      derrotasConsecutivas: nuevaRachaDerrotas,
    });

    setClubes(resultado.clubesActualizados);
    setPartidos(resultado.partidosActualizados);
    setUltimoResumen(resultado.resumenUsuario);

    // Si el usuario ya quedó eliminado de la Copa Argentina y toca ronda en esta fecha, la avanzamos en segundo plano
    if (
      copaArgentina &&
      copaArgentina.usuarioEliminado &&
      tocaRondaCopaEnFecha(copaArgentina, clubUsuarioActualizado.categoria, fechaTorneo)
    ) {
      const resCopaBg = avanzarRondaCopaArgentina({
        copa: copaArgentina,
        clubes: resultado.clubesActualizados,
        clubUsuarioId,
      });
      setCopaArgentina(resCopaBg.nuevaCopa);
    }

    // Si el usuario no participa o ya quedó eliminado de Libertadores y toca jornada, avanza en segundo plano
    if (
      libertadores &&
      libertadores.usuarioEliminado &&
      tocaJornadaLibertadoresEnFecha(libertadores, clubUsuarioActualizado.categoria, fechaTorneo)
    ) {
      const resLibBg = avanzarJornadaLibertadores({
        lib: libertadores,
        clubes: resultado.clubesActualizados,
        clubUsuarioId,
      });
      setLibertadores(resLibBg.nuevaLib);
    }
    setDerrotasConsecutivas(nuevaRachaDerrotas);
    setPartidosSinGanar(nuevaRachaSinGanar);
    // El segundo entrenador aconseja a los 3 partidos sin ganar (y cada 2 si sigue la mala racha)
    const debeAconsejar =
      !despido &&
      Boolean(resultado.resumenUsuario) &&
      nuevaRachaSinGanar >= 3 &&
      (nuevaRachaSinGanar === 3 || (nuevaRachaSinGanar - 3) % 2 === 0);
    setMostrarConsejoAyudante(debeAconsejar);
    setMotivoDespido(despido);
    setSemanaCalendario(siguienteSemana);
    setFechaTorneo(proximaFecha);
    setPedidosIndividuales([]);
    // Mantener la mística de la bruja y/o motivación tras apriete activas durante sus 3 fechas
    const brujaPost = Math.max(0, fechasBrujaRestantes - 1);
    const autoPost = Math.max(0, fechasAutoQuemadoRestantes - 1);
    setFechasBrujaRestantes(brujaPost);
    setFechasAutoQuemadoRestantes(autoPost);

    let bonusPersistente = modPostClasico.bonusGeneral;
    const etiquetasPersistentes: string[] = [];
    if (modPostClasico.etiquetaActiva) etiquetasPersistentes.push(modPostClasico.etiquetaActiva);
    if (brujaPost > 0) {
      bonusPersistente += 0.25;
      etiquetasPersistentes.push(
        `🔮 Hechizo de la bruja (plus de nivel • ${brujaPost} ${brujaPost === 1 ? 'fecha' : 'fechas'})`
      );
    }
    if (autoPost > 0) {
      bonusPersistente += 0.35;
      etiquetasPersistentes.push(
        `🔥 Plantel alertado (juegan a tope • ${autoPost} ${autoPost === 1 ? 'fecha' : 'fechas'})`
      );
    }
    const modParaProxima: ModificadoresFechaEvento = {
      ...modPostClasico,
      bonusGeneral: bonusPersistente,
      etiquetaActiva:
        etiquetasPersistentes.length > 0 ? etiquetasPersistentes.join(' • ') : undefined,
    };
    setModificadoresEvento(modParaProxima);
    setConsecuenciaClasico(nuevaConsecuenciaClasico);

    // ¿Se abre el Mercado de Pases de Invierno (mitad de temporada en el Ascenso)?
    const abreMercadoInvierno =
      !despido &&
      fechaMitadTemporada !== null &&
      fechaTorneo === fechaMitadTemporada &&
      !mercadoInvierno.yaOcurrio;

    if (abreMercadoInvierno) {
      setMercadoInvierno({ activo: true, semana: 1, yaOcurrio: false });
      setEventoAleatorioActual(null);
      return;
    }

    // Evaluar si ocurre un evento aleatorio para la próxima fecha del torneo, o si arrancan Final/Reducido
    if (!despido && proximaFecha <= totalFechasUsuario) {
      const proximoPartido = resultado.partidosActualizados.find(
        (p) =>
          p.fecha === proximaFecha &&
          p.categoria === clubUsuarioActualizado.categoria &&
          (p.localId === clubUsuarioId || p.visitanteId === clubUsuarioId)
      );
      const posActualUser = tablaActualizada.findIndex((f) => f.clubId === clubUsuarioId) + 1;
      const malPosicionado =
        posActualUser > 0 && posActualUser > Math.ceil(tablaActualizada.length / 2);
      const evento = generarEventoAleatorioSemanal({
        clubUsuario: clubUsuarioActualizado,
        esLocalProximo: proximoPartido?.localId === clubUsuarioId,
        esClasicoProximo: Boolean(proximoPartido?.esClasico),
        semanaCalendario: siguienteSemana,
        semanasSinEvento,
        juvenilesOfrecidosTemporada,
        conteoEventosTemporada,
        ultimoTipoEvento,
        chiquiEnContra,
        ultimaSemanaArbitro,
        derrotasConsecutivas: nuevaRachaDerrotas,
        malPosicionado,
      });
      setEventoAleatorioActual(evento);
      setSemanasSinEvento(evento ? 0 : semanasSinEvento + 1);
      if (evento) {
        setUltimoTipoEvento(evento.tipo);
        if (evento.tipo === 'ARBITRO_POLEMICO') {
          setUltimaSemanaArbitro(siguienteSemana);
        }
        setConteoEventosTemporada((prev) => ({
          ...prev,
          [evento.tipo]: (prev[evento.tipo] ?? 0) + 1,
        }));
      }
      if (evento?.tipo === 'PIBE_INFERIORES') {
        setJuvenilesOfrecidosTemporada((c) => c + 1);
      }
    } else if (!despido && proximaFecha > totalFechasUsuario) {
      // Terminó la fase regular -> iniciar Final por el 1° Ascenso y Torneo Reducido / Playoffs (solo ida)
      setEventoAleatorioActual(null);
      const post = iniciarPostTemporada({
        clubes: resultado.clubesActualizados,
        partidos: resultado.partidosActualizados,
        clubUsuarioId,
      });
      setEstadoPostTemporada(post);
    } else {
      setEventoAleatorioActual(null);
    }
  };

  const handleAdelantarFechasBNacional = (cantidad = 10) => {
    if (
      !clubUsuarioId ||
      !tactica ||
      enVentanaMercado ||
      fechaTorneo > totalFechasUsuario ||
      (clubUsuarioActual?.categoria !== 'B_NACIONAL' &&
        clubUsuarioActual?.categoria !== 'B_METRO')
    ) {
      return;
    }

    let clubesAct = clubes;
    let partidosAct = partidos;
    let fechaAct = fechaTorneo;
    let semanaAct = semanaCalendario;
    let rachaDer = derrotasConsecutivas;
    let rachaSinGanar = partidosSinGanar;
    let modEvento = modificadoresEvento;
    let tacticaAct = tactica;

    const fechaDesde = fechaAct;
    let fechaHasta = fechaAct;
    let ganados = 0;
    let empatados = 0;
    let perdidos = 0;
    let saldoNetoTotal = 0;
    const partidosResumen: ResumenBloqueFechas['partidos'] = [];
    const lesionesNuevas: string[] = [];
    let despidoFinal: MotivoDespido | null = null;
    let abrioInvierno = false;
    let motivoParada: string | undefined;

    for (let paso = 0; paso < cantidad; paso++) {
      if (fechaAct > totalFechasUsuario) break;

      // Rotación inteligente entre fechas del bloque: reemplaza lesionados, sancionados o fundidos (<68%)
      const clubUserPre = clubesAct.find((c) => c.id === clubUsuarioId)!;
      const nuevosTitulares = [...tacticaAct.titularesIds];
      const setTit = new Set(nuevosTitulares);

      for (let i = 0; i < nuevosTitulares.length; i++) {
        const j = clubUserPre.obtenerJugador(nuevosTitulares[i]);
        if (!j || j.noDisponible || j.energia < 68) {
          const candidatos = clubUserPre.plantel
            .filter((s) => !setTit.has(s.id) && !s.noDisponible && s.energia >= 72)
            .sort((a, b) => {
              const mismoPuestoA = j && a.posicion === j.posicion ? 1 : 0;
              const mismoPuestoB = j && b.posicion === j.posicion ? 1 : 0;
              if (mismoPuestoA !== mismoPuestoB) return mismoPuestoB - mismoPuestoA;
              return b.valoracion - a.valoracion;
            });
          if (candidatos[0]) {
            setTit.delete(nuevosTitulares[i]);
            nuevosTitulares[i] = candidatos[0].id;
            setTit.add(candidatos[0].id);
          }
        }
      }

      // Si el promedio de energía del 11 está bajo, entrena Recuperación esa semana
      const avgEner =
        nuevosTitulares.reduce(
          (acc, id) => acc + (clubUserPre.obtenerJugador(id)?.energia ?? 80),
          0
        ) / 11;
      tacticaAct = {
        ...tacticaAct,
        titularesIds: nuevosTitulares,
        entrenamiento: avgEner < 78 ? 'RECUPERACION' : tactica.entrenamiento,
      };

      const res = simularFechaCompleta({
        fecha: fechaAct,
        clubes: clubesAct,
        partidos: partidosAct,
        clubUsuarioId,
        tacticaUsuario: tacticaAct,
        modificadoresEventoUsuario: modEvento,
      });

      clubesAct = res.clubesActualizados;
      partidosAct = res.partidosActualizados;
      modEvento = MODIFICADORES_NEUTROS;
      fechaHasta = fechaAct;

      if (res.resumenUsuario) {
        const { partido, esLocal, balance, eventosMedicos } = res.resumenUsuario;
        const gl = partido.golesLocal ?? 0;
        const gv = partido.golesVisitante ?? 0;
        const gp = esLocal ? gl : gv;
        const gr = esLocal ? gv : gl;
        if (gp > gr) {
          ganados++;
          rachaDer = 0;
          rachaSinGanar = 0;
        } else if (gp < gr) {
          perdidos++;
          rachaDer++;
          rachaSinGanar++;
        } else {
          empatados++;
          rachaDer = 0;
          rachaSinGanar++;
        }
        saldoNetoTotal += balance.saldoNeto;

        const rivalId = esLocal ? partido.visitanteId : partido.localId;
        const rivalClub = clubesAct.find((c) => c.id === rivalId);
        partidosResumen.push({
          fecha: fechaAct,
          rivalNombre: rivalClub?.nombre ?? rivalId,
          esLocal,
          golesPropios: gp,
          golesRival: gr,
        });

        for (const ev of eventosMedicos) {
          if (ev.tipo === 'NUEVA_LESION') {
            lesionesNuevas.push(`${ev.jugadorNombre} (${ev.semanas} sem)`);
          }
        }
      }

      const clubUserPost = clubesAct.find((c) => c.id === clubUsuarioId)!;
      const tablaPost = calcularTabla(
        clubesAct,
        partidosAct,
        clubUserPost.categoria,
        clubUserPost.zona
      );
      const despido = evaluarDespidoDT({
        clubUsuario: clubUserPost,
        tablaBNacional: tablaPost,
        derrotasConsecutivas: rachaDer,
      });

      fechaAct++;
      semanaAct++;

      if (despido) {
        despidoFinal = despido;
        motivoParada = 'La dirigencia decidió interrumpir tu ciclo por los malos resultados.';
        break;
      }

      // Frenar al llegar al Mercado de Pases de Invierno (mitad de torneo)
      if (
        fechaMitadTemporada !== null &&
        fechaHasta === fechaMitadTemporada &&
        !mercadoInvierno.yaOcurrio
      ) {
        abrioInvierno = true;
        motivoParada = 'Se frenó el avance porque abrió el Mercado de Pases de Invierno (5 semanas).';
        break;
      }
    }

    const clubUserFinal = clubesAct.find((c) => c.id === clubUsuarioId)!;
    const tablaFinal = calcularTabla(
      clubesAct,
      partidosAct,
      clubUserFinal.categoria,
      clubUserFinal.zona
    );
    const posFinal = tablaFinal.findIndex((f) => f.clubId === clubUsuarioId) + 1;

    setClubes(clubesAct);
    setPartidos(partidosAct);
    setTactica(tacticaAct);
    setStatsCarrera((prev) => ({
      g: prev.g + ganados,
      e: prev.e + empatados,
      p: prev.p + perdidos,
    }));
    setSemanaCalendario(semanaAct);
    setFechaTorneo(fechaAct);
    setDerrotasConsecutivas(rachaDer);
    setPartidosSinGanar(rachaSinGanar);
    setMotivoDespido(despidoFinal);
    setModificadoresEvento(MODIFICADORES_NEUTROS);
    setEventoAleatorioActual(null);
    setPedidosIndividuales([]);

    if (abrioInvierno) {
      setMercadoInvierno({ activo: true, semana: 1, yaOcurrio: false });
    } else if (!despidoFinal && fechaAct > totalFechasUsuario) {
      const post = iniciarPostTemporada({
        clubes: clubesAct,
        partidos: partidosAct,
        clubUsuarioId,
      });
      setEstadoPostTemporada(post);
      motivoParada = '¡Finalizó la fase regular! Arrancan las instancias decisivas.';
    }

    setResumenBloque({
      fechaDesde,
      fechaHasta,
      clubNombre: clubUserFinal.nombre,
      posicionActual: posFinal,
      ganados,
      empatados,
      perdidos,
      saldoNetoTotal,
      presupuestoActual: clubUserFinal.presupuestoFichajes,
      motivoParada,
      partidos: partidosResumen,
      lesionesNuevas,
    });
  };

  const ejecutarRondaPostTemporada = (bonusFinalUsuario = 0, descontarCosto = 0) => {
    if (!estadoPostTemporada || !clubUsuarioId || !tactica) return;
    const clubesBase =
      descontarCosto > 0
        ? clubes.map((c) => {
            const clon = c.clonar();
            if (clon.id === clubUsuarioId) {
              clon.presupuestoFichajes -= descontarCosto;
            }
            return clon;
          })
        : clubes;

    const { nuevoEstado, clubesActualizados, resumenUsuario } = avanzarRondaPostTemporada({
      estado: estadoPostTemporada,
      clubes: clubesBase,
      clubUsuarioId,
      tacticaUsuario: tactica,
      bonusFinalUsuario,
    });
    setClubes(clubesActualizados);
    setEstadoPostTemporada(nuevoEstado);
    setUltimoResumen(resumenUsuario);
  };

  const handleJugarRondaPostTemporada = () => {
    if (!estadoPostTemporada || !clubUsuarioId || !tactica) return;
    const cruceUser = estadoPostTemporada.cruceUsuario;
    const etiquetaUpper = cruceUser?.etiqueta?.toUpperCase() ?? '';
    const esFinalDirecta1Ascenso =
      etiquetaUpper.includes('1° ASCENSO') ||
      (etiquetaUpper.startsWith('FINAL') && !etiquetaUpper.includes('SEMI'));
    const esFinalUsuario = Boolean(
      cruceUser && (estadoPostTemporada.fase === 'FINAL' || esFinalDirecta1Ascenso)
    );
    if (esFinalUsuario) {
      soundEngine.playEvento();
      setTovigginoParaCopa(false);
      setMostrarOfertaToviggino(true);
      return;
    }
    ejecutarRondaPostTemporada(0, 0);
  };

  const ejecutarRondaCopaArgentina = (bonusFinalUsuario = 0, descontarCosto = 0) => {
    if (!copaArgentina || !clubUsuarioId || !tactica) return;
    const clubesBase =
      descontarCosto > 0
        ? clubes.map((c) => {
            const clon = c.clonar();
            if (clon.id === clubUsuarioId) {
              clon.presupuestoFichajes -= descontarCosto;
            }
            return clon;
          })
        : clubes;

    const { nuevaCopa, clubesActualizados, resumenUsuario, usuarioSalioCampeonCopa } =
      avanzarRondaCopaArgentina({
        copa: copaArgentina,
        clubes: clubesBase,
        clubUsuarioId,
        tacticaUsuario: tactica,
        bonusFinalUsuario,
      });

    setCopaArgentina(nuevaCopa);
    setClubes(clubesActualizados);
    if (usuarioSalioCampeonCopa) {
      soundEngine.playAscenso();
    }
    if (resumenUsuario) {
      setUltimoResumen(resumenUsuario);
    }
  };

  const handleJugarRondaCopaArgentina = () => {
    if (!copaArgentina || !clubUsuarioId || !tactica) return;
    if (copaArgentina.rondaActual === 'FINAL' && copaArgentina.cruceUsuario) {
      soundEngine.playEvento();
      setTovigginoParaCopa(true);
      setMostrarOfertaToviggino(true);
      return;
    }
    soundEngine.playSilbato();
    ejecutarRondaCopaArgentina(0, 0);
  };

  const handleJugarJornadaLibertadores = () => {
    if (!libertadores || !clubUsuarioId || !tactica) return;
    soundEngine.playSilbato();
    const { nuevaLib, clubesActualizados, resumenUsuario, usuarioSalioCampeonLib } =
      avanzarJornadaLibertadores({
        lib: libertadores,
        clubes,
        clubUsuarioId,
        tacticaUsuario: tactica,
      });
    setLibertadores(nuevaLib);
    setClubes(clubesActualizados);
    if (usuarioSalioCampeonLib) {
      soundEngine.playAscenso();
    }
    if (resumenUsuario) {
      setUltimoResumen(resumenUsuario);
    }
  };

  const costoTovigginoFinal = (cat: Club['categoria']): number => {
    if (cat === 'PRIMERA') return 700_000;
    if (cat === 'B_NACIONAL') return 150_000;
    return 70_000;
  };

  const handleDecidirToviggino = (ponerPlata: boolean) => {
    setMostrarOfertaToviggino(false);
    if (!clubUsuarioId) return;
    const clubUser = clubes.find((c) => c.id === clubUsuarioId);
    if (!clubUser) return;
    const costo = costoTovigginoFinal(clubUser.categoria);
    soundEngine.playSilbato();
    const aplicaBonus = ponerPlata && clubUser.presupuestoFichajes >= costo;
    if (tovigginoParaCopa) {
      setTovigginoParaCopa(false);
      ejecutarRondaCopaArgentina(aplicaBonus ? 0.55 : 0, aplicaBonus ? costo : 0);
      return;
    }
    if (!estadoPostTemporada) return;
    ejecutarRondaPostTemporada(aplicaBonus ? 0.55 : 0, aplicaBonus ? costo : 0);
  };

  const handleCerrarTemporada = () => {
    if (!clubUsuarioId) return;
    const clubUser = clubes.find((c) => c.id === clubUsuarioId);
    const esCierreApertura = clubUser?.categoria === 'PRIMERA' && semestrePrimera === 'APERTURA';
    const resumen = cerrarTemporadaCompleta({
      temporadaActual,
      clubes,
      partidos,
      clubUsuarioId,
      estadoPost: estadoPostTemporada,
      campeonAperturaGuardado,
    });
    if (esCierreApertura) {
      setCampeonAperturaGuardado(resumen.campeonPrimera);
    }
    const copaFinalizada = !esCierreApertura
      ? completarCopaArgentinaSiPendiente(copaArgentina, clubes, clubUsuarioId)
      : copaArgentina;
    if (!esCierreApertura && copaFinalizada) {
      setCopaArgentina(copaFinalizada);
    }
    const libFinalizada = !esCierreApertura
      ? completarLibertadoresSiPendiente(libertadores, clubes, clubUsuarioId)
      : libertadores;
    if (!esCierreApertura && libFinalizada) {
      setLibertadores(libFinalizada);
    }
    const ganoCopa = Boolean(
      !esCierreApertura && copaFinalizada && copaFinalizada.campeonId === clubUsuarioId
    );
    const ganoLib = Boolean(
      !esCierreApertura && libFinalizada && libFinalizada.campeonId === clubUsuarioId
    );
    let clasifSigIds: string[] = [];
    if (!esCierreApertura) {
      clasifSigIds = calcularClasificadosLibertadoresSiguiente({
        clubes,
        partidos,
        campeonAperturaNombre: resumen.campeonAperturaPrimera,
        campeonClausuraNombre: resumen.campeonClausuraPrimera ?? resumen.campeonPrimera,
        campeonCopaArgentinaId: copaFinalizada?.campeonId,
      });
      setClasificadosLibProximoAnio(clasifSigIds);
    }
    const clasifSigNombres = clasifSigIds
      .map((id) => clubes.find((c) => c.id === id)?.nombre)
      .filter((n): n is string => Boolean(n));

    const etiquetaTorneo =
      clubUser?.categoria === 'PRIMERA'
        ? esCierreApertura
          ? `Apertura ${temporadaActual}`
          : `Clausura ${temporadaActual}`
        : `Temp. ${temporadaActual}`;
    if (clubUser) {
      setHistorialCarrera((prev) => [
        ...prev,
        {
          temporada: temporadaActual,
          etiquetaTorneo,
          clubId: clubUser.id,
          clubNombre: clubUser.nombre,
          clubSigla: clubUser.sigla,
          categoria: clubUser.categoria,
          posicionFinal: resumen.posicionFinalUsuario,
          campeon: resumen.usuarioSalioCampeon,
          copaArgentina: ganoCopa,
          libertadores: ganoLib,
          ascendio: !esCierreApertura && resumen.usuarioAscendio,
          descendio: !esCierreApertura && resumen.usuarioDescendio,
          despedido: false,
        },
      ]);
    }
    setResumenFinTemporada({
      ...resumen,
      esCierreApertura,
      campeonCopaArgentina: !esCierreApertura ? copaFinalizada?.campeonNombre : undefined,
      usuarioGanoCopaArgentina: ganoCopa,
      campeonLibertadores: !esCierreApertura ? libFinalizada?.campeonNombre : undefined,
      usuarioGanoLibertadores: ganoLib,
      usuarioClasificoLibertadores: !esCierreApertura && clasifSigIds.includes(clubUsuarioId),
      clasificadosLibertadoresSiguiente: !esCierreApertura ? clasifSigNombres : undefined,
    });
  };

  const handleSiguienteTemporada = () => {
    if (!clubUsuarioId || !resumenFinTemporada || !tactica) return;

    // Si en Primera terminó el APERTURA, pasamos al CLAUSURA del mismo año + Mercado de Invierno (5 semanas)
    // Conservamos intactos los partidos y tablas de B Nacional, B Metro y Federal A (van por la mitad del torneo)
    if (resumenFinTemporada.esCierreApertura) {
      const clubesClon = clubes.map((c) => {
        const clon = c.clonar();
        clon.plantel.forEach((j) => {
          j.energia = 96;
          j.semanasLesionado = 0;
          j.semanasSancionado = 0;
        });
        return clon;
      });

      const maxFechaApertura = obtenerTotalFechasCategoria(partidos, 'PRIMERA');
      // Conservamos los partidos jugados del Apertura de Primera para que la Tabla Anual acumule Apertura + Clausura
      const partidosConservados = partidos.filter(
        (p) => p.categoria !== 'PRIMERA' || p.torneo === 'APERTURA'
      );
      const clausuraPrimera = generarFixtureCategoria(clubesClon, 'PRIMERA').map((p) => ({
        ...p,
        id: p.id.replace('APERTURA', 'CLAUSURA'),
        fecha: p.fecha + maxFechaApertura,
        torneo: 'CLAUSURA' as const,
        localId: p.visitanteId,
        visitanteId: p.localId,
      }));

      setClubes(clubesClon);
      setPartidos([...partidosConservados, ...clausuraPrimera]);
      setSemestrePrimera('CLAUSURA');
      setOffsetFechaClausura(maxFechaApertura);
      setFechaTorneo(maxFechaApertura + 1);
      setMercadoInvierno({ activo: true, semana: 1, yaOcurrio: false });
      setBanderazosAplicados([]);
      setReportesScouting([]);
      setOfertasRecibidas([]);
      setPedidosIndividuales([]);
      setEstadoPostTemporada(null);
      setResumenFinTemporada(null);
      setUltimoResumen(null);
      setDerrotasConsecutivas(0);
      setPartidosSinGanar(0);
      setMostrarConsejoAyudante(false);
      setEventoAleatorioActual(null);
      setModificadoresEvento(MODIFICADORES_NEUTROS);
      return;
    }

    // ¿Se completaron las 10 temporadas de la carrera? -> Mostrar Salón de la Fama / Fin de Carrera
    if (temporadaActual >= TEMPORADA_INICIAL + MAX_TEMPORADAS_CARRERA - 1) {
      soundEngine.playAscenso();
      setResumenFinTemporada(null);
      setMostrarFinCarrera(true);
      return;
    }

    // Si terminó último en B Metro o Federal A -> descenso simbólico a Primera C / Regional y despido automático
    if (
      resumenFinTemporada.usuarioDescendio &&
      (resumenFinTemporada.categoriaUsuario === 'B_METRO' ||
        resumenFinTemporada.categoriaUsuario === 'FEDERAL_A')
    ) {
      const destinoDescenso =
        resumenFinTemporada.categoriaUsuario === 'B_METRO'
          ? 'Primera C'
          : 'Torneo Regional Amateur';
      setHistorialCarrera((prev) =>
        prev.length === 0
          ? prev
          : prev.map((reg, i) => (i === prev.length - 1 ? { ...reg, despedido: true } : reg))
      );
      setResumenFinTemporada(null);
      setMotivoDespido({
        titulo: `DESCENSO A ${destinoDescenso.toUpperCase()}`,
        detalle: `Terminaste último en ${
          resumenFinTemporada.categoriaUsuario === 'B_METRO' ? 'B Metropolitana' : 'Federal A'
        } y el club descendió a ${destinoDescenso}. La dirigencia rescindió tu contrato y deberás buscar un nuevo club del ascenso.`,
        derrotasConsecutivas,
        posicionFinal: resumenFinTemporada.posicionFinalUsuario,
      });
      return;
    }

    // Fin de año real: primero llegan OFERTAS DE OTROS CLUBES según rendimiento (antes de renovar plantel)
    const clubUser = clubes.find((c) => c.id === clubUsuarioId);
    if (clubUser) {
      const subenAPrimera = new Set(resumenFinTemporada.ascendidosBNacional.map((x) => x.id));
      const bajanABNacional = new Set(resumenFinTemporada.descendidosPrimera.map((x) => x.id));
      const subenABNacional = new Set([
        ...resumenFinTemporada.ascendidosBMetro.map((x) => x.id),
        ...resumenFinTemporada.ascendidosFederalA.map((x) => x.id),
      ]);
      const bajanABMetro = new Set(
        resumenFinTemporada.descendidosBNacional
          .filter((x) => x.destino === 'B_METRO')
          .map((x) => x.id)
      );
      const bajanAFederalA = new Set(
        resumenFinTemporada.descendidosBNacional
          .filter((x) => x.destino === 'FEDERAL_A')
          .map((x) => x.id)
      );

      const categoriaProximaDe = (c: Club): Club['categoria'] => {
        if (subenAPrimera.has(c.id)) return 'PRIMERA';
        if (bajanABNacional.has(c.id)) return 'B_NACIONAL';
        if (subenABNacional.has(c.id)) return 'B_NACIONAL';
        if (bajanABMetro.has(c.id)) return 'B_METRO';
        if (bajanAFederalA.has(c.id)) return 'FEDERAL_A';
        return c.categoria;
      };

      const categoriaProximaActual = categoriaProximaDe(clubUser);

      // ¿Jugó una Final por el Ascenso aunque no haya logrado ascender?
      const jugoFinalAscenso =
        resumenFinTemporada.categoriaUsuario !== 'PRIMERA' &&
        !resumenFinTemporada.usuarioAscendio &&
        (resumenFinTemporada.posicionFinalUsuario === 1 ||
          resumenFinTemporada.historialPostUsuario.some(
            (h) =>
              h.ronda.toUpperCase().includes('FINAL') &&
              (h.localId === clubUsuarioId || h.visitanteId === clubUsuarioId)
          ));

      let categoriasObjetivo: Club['categoria'][] = [categoriaProximaActual];
      let motivoResumen = `Tu campaña en ${clubUser.nombre} despertó interés en ${
        categoriaProximaActual === 'PRIMERA'
          ? 'Primera División'
          : categoriaProximaActual === 'B_NACIONAL'
            ? 'Primera Nacional'
            : categoriaProximaActual === 'B_METRO'
              ? 'B Metropolitana'
              : 'Federal A'
      }`;

      if (resumenFinTemporada.usuarioAscendio) {
        categoriasObjetivo = [categoriaProximaActual];
        motivoResumen = `¡Tras lograr el ascenso, te buscan clubes de ${
          categoriaProximaActual === 'PRIMERA' ? 'Primera División' : 'Primera Nacional'
        }!`;
      } else if (jugoFinalAscenso) {
        const catSuperior: Club['categoria'] =
          resumenFinTemporada.categoriaUsuario === 'B_NACIONAL' ? 'PRIMERA' : 'B_NACIONAL';
        categoriasObjetivo = [catSuperior];
        motivoResumen = `¡Llegar a la final por el ascenso te abrió puertas en ${
          catSuperior === 'PRIMERA' ? 'Primera División' : 'Primera Nacional'
        }!`;
      } else if (resumenFinTemporada.usuarioSalioCampeon) {
        categoriasObjetivo = ['PRIMERA'];
        motivoResumen = '¡Saliste campeón! Clubes importantes de Primera quieren contratarte.';
      }

      // Criterio realista de prestigio para ofertas de clubes:
      // Los gigantes de Primera solo te llaman si ya estás en Primera y saliste campeón o peleaste bien arriba (Top 4)
      const GIGANTES_PRIMERA = new Set([
        'river',
        'boca',
        'racing',
        'independiente',
        'san-lorenzo',
        'velez',
        'estudiantes',
        'talleres',
      ]);
      const puedeRecibirGigantesPrimera =
        resumenFinTemporada.categoriaUsuario === 'PRIMERA' &&
        (resumenFinTemporada.usuarioSalioCampeon ||
          resumenFinTemporada.usuarioGanoCopaArgentina ||
          resumenFinTemporada.posicionFinalUsuario <= 4);

      const candidatosRaw = clubes
        .filter((c) => c.id !== clubUsuarioId)
        .map((c) => ({ club: c, catProx: categoriaProximaDe(c) }))
        .filter((x) => categoriasObjetivo.includes(x.catProx));

      const candidatosFiltrados = candidatosRaw.filter(({ club, catProx }) => {
        if (catProx === 'PRIMERA' && !puedeRecibirGigantesPrimera) {
          if (GIGANTES_PRIMERA.has(club.id) || club.valoracionGeneral >= 7.75) {
            return false;
          }
        }
        // Si venís de B Metro/Federal A solo por jugar la final (sin ascender), evitá los 3 cucos de la B Nacional
        if (
          catProx === 'B_NACIONAL' &&
          jugoFinalAscenso &&
          !resumenFinTemporada.usuarioAscendio &&
          club.valoracionGeneral >= 6.7
        ) {
          return false;
        }
        return true;
      });

      const candidatos = candidatosFiltrados.length >= 2 ? candidatosFiltrados : candidatosRaw;

      // Ordenar aleatoriamente (con ligera preferencia por clubes más grandes si salió campeón)
      const mezclados = [...candidatos].sort((a, b) => {
        if (resumenFinTemporada.usuarioSalioCampeon) {
          return b.club.valoracionGeneral - a.club.valoracionGeneral + (Math.random() - 0.5) * 1.5;
        }
        return Math.random() - 0.5;
      });

      const ofertas: OfertaClubFinTemporada[] = mezclados.slice(0, 4).map(({ club, catProx }) => ({
        club,
        categoriaProxima: catProx,
        motivo: resumenFinTemporada.usuarioAscendio
          ? `Quieren replicar tu campaña de ascenso en ${club.nombre}.`
          : jugoFinalAscenso
            ? `Te vieron jugar la final y te ofrecen dar el salto de categoría.`
            : resumenFinTemporada.usuarioSalioCampeon
              ? `Buscan un DT campeón para pelear todo la próxima temporada.`
              : `Te ofrecen un nuevo proyecto deportivo para la temporada ${temporadaActual + 1}.`,
      }));

      setOfertasFinTemporada({
        categoriaProximaActual,
        motivoResumen,
        ofertas,
      });
      return;
    }

    continuarARenovacionesClubActual();
  };

  const continuarARenovacionesClubActual = () => {
    setOfertasFinTemporada(null);
    const clubUser = clubes.find((c) => c.id === clubUsuarioId);
    const hayContratosPorVencer = Boolean(
      clubUser?.plantel.some((j) => !j.esPrestamo && j.aniosContrato <= 1)
    );
    if (hayContratosPorVencer) {
      setMostrarRenovaciones(true);
      return;
    }
    ejecutarCambioDeAnio({});
  };

  const handleAceptarOfertaOtroClubFinTemporada = (nuevoClubId: string) => {
    setOfertasFinTemporada(null);
    ejecutarCambioDeAnio(undefined, nuevoClubId);
  };

  const ejecutarCambioDeAnio = (
    renovacionesUsuario?: Record<string, { salarioSemanal: number; aniosContrato: number }>,
    nuevoClubId?: string
  ) => {
    if (!clubUsuarioId || !resumenFinTemporada || !tactica) return;
    const clubDestinoId = nuevoClubId ?? clubUsuarioId;

    const {
      clubesNuevos,
      partidosNuevos,
      titularesNuevos,
      juvenilesSubidosUsuario,
    } = prepararSiguienteTemporada({
      clubes,
      resumen: resumenFinTemporada,
      clubUsuarioId: clubDestinoId,
      renovacionesUsuario: nuevoClubId ? undefined : renovacionesUsuario,
    });
    const clubUserNuevo = clubesNuevos.find((c) => c.id === clubDestinoId)!;

    if (nuevoClubId) {
      setClubUsuarioId(nuevoClubId);
    }
    setClubes(clubesNuevos);
    setPartidos(partidosNuevos);
    const nuevaTemporadaNum = temporadaActual + 1;
    setTemporadaActual(nuevaTemporadaNum);
    setCopaArgentina(iniciarCopaArgentina(clubesNuevos, clubDestinoId, nuevaTemporadaNum));
    const clasifIds =
      clasificadosLibProximoAnio.length >= 6
        ? clasificadosLibProximoAnio
        : obtenerClasificadosLibertadoresIniciales(clubesNuevos);
    setLibertadores(
      iniciarCopaLibertadores({
        clubes: clubesNuevos,
        clasificadosArgIds: clasifIds,
        clubUsuarioId: clubDestinoId,
        temporada: nuevaTemporadaNum,
      })
    );
    setJuvenilesSubidosAviso(nuevoClubId ? [] : juvenilesSubidosUsuario);
    setSemestrePrimera('APERTURA');
    setCampeonAperturaGuardado(undefined);
    setOffsetFechaClausura(0);
    setSemanaCalendario(1);
    setFechaTorneo(1);
    setMercadoInvierno({ activo: false, semana: 0, yaOcurrio: false });
    setBanderazosAplicados([]);
    setReportesScouting([]);
    setEstadoPostTemporada(null);
    setResumenFinTemporada(null);
    setMostrarRenovaciones(false);
    setOfertasFinTemporada(null);
    setUltimoResumen(null);
    setDerrotasConsecutivas(0);
    setPartidosSinGanar(0);
    setMostrarConsejoAyudante(false);
    setEventoAleatorioActual(null);
    setModificadoresEvento(MODIFICADORES_NEUTROS);
    setSemanasSinEvento(0);
    setJuvenilesOfrecidosTemporada(0);
    setConteoEventosTemporada({});
    setUltimoTipoEvento(null);
    setChiquiEnContra(false);
    setUltimaSemanaArbitro(null);
    setFechasBrujaRestantes(0);
    setFechasAutoQuemadoRestantes(0);
    setOfertasRecibidas([]);
    setPedidosIndividuales([]);
    setEncargosFiltros(crearEncargosIniciales(clubUserNuevo.categoria));
    setTactica({
      ...tactica,
      formacion: '4-4-2',
      titularesIds: titularesNuevos,
    });
    setMostrarIntroClub(true);
  };

  const handleResolverEventoAleatorio = (opcionId?: string) => {
    if (!eventoAleatorioActual || !clubUsuarioId) {
      setEventoAleatorioActual(null);
      return;
    }
    const clubUsuario = clubes.find((c) => c.id === clubUsuarioId);
    if (!clubUsuario) {
      setEventoAleatorioActual(null);
      return;
    }

    const {
      clubActualizado,
      modificadores,
      activarChiquiEnContra,
      fechasBrujaActivadas,
      fechasAutoQuemadoActivadas,
    } = aplicarEventoAleatorio({
      evento: eventoAleatorioActual,
      opcionId,
      clubUsuario,
    });

    setClubes((prev) => prev.map((c) => (c.id === clubUsuarioId ? clubActualizado : c)));
    let bonusExtra = 0;
    const etiquetasExtra: string[] = [];
    if (modificadores.etiquetaActiva) etiquetasExtra.push(modificadores.etiquetaActiva);

    if (fechasBrujaActivadas && fechasBrujaActivadas > 0) {
      setFechasBrujaRestantes(fechasBrujaActivadas);
    } else if (fechasBrujaRestantes > 0) {
      bonusExtra += 0.25;
      etiquetasExtra.push(`🔮 Bruja (${fechasBrujaRestantes}f)`);
    }

    if (fechasAutoQuemadoActivadas && fechasAutoQuemadoActivadas > 0) {
      setFechasAutoQuemadoRestantes(fechasAutoQuemadoActivadas);
    } else if (fechasAutoQuemadoRestantes > 0) {
      bonusExtra += 0.35;
      etiquetasExtra.push(`🔥 Plantel alertado (${fechasAutoQuemadoRestantes}f)`);
    }

    setModificadoresEvento({
      ...modificadores,
      bonusGeneral: modificadores.bonusGeneral + bonusExtra,
      etiquetaActiva: etiquetasExtra.length > 0 ? etiquetasExtra.join(' • ') : undefined,
    });
    if (activarChiquiEnContra) {
      setChiquiEnContra(true);
    }
    setEventoAleatorioActual(null);
  };

  const handleNuevaCarreraTrasDespido = () => {
    const esFinDeTemporada = fechaTorneo > totalFechasUsuario;
    const clubQueMeEcho = clubes.find((c) => c.id === clubUsuarioId);
    setClubUsuarioId(null);
    setUltimoResumen(null);
    setMotivoDespido(null);
    setDerrotasConsecutivas(0);
    setPartidosSinGanar(0);
    setMostrarConsejoAyudante(false);
    setEventoAleatorioActual(null);
    setModificadoresEvento(MODIFICADORES_NEUTROS);
    setSemanasSinEvento(0);
    setChiquiEnContra(false);
    setUltimaSemanaArbitro(null);
    setFechasBrujaRestantes(0);
    setFechasAutoQuemadoRestantes(0);
    setBoletinMercadoActual(null);
    setOfertasRecibidas([]);
    setPedidosIndividuales([]);

    if (esFinDeTemporada) {
      // Si terminó la temporada completa, ahí sí arranca un nuevo año desde 0
      setContinuarTemporadaEnCurso(false);
      setJuvenilesOfrecidosTemporada(0);
      setReportesScouting([]);
      setEncargosFiltros(crearEncargosIniciales('B_NACIONAL'));
      setClubes(cargarClubesIniciales());
    } else {
      // Si te echaron en medio del torneo, registramos el despido en el historial y sorteamos 6 ofertas
      setContinuarTemporadaEnCurso(true);
      if (clubQueMeEcho) {
        if (motivoDespido) {
          setHistorialCarrera((prev) => [
            ...prev,
            {
              temporada: temporadaActual,
              etiquetaTorneo: `Temp. ${temporadaActual}`,
              clubId: clubQueMeEcho.id,
              clubNombre: clubQueMeEcho.nombre,
              clubSigla: clubQueMeEcho.sigla,
              categoria: clubQueMeEcho.categoria,
              posicionFinal: motivoDespido.posicionFinal,
              campeon: false,
              ascendio: false,
              descendio: false,
              despedido: true,
            },
          ]);
        }
        setClubesOfertadosIds(sortearOfertasTrasDespido(clubes, clubQueMeEcho, 6));
      }
    }

    setPantalla('SELECCION_CLUB');
  };

  const handleAplicarBanderazoClasico = (partidoId: string) => {
    if (!clubUsuarioId || banderazosAplicados.includes(partidoId)) return;
    soundEngine.playVictoria();
    setBanderazosAplicados((prev) => [...prev, partidoId]);
    setClubes((prevClubes) =>
      prevClubes.map((c) => {
        if (c.id !== clubUsuarioId) return c;
        const clon = c.clonar();
        for (const j of clon.plantel) {
          if (!j.estaLesionado) {
            j.ajustarEnergia(18);
          }
        }
        return clon;
      })
    );
  };

  const handleToggleTransferible = (jugadorId: string) => {
    if (!clubUsuarioId) return;
    setClubes((prev) =>
      prev.map((c) => {
        if (c.id !== clubUsuarioId) return c;
        const clon = c.clonar();
        const jug = clon.obtenerJugador(jugadorId);
        if (!jug || jug.esPrestamo) return clon;
        if (jug.esTransferible) {
          jug.esTransferible = false;
        } else {
          const actuales = clon.plantel.filter((x) => x.esTransferible).length;
          if (actuales < 3) {
            jug.esTransferible = true;
          }
        }
        return clon;
      })
    );
  };

  const handleReiniciarCarreraCompleta = () => {
    setMostrarFinCarrera(false);
    setHistorialCarrera([]);
    setStatsCarrera({ g: 0, e: 0, p: 0 });
    setClubUsuarioId(null);
    setClubes(cargarClubesIniciales());
    setPartidos([]);
    setTemporadaActual(TEMPORADA_INICIAL);
    setSemestrePrimera('APERTURA');
    setOffsetFechaClausura(0);
    setSemanaCalendario(1);
    setFechaTorneo(1);
    setMercadoInvierno({ activo: false, semana: 0, yaOcurrio: false });
    setEstadoPostTemporada(null);
    setResumenFinTemporada(null);
    setMostrarRenovaciones(false);
    setUltimoResumen(null);
    setResumenBloque(null);
    setConsecuenciaClasico(null);
    setBanderazosAplicados([]);
    setReportesScouting([]);
    setOfertasRecibidas([]);
    setPedidosIndividuales([]);
    setContinuarTemporadaEnCurso(false);
    setChiquiEnContra(false);
    setUltimaSemanaArbitro(null);
    setFechasBrujaRestantes(0);
    setFechasAutoQuemadoRestantes(0);
    setPantalla('BIENVENIDA');
  };

  const botonMuteFlotante = (
    <button
      type="button"
      onClick={() => soundEngine.toggleMute()}
      title={audioMuted ? 'Activar sonido del juego' : 'Silenciar sonido del juego'}
      aria-label={audioMuted ? 'Activar sonido' : 'Silenciar sonido'}
      className={`fixed top-3 right-3 z-50 flex cursor-pointer items-center gap-1.5 border-2 border-[#0b1528] px-2.5 py-2 font-display text-[10px] font-black uppercase shadow-[3px_3px_0px_#0b1528] transition-colors sm:top-4 sm:right-4 sm:px-3 sm:text-xs ${
        audioMuted
          ? 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
          : 'bg-amber-300 text-[#0b1528] hover:bg-amber-200'
      }`}
    >
      {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      <span className="hidden sm:inline">{audioMuted ? 'Mute' : 'Sonido'}</span>
    </button>
  );

  if (pantalla === 'BIENVENIDA') {
    return (
      <>
        {botonMuteFlotante}
        <WelcomeScreen
          dtInicial={{ nombre: nombreDT, fotoUrl: fotoDT }}
          onContinuar={handleConfirmarDT}
        />
      </>
    );
  }

  if (pantalla === 'DIFICULTAD') {
    return (
      <>
        {botonMuteFlotante}
        <DifficultyScreen
          nombreDT={nombreDT}
          fotoDT={fotoDT}
          onElegirModo={handleElegirDificultad}
          onVolverDT={() => setPantalla('BIENVENIDA')}
        />
      </>
    );
  }

  if (pantalla === 'SELECCION_CLUB' || !clubUsuarioId || !tactica) {
    return (
      <>
        {botonMuteFlotante}
        <StartScreen
          nombreDT={nombreDT}
          fotoDT={fotoDT}
          clubes={clubes}
          clubesOfertadosIds={clubesOfertadosIds}
          onSeleccionarClub={handleSeleccionarClub}
          onVolverBienvenida={() => setPantalla('DIFICULTAD')}
        />
      </>
    );
  }

  const clubUserActual = clubes.find((c) => c.id === clubUsuarioId);
  const tocaPartidoCopa = Boolean(
    clubUserActual &&
      !enVentanaMercado &&
      !estadoPostTemporada &&
      copaArgentina &&
      !copaArgentina.usuarioEliminado &&
      copaArgentina.cruceUsuario &&
      tocaRondaCopaEnFecha(copaArgentina, clubUserActual.categoria, fechaTorneo)
  );
  const tocaPartidoLibertadores = Boolean(
    clubUserActual &&
      !enVentanaMercado &&
      !estadoPostTemporada &&
      !tocaPartidoCopa &&
      libertadores &&
      !libertadores.usuarioEliminado &&
      libertadores.cruceUsuario &&
      tocaJornadaLibertadoresEnFecha(libertadores, clubUserActual.categoria, fechaTorneo)
  );
  const cruceFinalToviggino = tovigginoParaCopa
    ? copaArgentina?.cruceUsuario ?? null
    : estadoPostTemporada?.cruceUsuario ?? null;
  const rivalFinalToviggino =
    mostrarOfertaToviggino && cruceFinalToviggino
      ? clubes.find(
          (c) =>
            c.id ===
            (cruceFinalToviggino.localId === clubUsuarioId
              ? cruceFinalToviggino.visitanteId
              : cruceFinalToviggino.localId)
        )
      : null;

  return (
    <>
      <Dashboard
        nombreDT={nombreDT}
        fotoDT={fotoDT}
        clubes={clubes}
      clubUsuarioId={clubUsuarioId}
      partidos={partidos}
      temporadaActual={temporadaActual}
      semestrePrimera={semestrePrimera}
      offsetFechaClausura={offsetFechaClausura}
      semanaCalendario={semanaCalendario}
      fechaTorneo={fechaTorneo}
      totalFechas={totalFechasUsuario}
      enVentanaMercado={enVentanaMercado}
      esMercadoInvierno={mercadoInvierno.activo}
      semanaMercadoActual={semanaMercadoActual}
      totalSemanasMercado={totalSemanasMercado}
      fechaMitadTemporada={fechaMitadTemporada}
      tactica={tactica}
      estadoPostTemporada={estadoPostTemporada}
      copaArgentina={copaArgentina}
      tocaPartidoCopaArgentina={tocaPartidoCopa}
      libertadores={libertadores}
      tocaPartidoLibertadores={tocaPartidoLibertadores}
      resumenFinTemporada={ofertasFinTemporada ? null : resumenFinTemporada}
      mostrarRenovaciones={mostrarRenovaciones}
      juvenilesSubidosAviso={juvenilesSubidosAviso}
      mostrarFinCarrera={mostrarFinCarrera}
      historialCarrera={historialCarrera}
      statsCarrera={statsCarrera}
      derrotasConsecutivas={derrotasConsecutivas}
      partidosSinGanar={partidosSinGanar}
      mostrarConsejoAyudante={mostrarConsejoAyudante}
      motivoDespido={motivoDespido}
      mostrarIntroClub={mostrarIntroClub}
      eventoAleatorioActual={eventoAleatorioActual}
      modificadoresEvento={modificadoresEvento}
      ultimoResumen={ultimoResumen}
      resumenBloque={resumenBloque}
      consecuenciaClasico={consecuenciaClasico}
      boletinMercadoActual={boletinMercadoActual}
      reportesScouting={reportesScouting}
      ofertasRecibidas={ofertasRecibidas}
      encargosFiltros={encargosFiltros}
      pedidosIndividuales={pedidosIndividuales}
      banderazosAplicados={banderazosAplicados}
      onAplicarBanderazoClasico={handleAplicarBanderazoClasico}
      onCambiarTactica={setTactica}
      onActualizarEncargoFiltros={handleActualizarEncargoFiltros}
      onTogglePedidoIndividual={handleTogglePedidoIndividual}
      onAvanzarSemanaMercado={handleAvanzarSemanaMercado}
      onSaltearMercado={handleSaltearMercado}
      onSimularFecha={handleSimularFecha}
      onAdelantarFechasBNacional={handleAdelantarFechasBNacional}
      onJugarRondaPostTemporada={handleJugarRondaPostTemporada}
      onJugarRondaCopaArgentina={handleJugarRondaCopaArgentina}
      onJugarJornadaLibertadores={handleJugarJornadaLibertadores}
      onCerrarTemporada={handleCerrarTemporada}
      onSiguienteTemporada={handleSiguienteTemporada}
      onConfirmarRenovaciones={ejecutarCambioDeAnio}
      onCerrarJuvenilesSubidos={() => setJuvenilesSubidosAviso([])}
      onAceptarOferta={handleAceptarOferta}
      onRechazarOferta={handleRechazarOferta}
      onFicharJugador={handleFicharJugador}
      onCerrarBoletinMercado={() => setBoletinMercadoActual(null)}
      onCerrarIntroClub={() => setMostrarIntroClub(false)}
      onCerrarConsejoAyudante={() => setMostrarConsejoAyudante(false)}
      onResolverEventoAleatorio={handleResolverEventoAleatorio}
      onToggleTransferible={handleToggleTransferible}
      onCerrarResumen={() => setUltimoResumen(null)}
      onCerrarResumenBloque={() => setResumenBloque(null)}
      onCerrarConsecuenciaClasico={() => setConsecuenciaClasico(null)}
      onNuevaCarreraTrasDespido={handleNuevaCarreraTrasDespido}
      onReiniciarCarreraCompleta={handleReiniciarCarreraCompleta}
    />

      {ofertasFinTemporada && clubUserActual && (
        <ClubOffersModal
          nombreDT={nombreDT}
          temporadaQueTermina={temporadaActual}
          clubActual={clubUserActual}
          categoriaProximaActual={ofertasFinTemporada.categoriaProximaActual}
          motivoResumen={ofertasFinTemporada.motivoResumen}
          ofertasOtrosClubes={ofertasFinTemporada.ofertas}
          onRenovarClubActual={continuarARenovacionesClubActual}
          onAceptarOtroClub={handleAceptarOfertaOtroClubFinTemporada}
        />
      )}

      {mostrarOfertaToviggino && clubUserActual && cruceFinalToviggino && (
        <TovigginoFinalModal
          categoria={clubUserActual.categoria}
          etiquetaFinal={
            tovigginoParaCopa
              ? 'FINAL COPA ARGENTINA'
              : cruceFinalToviggino.etiqueta ?? estadoPostTemporada?.etiquetaFase ?? 'FINAL'
          }
          rivalNombre={rivalFinalToviggino?.nombre ?? 'Rival'}
          presupuestoActual={clubUserActual.presupuestoFichajes}
          costoSoborno={costoTovigginoFinal(clubUserActual.categoria)}
          onDecidir={handleDecidirToviggino}
        />
      )}
    </>
  );
}

export default App;
