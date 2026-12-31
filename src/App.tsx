import { useEffect, useState } from 'react';
import { Dashboard, DifficultyScreen, StartScreen, WelcomeScreen } from './components';
import type { ModoDificultad } from './components/DifficultyScreen';
import type { DatosDT } from './components/WelcomeScreen';
import { cargarClubesIniciales } from './data/database';
import {
  MAX_SCOUTING_INDIVIDUAL_SEMANAL,
  MODIFICADORES_NEUTROS,
  SEMANAS_MERCADO_INICIAL,
  aplicarEventoAleatorio,
  avanzarRondaPostTemporada,
  calcularTabla,
  cerrarTemporadaCompleta,
  crearEncargosIniciales,
  evaluarDespidoDT,
  generarBoletinMercado,
  generarEventoAleatorioSemanal,
  generarFixtureCompleto,
  iniciarPostTemporada,
  obtenerTotalFechasCategoria,
  prepararSiguienteTemporada,
  procesarScoutingSemanal,
  seleccionarMejorOnce,
  simularFechaCompleta,
  soundEngine,
} from './engine';
import {
  Club,
  type BoletinMercadoSemanal,
  type ConfigTactica,
  type EncargoScoutingFiltros,
  type EstadoPostTemporada,
  type EventoAleatorio,
  type ModificadoresFechaEvento,
  type MotivoDespido,
  type OfertaJugador,
  type Partido,
  type PedidoScoutingIndividual,
  type ReporteScouting,
  type ResumenFechaUsuario,
  type ResumenFinTemporada,
  type TipoEventoAleatorio,
} from './models';

const TOTAL_FECHAS = 22;

type Pantalla = 'BIENVENIDA' | 'DIFICULTAD' | 'SELECCION_CLUB' | 'DASHBOARD';

function sortearOfertasAscenso(listaClubes: Club[], cantidad = 5): string[] {
  const delAscenso = listaClubes.filter((c) => c.categoria !== 'PRIMERA');
  const copia = [...delAscenso];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, cantidad).map((c) => c.id);
}

export function App() {
  const [pantalla, setPantalla] = useState<Pantalla>('BIENVENIDA');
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
  const [resumenFinTemporada, setResumenFinTemporada] =
    useState<ResumenFinTemporada | null>(null);
  const [ultimoResumen, setUltimoResumen] = useState<ResumenFechaUsuario | null>(null);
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

  // Estado del mercado de pases y sistema de scouting
  const [boletinMercadoActual, setBoletinMercadoActual] =
    useState<BoletinMercadoSemanal | null>(null);
  const [reportesScouting, setReportesScouting] = useState<ReporteScouting[]>([]);
  const [ofertasRecibidas, setOfertasRecibidas] = useState<OfertaJugador[]>([]);
  const [encargosFiltros, setEncargosFiltros] = useState<EncargoScoutingFiltros[]>(() =>
    crearEncargosIniciales('B_NACIONAL')
  );
  const [pedidosIndividuales, setPedidosIndividuales] = useState<PedidoScoutingIndividual[]>([]);

  const fechaTorneo = Math.max(1, semanaCalendario - SEMANAS_MERCADO_INICIAL);
  const clubUsuarioActual = clubes.find((c) => c.id === clubUsuarioId);
  const totalFechasUsuario = clubUsuarioActual
    ? obtenerTotalFechasCategoria(partidos, clubUsuarioActual.categoria)
    : TOTAL_FECHAS;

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
      setClubesOfertadosIds(sortearOfertasAscenso(clubes, 5));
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
    // Empieza en Semana 1 sin jugadores ojeados ni ofertas aún: el DT configura su scouting primero
    setReportesScouting([]);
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
    if (!clubUsuarioId || semanaCalendario > SEMANAS_MERCADO_INICIAL) return;
    const clubesActualizados = clubes.map((c) => {
      const clon = c.clonar();
      clon.plantel.forEach((j) => j.ajustarEnergia(100));
      return clon;
    });
    setClubes(clubesActualizados);
    setSemanaCalendario(SEMANAS_MERCADO_INICIAL + 1);
    setPedidosIndividuales([]);
    setBoletinMercadoActual(null);
  };

  const handleAvanzarSemanaMercado = () => {
    if (!clubUsuarioId || semanaCalendario > SEMANAS_MERCADO_INICIAL) return;

    // Recuperar un poco de energía de pretemporada
    const clubesActualizados = clubes.map((c) => {
      const clon = c.clonar();
      clon.plantel.forEach((j) => j.ajustarEnergia(10));
      return clon;
    });
    const clubUsuario = clubesActualizados.find((c) => c.id === clubUsuarioId)!;
    const siguienteSemana = semanaCalendario + 1;

    // Procesar scouting semanal (pedidos por equipo + 3-4 por filtros si está activo)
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
    if (nuevosReportes.length > 0) {
      setReportesScouting((prev) => [...nuevosReportes, ...prev]);
    }

    if (siguienteSemana <= SEMANAS_MERCADO_INICIAL) {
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
      // Cierra el mercado y arranca la Fecha 1: ya puede disparar un evento de previa del debut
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
      });
      setEventoAleatorioActual(eventoDebut);
      setSemanasSinEvento(eventoDebut ? 0 : 1);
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
    jugador.esPrestamo = modalidad === 'PRESTAMO';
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
      semanaCalendario <= SEMANAS_MERCADO_INICIAL ||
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

    // También procesamos el scouting semanal durante el torneo
    const siguienteSemana = semanaCalendario + 1;
    const yaOjeadosIds = new Set(reportesScouting.map((r) => r.jugadorId));
    const nuevosReportes = procesarScoutingSemanal({
      semanaCalendario: siguienteSemana,
      clubUsuarioId,
      clubes: resultado.clubesActualizados,
      encargosFiltros,
      pedidosIndividuales,
      jugadoresYaOjeadosIds: yaOjeadosIds,
    });

    // Calcular racha de derrotas y partidos sin ganar del usuario
    let nuevaRachaDerrotas = derrotasConsecutivas;
    let nuevaRachaSinGanar = partidosSinGanar;
    if (resultado.resumenUsuario) {
      const { partido, esLocal } = resultado.resumenUsuario;
      const gl = partido.golesLocal ?? 0;
      const gv = partido.golesVisitante ?? 0;
      const gano = esLocal ? gl > gv : gv > gl;
      const perdio = esLocal ? gl < gv : gv < gl;
      nuevaRachaDerrotas = perdio ? derrotasConsecutivas + 1 : 0;
      nuevaRachaSinGanar = gano ? 0 : partidosSinGanar + 1;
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
    setPedidosIndividuales([]);
    setModificadoresEvento(MODIFICADORES_NEUTROS);
    if (nuevosReportes.length > 0) {
      setReportesScouting((prev) => [...nuevosReportes, ...prev]);
    }

    // Evaluar si ocurre un evento aleatorio para la próxima fecha del torneo, o si arrancan Final/Reducido
    const proximaFecha = fechaTorneo + 1;
    if (!despido && proximaFecha <= totalFechasUsuario) {
      const proximoPartido = resultado.partidosActualizados.find(
        (p) =>
          p.fecha === proximaFecha &&
          p.categoria === clubUsuarioActualizado.categoria &&
          (p.localId === clubUsuarioId || p.visitanteId === clubUsuarioId)
      );
      const evento = generarEventoAleatorioSemanal({
        clubUsuario: clubUsuarioActualizado,
        esLocalProximo: proximoPartido?.localId === clubUsuarioId,
        esClasicoProximo: Boolean(proximoPartido?.esClasico),
        semanaCalendario: siguienteSemana,
        semanasSinEvento,
        juvenilesOfrecidosTemporada,
        conteoEventosTemporada,
        ultimoTipoEvento,
      });
      setEventoAleatorioActual(evento);
      setSemanasSinEvento(evento ? 0 : semanasSinEvento + 1);
      if (evento) {
        setUltimoTipoEvento(evento.tipo);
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

  const handleJugarRondaPostTemporada = () => {
    if (!estadoPostTemporada || !clubUsuarioId || !tactica) return;
    const { nuevoEstado, clubesActualizados, resumenUsuario } = avanzarRondaPostTemporada({
      estado: estadoPostTemporada,
      clubes,
      clubUsuarioId,
      tacticaUsuario: tactica,
    });
    setClubes(clubesActualizados);
    setEstadoPostTemporada(nuevoEstado);
    setUltimoResumen(resumenUsuario);
  };

  const handleCerrarTemporada = () => {
    if (!clubUsuarioId) return;
    const resumen = cerrarTemporadaCompleta({
      temporadaActual,
      clubes,
      partidos,
      clubUsuarioId,
      estadoPost: estadoPostTemporada,
    });
    setResumenFinTemporada(resumen);
  };

  const handleSiguienteTemporada = () => {
    if (!clubUsuarioId || !resumenFinTemporada || !tactica) return;
    const { clubesNuevos, partidosNuevos, titularesNuevos } = prepararSiguienteTemporada({
      clubes,
      resumen: resumenFinTemporada,
      clubUsuarioId,
    });
    const clubUserNuevo = clubesNuevos.find((c) => c.id === clubUsuarioId)!;

    setClubes(clubesNuevos);
    setPartidos(partidosNuevos);
    setTemporadaActual((t) => t + 1);
    setSemanaCalendario(1);
    setEstadoPostTemporada(null);
    setResumenFinTemporada(null);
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

    const { clubActualizado, modificadores } = aplicarEventoAleatorio({
      evento: eventoAleatorioActual,
      opcionId,
      clubUsuario,
    });

    setClubes((prev) => prev.map((c) => (c.id === clubUsuarioId ? clubActualizado : c)));
    setModificadoresEvento(modificadores);
    setEventoAleatorioActual(null);
  };

  const handleNuevaCarreraTrasDespido = () => {
    const esFinDeTemporada = !motivoDespido && fechaTorneo > totalFechasUsuario;
    setClubUsuarioId(null);
    setUltimoResumen(null);
    setMotivoDespido(null);
    setDerrotasConsecutivas(0);
    setPartidosSinGanar(0);
    setMostrarConsejoAyudante(false);
    setEventoAleatorioActual(null);
    setModificadoresEvento(MODIFICADORES_NEUTROS);
    setSemanasSinEvento(0);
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
      // Si te echaron en medio del torneo, mantenemos clubes, posiciones y fecha actual
      setContinuarTemporadaEnCurso(true);
    }

    setPantalla('SELECCION_CLUB');
  };

  if (pantalla === 'BIENVENIDA') {
    return (
      <WelcomeScreen
        dtInicial={{ nombre: nombreDT, fotoUrl: fotoDT }}
        onContinuar={handleConfirmarDT}
      />
    );
  }

  if (pantalla === 'DIFICULTAD') {
    return (
      <DifficultyScreen
        nombreDT={nombreDT}
        fotoDT={fotoDT}
        onElegirModo={handleElegirDificultad}
        onVolverDT={() => setPantalla('BIENVENIDA')}
      />
    );
  }

  if (pantalla === 'SELECCION_CLUB' || !clubUsuarioId || !tactica) {
    return (
      <StartScreen
        nombreDT={nombreDT}
        fotoDT={fotoDT}
        clubes={clubes}
        clubesOfertadosIds={clubesOfertadosIds}
        onSeleccionarClub={handleSeleccionarClub}
        onVolverBienvenida={() => setPantalla('DIFICULTAD')}
      />
    );
  }

  return (
    <Dashboard
      nombreDT={nombreDT}
      fotoDT={fotoDT}
      clubes={clubes}
      clubUsuarioId={clubUsuarioId}
      partidos={partidos}
      temporadaActual={temporadaActual}
      semanaCalendario={semanaCalendario}
      fechaTorneo={fechaTorneo}
      totalFechas={totalFechasUsuario}
      tactica={tactica}
      estadoPostTemporada={estadoPostTemporada}
      resumenFinTemporada={resumenFinTemporada}
      derrotasConsecutivas={derrotasConsecutivas}
      partidosSinGanar={partidosSinGanar}
      mostrarConsejoAyudante={mostrarConsejoAyudante}
      motivoDespido={motivoDespido}
      mostrarIntroClub={mostrarIntroClub}
      eventoAleatorioActual={eventoAleatorioActual}
      modificadoresEvento={modificadoresEvento}
      ultimoResumen={ultimoResumen}
      boletinMercadoActual={boletinMercadoActual}
      reportesScouting={reportesScouting}
      ofertasRecibidas={ofertasRecibidas}
      encargosFiltros={encargosFiltros}
      pedidosIndividuales={pedidosIndividuales}
      onCambiarTactica={setTactica}
      onActualizarEncargoFiltros={handleActualizarEncargoFiltros}
      onTogglePedidoIndividual={handleTogglePedidoIndividual}
      onAvanzarSemanaMercado={handleAvanzarSemanaMercado}
      onSaltearMercado={handleSaltearMercado}
      onSimularFecha={handleSimularFecha}
      onJugarRondaPostTemporada={handleJugarRondaPostTemporada}
      onCerrarTemporada={handleCerrarTemporada}
      onSiguienteTemporada={handleSiguienteTemporada}
      onAceptarOferta={handleAceptarOferta}
      onRechazarOferta={handleRechazarOferta}
      onFicharJugador={handleFicharJugador}
      onCerrarBoletinMercado={() => setBoletinMercadoActual(null)}
      onCerrarIntroClub={() => setMostrarIntroClub(false)}
      onCerrarConsejoAyudante={() => setMostrarConsejoAyudante(false)}
      onResolverEventoAleatorio={handleResolverEventoAleatorio}
      onCerrarResumen={() => setUltimoResumen(null)}
      onNuevaCarreraTrasDespido={handleNuevaCarreraTrasDespido}
    />
  );
}

export default App;
