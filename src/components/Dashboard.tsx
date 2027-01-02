import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Banknote,
  Briefcase,
  Bus,
  Calendar,
  ClipboardList,
  FastForward,
  Lock,
  MapPin,
  Megaphone,
  Play,
  RotateCcw,
  Search,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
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
} from '../models';
import {
  PREMIOS_COPA_ARGENTINA,
  PREMIOS_LIBERTADORES,
  SEMANAS_MERCADO_INICIAL,
  calcularTabla,
  etiquetaZona,
  formatearSemanaMes,
  nombreCategoria,
  obtenerPosicionClub,
  soundEngine,
  type JuvenilSubidoInfo,
} from '../engine';
import { AssistantCoachModal } from './AssistantCoachModal';
import { CareerEndModal } from './CareerEndModal';
import { ClasicoBanderazoModal } from './ClasicoBanderazoModal';
import { ClasicoResultadoModal, type ConsecuenciaClasico } from './ClasicoResultadoModal';
import { ClubCrest } from './ClubCrest';
import { ClubIntroModal } from './ClubIntroModal';
import { ConfettiRain } from './ConfettiRain';
import { ContractRenewalModal } from './ContractRenewalModal';
import { FastForwardSummaryModal, type ResumenBloqueFechas } from './FastForwardSummaryModal';
import { MarketBulletinModal } from './MarketBulletinModal';
import { MarketTab } from './MarketTab';
import { PlayoffsBracketModal } from './PlayoffsBracketModal';
import { PostMatchModal } from './PostMatchModal';
import { RandomEventModal } from './RandomEventModal';
import { SackedModal } from './SackedModal';
import { SeasonSummaryModal } from './SeasonSummaryModal';
import { SquadTab } from './SquadTab';
import { StandingsFixtureTab } from './StandingsFixtureTab';
import { TacticsTab } from './TacticsTab';
import { YouthPromotionModal } from './YouthPromotionModal';
import { etiquetaObjetivo, formatearPlata, textoContraste } from './uiHelpers';

type TabActiva = 'TACTICA' | 'PLANTEL' | 'TABLA' | 'SCOUTING' | 'OFERTAS';

interface DashboardProps {
  nombreDT: string;
  fotoDT?: string;
  clubes: Club[];
  clubUsuarioId: string;
  partidos: Partido[];
  temporadaActual: number;
  semestrePrimera: 'APERTURA' | 'CLAUSURA';
  offsetFechaClausura: number;
  semanaCalendario: number;
  fechaTorneo: number;
  totalFechas: number;
  enVentanaMercado: boolean;
  esMercadoInvierno: boolean;
  semanaMercadoActual: number;
  totalSemanasMercado: number;
  fechaMitadTemporada: number | null;
  tactica: ConfigTactica;
  estadoPostTemporada: EstadoPostTemporada | null;
  copaArgentina: EstadoCopaArgentina | null;
  tocaPartidoCopaArgentina: boolean;
  libertadores: EstadoLibertadores | null;
  tocaPartidoLibertadores: boolean;
  resumenFinTemporada: ResumenFinTemporada | null;
  mostrarRenovaciones: boolean;
  juvenilesSubidosAviso: JuvenilSubidoInfo[];
  mostrarFinCarrera: boolean;
  historialCarrera: RegistroTemporadaDT[];
  statsCarrera: { g: number; e: number; p: number };
  derrotasConsecutivas: number;
  partidosSinGanar: number;
  mostrarConsejoAyudante: boolean;
  motivoDespido: MotivoDespido | null;
  mostrarIntroClub: boolean;
  eventoAleatorioActual: EventoAleatorio | null;
  modificadoresEvento: ModificadoresFechaEvento;
  ultimoResumen: ResumenFechaUsuario | null;
  resumenBloque: ResumenBloqueFechas | null;
  consecuenciaClasico: ConsecuenciaClasico | null;
  boletinMercadoActual: BoletinMercadoSemanal | null;
  reportesScouting: ReporteScouting[];
  ofertasRecibidas: OfertaJugador[];
  encargosFiltros: EncargoScoutingFiltros[];
  pedidosIndividuales: PedidoScoutingIndividual[];
  banderazosAplicados: string[];
  onAplicarBanderazoClasico: (partidoId: string) => void;
  onCambiarTactica: (nueva: ConfigTactica) => void;
  onActualizarEncargoFiltros: (indice: number, nuevo: EncargoScoutingFiltros) => void;
  onTogglePedidoIndividual: (pedido: PedidoScoutingIndividual) => void;
  onAvanzarSemanaMercado: () => void;
  onSaltearMercado: () => void;
  onSimularFecha: () => void;
  onAdelantarFechasBNacional: (cantidad?: number) => void;
  onJugarRondaPostTemporada: () => void;
  onJugarRondaCopaArgentina: () => void;
  onJugarJornadaLibertadores: () => void;
  onCerrarTemporada: () => void;
  onSiguienteTemporada: () => void;
  onConfirmarRenovaciones: (renovados: Record<string, { salarioSemanal: number; aniosContrato: number }>) => void;
  onCerrarJuvenilesSubidos: () => void;
  onAceptarOferta: (ofertaId: string) => void;
  onRechazarOferta: (ofertaId: string) => void;
  onFicharJugador: (params: {
    reporte: ReporteScouting;
    modalidad: 'COMPRA' | 'PRESTAMO';
    montoTransferencia: number;
    salarioSemanal: number;
  }) => void;
  onCerrarBoletinMercado: () => void;
  onCerrarIntroClub: () => void;
  onCerrarConsejoAyudante: () => void;
  onResolverEventoAleatorio: (opcionId?: string) => void;
  onToggleTransferible: (jugadorId: string) => void;
  onCerrarResumen: () => void;
  onCerrarResumenBloque: () => void;
  onCerrarConsecuenciaClasico: () => void;
  onNuevaCarreraTrasDespido: () => void;
  onReiniciarCarreraCompleta: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  nombreDT,
  fotoDT,
  clubes,
  clubUsuarioId,
  partidos,
  temporadaActual,
  semestrePrimera,
  offsetFechaClausura,
  semanaCalendario,
  fechaTorneo,
  totalFechas,
  enVentanaMercado,
  esMercadoInvierno,
  semanaMercadoActual,
  totalSemanasMercado,
  fechaMitadTemporada,
  tactica,
  estadoPostTemporada,
  copaArgentina,
  tocaPartidoCopaArgentina,
  libertadores,
  tocaPartidoLibertadores,
  resumenFinTemporada,
  mostrarRenovaciones,
  juvenilesSubidosAviso,
  mostrarFinCarrera,
  historialCarrera,
  statsCarrera,
  derrotasConsecutivas,
  partidosSinGanar,
  mostrarConsejoAyudante,
  motivoDespido,
  mostrarIntroClub,
  eventoAleatorioActual,
  modificadoresEvento,
  ultimoResumen,
  resumenBloque,
  consecuenciaClasico,
  boletinMercadoActual,
  reportesScouting,
  ofertasRecibidas,
  encargosFiltros,
  pedidosIndividuales,
  banderazosAplicados,
  onAplicarBanderazoClasico,
  onCambiarTactica,
  onActualizarEncargoFiltros,
  onTogglePedidoIndividual,
  onAvanzarSemanaMercado,
  onSaltearMercado,
  onSimularFecha,
  onAdelantarFechasBNacional,
  onJugarRondaPostTemporada,
  onJugarRondaCopaArgentina,
  onJugarJornadaLibertadores,
  onCerrarTemporada,
  onSiguienteTemporada,
  onConfirmarRenovaciones,
  onCerrarJuvenilesSubidos,
  onAceptarOferta,
  onRechazarOferta,
  onFicharJugador,
  onCerrarBoletinMercado,
  onCerrarIntroClub,
  onCerrarConsejoAyudante,
  onResolverEventoAleatorio,
  onToggleTransferible,
  onCerrarResumen,
  onCerrarResumenBloque,
  onCerrarConsecuenciaClasico,
  onNuevaCarreraTrasDespido,
  onReiniciarCarreraCompleta,
}) => {
  const [tab, setTab] = useState<TabActiva>('TACTICA');
  const [audioMuted, setAudioMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [mostrarModalLlave, setMostrarModalLlave] = useState<boolean>(false);
  const [ultimaRondaAnunciada, setUltimaRondaAnunciada] = useState<string | null>(null);
  const [confirmarAdelanto, setConfirmarAdelanto] = useState<boolean>(false);

  useEffect(() => soundEngine.subscribe(setAudioMuted), []);

  // Abrir automáticamente el modal de máxima tensión al entrar a cada ronda eliminatoria (Octavos, Cuartos, Semis, Final)
  useEffect(() => {
    if (
      estadoPostTemporada &&
      estadoPostTemporada.cruceUsuario &&
      !ultimoResumen &&
      !motivoDespido
    ) {
      const claveRonda = `${temporadaActual}_${semestrePrimera}_${estadoPostTemporada.fase}_${estadoPostTemporada.cruceUsuario.localId}_${estadoPostTemporada.cruceUsuario.visitanteId}`;
      if (claveRonda !== ultimaRondaAnunciada) {
        setUltimaRondaAnunciada(claveRonda);
        setMostrarModalLlave(true);
        soundEngine.playEvento();
      }
    }
  }, [estadoPostTemporada, ultimoResumen, motivoDespido, temporadaActual, semestrePrimera, ultimaRondaAnunciada]);

  const cambiarTab = (nueva: TabActiva) => {
    if (nueva !== tab) soundEngine.playTab();
    setTab(nueva);
  };

  // Efecto de sonido al abrir el diario post-partido (victoria / empate / derrota)
  useEffect(() => {
    if (!ultimoResumen?.partido) return;
    const p = ultimoResumen.partido;
    const esLocal = p.localId === clubUsuarioId;
    const gf = (esLocal ? p.golesLocal : p.golesVisitante) ?? 0;
    const gc = (esLocal ? p.golesVisitante : p.golesLocal) ?? 0;
    if (gf > gc) {
      if (esLocal) soundEngine.playVictoriaLocal();
      else soundEngine.playVictoria();
    } else if (gf < gc) {
      if (esLocal) soundEngine.playDerrotaLocal();
      else soundEngine.playDerrota();
    } else if (p.penalesLocal !== undefined && p.penalesVisitante !== undefined) {
      const pf = esLocal ? p.penalesLocal : p.penalesVisitante;
      const pc = esLocal ? p.penalesVisitante : p.penalesLocal;
      if (pf > pc) {
        if (esLocal) soundEngine.playVictoriaLocal();
        else soundEngine.playVictoria();
      } else {
        if (esLocal) soundEngine.playDerrotaLocal();
        else soundEngine.playDerrota();
      }
    } else {
      soundEngine.playEmpate();
    }
  }, [ultimoResumen, clubUsuarioId]);

  // Efecto de sonido al disparar un evento aleatorio
  useEffect(() => {
    if (eventoAleatorioActual) {
      soundEngine.playEvento();
    }
  }, [eventoAleatorioActual]);

  // Efecto de sonido al abrir el resumen de fin de temporada
  useEffect(() => {
    if (!resumenFinTemporada) return;
    if (resumenFinTemporada.usuarioAscendio || resumenFinTemporada.usuarioSalioCampeon) {
      soundEngine.playAscenso();
    } else {
      soundEngine.playEvento();
    }
  }, [resumenFinTemporada]);

  // Efecto de sonido cuando llega el boletín con ofertas
  useEffect(() => {
    if (boletinMercadoActual && boletinMercadoActual.nuevasOfertas.length > 0) {
      soundEngine.playOferta();
    }
  }, [boletinMercadoActual]);

  // Cada vez que pasa una semana, volver automáticamente a Táctica y 11 y scrollear arriba
  useEffect(() => {
    setTab('TACTICA');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [semanaCalendario]);

  // Cada vez que se cambia de pestaña, mostrar la pantalla desde arriba
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [tab]);

  const clubUsuario = clubes.find((c) => c.id === clubUsuarioId)!;
  const tablaCategoria = calcularTabla(
    clubes,
    partidos,
    clubUsuario.categoria,
    clubUsuario.zona
  );
  const posicion = obtenerPosicionClub(tablaCategoria, clubUsuarioId);

  const temporadaTerminada = !enVentanaMercado && fechaTorneo > totalFechas;
  const etiquetaSemanaMes = formatearSemanaMes(semanaCalendario);
  const esClausuraPrimera =
    clubUsuario.categoria === 'PRIMERA' &&
    semestrePrimera === 'CLAUSURA' &&
    offsetFechaClausura > 0;
  const fechaVisible = esClausuraPrimera
    ? Math.max(1, fechaTorneo - offsetFechaClausura)
    : fechaTorneo;
  const totalFechasVisible = esClausuraPrimera
    ? Math.max(1, totalFechas - offsetFechaClausura)
    : totalFechas;

  const proximoPartido =
    !enVentanaMercado && !temporadaTerminada
      ? partidos.find(
          (p) =>
            p.fecha === fechaTorneo &&
            p.categoria === clubUsuario.categoria &&
            (p.localId === clubUsuarioId || p.visitanteId === clubUsuarioId)
        )
      : undefined;

  const rivalId = proximoPartido
    ? proximoPartido.localId === clubUsuarioId
      ? proximoPartido.visitanteId
      : proximoPartido.localId
    : null;
  const rival = rivalId ? clubes.find((c) => c.id === rivalId) : null;
  const esLocalProximo = proximoPartido?.localId === clubUsuarioId;
  const esClasicoActual = Boolean(
    proximoPartido &&
      rival &&
      (proximoPartido.esClasico || rival.id === clubUsuario.rivalClasicoId)
  );

  // Aviso anticipado si la SIGUIENTE fecha (fechaTorneo + 1) es un Clásico
  const partidoSiguiente =
    !enVentanaMercado && fechaTorneo + 1 <= totalFechas
      ? partidos.find(
          (p) =>
            p.fecha === fechaTorneo + 1 &&
            p.categoria === clubUsuario.categoria &&
            (p.localId === clubUsuarioId || p.visitanteId === clubUsuarioId)
        )
      : undefined;
  const rivalSiguienteId = partidoSiguiente
    ? partidoSiguiente.localId === clubUsuarioId
      ? partidoSiguiente.visitanteId
      : partidoSiguiente.localId
    : null;
  const rivalSiguiente = rivalSiguienteId ? clubes.find((c) => c.id === rivalSiguienteId) : null;
  const proximoEsClasicoSiguiente = Boolean(
    partidoSiguiente &&
      rivalSiguiente &&
      (partidoSiguiente.esClasico || rivalSiguiente.id === clubUsuario.rivalClasicoId)
  );

  const mostrarModalBanderazoClasico = Boolean(
    esClasicoActual &&
      proximoPartido &&
      rival &&
      !banderazosAplicados.includes(proximoPartido.id) &&
      !ultimoResumen &&
      !motivoDespido &&
      !mostrarIntroClub &&
      !boletinMercadoActual
  );

  const hayLesionadoTitular = tactica.titularesIds.some(
    (id) => clubUsuario.obtenerJugador(id)?.noDisponible
  );

  const textoHeader = textoContraste(clubUsuario.colorPrimario);
  const objetivo = etiquetaObjetivo(clubUsuario.objetivo, clubUsuario.categoria);
  const hayOfertas = ofertasRecibidas.length > 0;
  const ofertasPendientes = ofertasRecibidas.filter((o) => o.estado === 'PENDIENTE').length;
  const puedeVender = clubUsuario.plantel.length > 12;

  return (
    <div className="min-h-screen pb-14">
      {/* Header Fijo responsive con colores del club, Semana/Mes y 2 presupuestos */}
      <header
        className="sticky top-0 z-40 border-b-4 border-zinc-950 shadow-[0_4px_0px_#18181b]"
        style={{
          backgroundColor: clubUsuario.colorPrimario,
          color: textoHeader,
        }}
      >
        <div
          className="h-1.5 w-full border-b-2 border-zinc-950 sm:h-2"
          style={{ backgroundColor: clubUsuario.colorSecundario }}
        />

        <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-2.5 py-1.5 sm:gap-3 sm:px-4 sm:py-2.5 md:flex-row md:items-center md:justify-between md:px-6 md:py-3">
          {/* Identidad del club y DT (+ botón sonido inline en móvil) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="shrink-0 scale-90 sm:scale-100">
                <ClubCrest
                  sigla={clubUsuario.sigla}
                  colorPrimario={clubUsuario.colorPrimario}
                  colorSecundario={clubUsuario.colorSecundario}
                  patron={clubUsuario.patronEscudo}
                  escudoUrl={clubUsuario.escudoUrl}
                  size={38}
                  className="animate-crest-float"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1 sm:gap-2">
                  <h1 className="truncate font-display text-sm font-black uppercase leading-none tracking-wide sm:text-2xl">
                    {clubUsuario.nombre}
                  </h1>
                  <span
                    className={`border-2 border-zinc-950 px-1 py-0.5 font-display text-[8px] font-bold uppercase sm:px-2 sm:text-[10px] ${objetivo.color}`}
                  >
                    {objetivo.texto}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] font-bold opacity-95 sm:mt-1 sm:gap-2 sm:text-xs">
                  <span className="inline-flex items-center gap-1">
                    {fotoDT ? (
                      <img
                        src={fotoDT}
                        alt={nombreDT}
                        className="h-4 w-4 border border-[#0b1528] object-cover sm:h-5 sm:w-5"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    ) : (
                      <User className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    )}
                    <span className="truncate max-w-[110px] sm:max-w-none">{nombreDT}</span>
                  </span>
                  <span>•</span>
                  <span className="truncate">
                    {nombreCategoria(clubUsuario.categoria).toUpperCase()}
                    {clubUsuario.zona !== 'UNICA'
                      ? ` • ${etiquetaZona(clubUsuario.zona).toUpperCase()}`
                      : ''}
                    {' • '}AÑO {temporadaActual - TEMPORADA_INICIAL + 1}/{MAX_TEMPORADAS_CARRERA}
                  </span>
                </div>
              </div>
            </div>

            {/* Botón de Sonido compacto en la fila superior en móvil */}
            <button
              type="button"
              onClick={() => soundEngine.toggleMute()}
              title={audioMuted ? 'Activar sonidos del juego' : 'Silenciar sonidos del juego'}
              className={`flex shrink-0 cursor-pointer items-center justify-center border-2 border-zinc-950 p-1.5 shadow-[2px_2px_0px_#18181b] transition-colors sm:hidden ${
                audioMuted
                  ? 'bg-zinc-200 text-zinc-700'
                  : 'bg-amber-300 text-zinc-950'
              }`}
            >
              {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Indicadores clave (1 fila ultra compacta de 4 columnas en celular, flex en desktop) */}
          <div className="grid grid-cols-4 gap-1 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
            {/* Semana / Mes actual */}
            <div className="flex items-center gap-1.5 border-2 border-zinc-950 bg-[#fffdf7] px-1.5 py-0.5 text-zinc-950 shadow-[2px_2px_0px_#18181b] sm:px-2.5 sm:py-1.5">
              <Calendar className="hidden h-4 w-4 shrink-0 text-sky-600 sm:block" />
              <div className="min-w-0">
                <div className="font-display text-[8px] font-bold uppercase leading-none text-zinc-500 sm:text-[9px]">
                  Fecha
                </div>
                <div className="truncate font-display text-[10px] leading-tight font-black sm:text-sm">
                  {etiquetaSemanaMes.replace('Semana ', 'S')}
                </div>
              </div>
            </div>

            {/* Posición */}
            <div className="flex items-center gap-1.5 border-2 border-zinc-950 bg-[#fffdf7] px-1.5 py-0.5 text-zinc-950 shadow-[2px_2px_0px_#18181b] sm:px-2.5 sm:py-1.5">
              <Trophy className="hidden h-4 w-4 shrink-0 text-amber-600 sm:block" />
              <div>
                <div className="font-display text-[8px] font-bold uppercase leading-none text-zinc-500 sm:text-[9px]">
                  Pos.
                </div>
                <div className="font-score text-base leading-none font-bold sm:text-xl">
                  {enVentanaMercado ? '—' : `${posicion}°`}
                </div>
              </div>
            </div>

            {/* Presupuesto de Fichajes */}
            <div
              title="Presupuesto de Fichajes: se mueve con compras, ventas y caja semanal"
              className="flex items-center gap-1.5 border-2 border-zinc-950 bg-[#fffdf7] px-1.5 py-0.5 text-zinc-950 shadow-[2px_2px_0px_#18181b] sm:px-2.5 sm:py-1.5"
            >
              <Wallet className="hidden h-4 w-4 shrink-0 text-emerald-700 sm:block" />
              <div className="min-w-0">
                <div className="font-display text-[8px] font-bold uppercase leading-none text-zinc-500 sm:text-[9px]">
                  Fichajes
                </div>
                <div
                  className={`truncate font-score text-sm leading-none font-bold sm:text-xl ${
                    clubUsuario.presupuestoFichajes < 0 ? 'text-rose-600' : 'text-zinc-950'
                  }`}
                >
                  {formatearPlata(clubUsuario.presupuestoFichajes)}
                </div>
              </div>
            </div>

            {/* Presupuesto Salarial */}
            <div
              title={`Tope salarial: ${formatearPlata(
                clubUsuario.presupuestoSalarial
              )}/sem. Sueldos actuales: ${formatearPlata(
                clubUsuario.masaSalarialSemanal
              )}/sem.`}
              className="flex items-center gap-1.5 border-2 border-zinc-950 bg-[#fffdf7] px-1.5 py-0.5 text-zinc-950 shadow-[2px_2px_0px_#18181b] sm:px-2.5 sm:py-1.5"
            >
              <Banknote className="hidden h-4 w-4 shrink-0 text-sky-700 sm:block" />
              <div className="min-w-0">
                <div className="font-display text-[8px] font-bold uppercase leading-none text-zinc-500 sm:text-[9px]">
                  Salarial
                </div>
                <div
                  className={`truncate font-score text-sm leading-none font-bold sm:text-xl ${
                    clubUsuario.presupuestoSalarialDisponible < 0
                      ? 'text-rose-600'
                      : 'text-sky-800'
                  }`}
                >
                  {formatearPlata(clubUsuario.presupuestoSalarialDisponible)}
                  <span className="hidden font-display text-[9px] font-bold text-zinc-500 sm:inline">/s</span>
                </div>
              </div>
            </div>

            {/* Botón de Sonido en desktop */}
            <button
              type="button"
              onClick={() => soundEngine.toggleMute()}
              title={audioMuted ? 'Activar sonidos del juego' : 'Silenciar sonidos del juego'}
              className={`hidden cursor-pointer items-center justify-center gap-1.5 border-2 border-zinc-950 px-2.5 py-2 font-display text-xs font-black uppercase shadow-[2px_2px_0px_#18181b] transition-colors sm:flex ${
                audioMuted
                  ? 'bg-zinc-200 text-zinc-700 hover:bg-zinc-300'
                  : 'bg-amber-300 text-zinc-950 hover:bg-amber-200'
              }`}
            >
              {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Navegación por pestañas integrada al header fijo (5 columnas sin scroll horizontal en móvil) */}
        <nav className="bg-navy-retro border-t-2 border-zinc-950">
          <div className="mx-auto grid max-w-7xl grid-cols-5 gap-1 px-1.5 py-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:px-4 sm:py-2 md:px-6">
            <button
              type="button"
              onClick={() => cambiarTab('TACTICA')}
              className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-[#0b1528] px-1 py-1.5 font-display text-[9px] font-black uppercase leading-none transition-colors sm:retro-btn sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                tab === 'TACTICA'
                  ? 'bg-amber-400 text-[#0b1528]'
                  : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
              }`}
            >
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span className="truncate sm:hidden">Táctica</span>
              <span className="hidden sm:inline">Táctica y 11</span>
            </button>

            <button
              type="button"
              onClick={() => cambiarTab('PLANTEL')}
              className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-[#0b1528] px-1 py-1.5 font-display text-[9px] font-black uppercase leading-none transition-colors sm:retro-btn sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                tab === 'PLANTEL'
                  ? 'bg-amber-400 text-[#0b1528]'
                  : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span className="truncate">Plantel</span>
            </button>

            <button
              type="button"
              onClick={() => cambiarTab('TABLA')}
              className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-[#0b1528] px-1 py-1.5 font-display text-[9px] font-black uppercase leading-none transition-colors sm:retro-btn sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                tab === 'TABLA'
                  ? 'bg-amber-400 text-[#0b1528]'
                  : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
              }`}
            >
              <Trophy className="h-4 w-4 shrink-0" />
              <span className="truncate sm:hidden">Tabla</span>
              <span className="hidden sm:inline">Tabla y Fixture</span>
            </button>

            <button
              type="button"
              onClick={() => cambiarTab('SCOUTING')}
              className={`relative flex cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-[#0b1528] px-1 py-1.5 font-display text-[9px] font-black uppercase leading-none transition-colors sm:retro-btn sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                tab === 'SCOUTING'
                  ? 'bg-amber-400 text-[#0b1528]'
                  : enVentanaMercado
                    ? 'animate-scouting-glow text-[#0b1528]'
                    : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
              }`}
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Scouting</span>
              {enVentanaMercado && reportesScouting.length > 0 && (
                <span className="absolute -top-1.5 -right-1 border border-[#0b1528] bg-[#0f2143] px-1 py-0.2 font-arcade text-[7px] text-amber-300 sm:static sm:px-1.5 sm:text-[8px]">
                  {reportesScouting.length}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={!hayOfertas}
              onClick={() => cambiarTab('OFERTAS')}
              title={
                hayOfertas
                  ? 'Revisar ofertas recibidas por tus jugadores'
                  : 'Se habilita cuando llegan ofertas por tus jugadores'
              }
              className={
                !hayOfertas
                  ? 'flex cursor-not-allowed flex-col items-center justify-center gap-0.5 border-2 border-dashed border-sky-300/35 bg-[#0b1528]/60 px-1 py-1.5 font-display text-[9px] font-bold uppercase leading-none text-sky-200/50 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs'
                  : `relative flex cursor-pointer flex-col items-center justify-center gap-0.5 border-2 border-[#0b1528] px-1 py-1.5 font-display text-[9px] font-black uppercase leading-none transition-colors sm:retro-btn sm:flex-row sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
                      tab === 'OFERTAS'
                        ? 'bg-amber-400 text-[#0b1528]'
                        : ofertasPendientes > 0
                          ? 'bg-emerald-400 text-[#0b1528] hover:bg-emerald-300'
                          : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
                    }`
              }
            >
              <Wallet className="h-4 w-4 shrink-0" />
              <span className="truncate">Ofertas</span>
              {ofertasPendientes > 0 && (
                <span className="animate-badge-pulse absolute -top-1.5 -right-1 border border-[#0b1528] bg-rose-600 px-1 py-0.2 font-arcade text-[7px] text-white sm:static sm:px-1.5 sm:text-[8px]">
                  {ofertasPendientes}
                </span>
              )}
            </button>

            {/* Ofertas de Clubes deshabilitada hasta Fase 2 (solo desktop para no achicar las 5 pestañas en móvil) */}
            <button
              type="button"
              disabled
              className="hidden shrink-0 cursor-not-allowed items-center gap-1.5 border-2 border-dashed border-sky-300/35 bg-[#0b1528]/60 px-3 py-2 font-display text-xs font-bold uppercase text-sky-200/50 sm:flex"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Ofertas de Clubes
              <span className="inline-flex items-center gap-0.5 bg-[#163061] px-1.5 py-0.5 text-[9px] text-sky-200">
                <Lock className="h-2.5 w-2.5" /> Fase 2
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Contenido Principal */}
      <main className="mx-auto max-w-7xl px-2.5 pt-3 sm:px-4 sm:pt-5 md:px-6">
        {/* Alerta Roja llamativa si el DT está en la cuerda floja (3 o más derrotas al hilo) */}
        {!enVentanaMercado && derrotasConsecutivas >= 3 && !motivoDespido && (
          <div className="retro-card-sm animate-alert-breathe mb-5 flex items-center gap-3 bg-rose-600 p-4 text-white">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-zinc-950 bg-amber-300 text-zinc-950">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="font-display text-sm font-black uppercase tracking-wide sm:text-base">
                ¡SILLA CALIENTE! Llevás {derrotasConsecutivas} derrotas consecutivas
              </p>
              <p className="text-xs font-semibold text-rose-50 sm:text-sm">
                La comisión directiva está perdiendo la paciencia. Si seguís cayendo podrían echarte
                del cargo.
              </p>
            </div>
          </div>
        )}

        {/* CENTRO DE ACCIÓN PRINCIPAL: en Táctica y 11 se muestra completo; en otras pestañas compacto para que se note el cambio en celular */}
        {tab === 'TACTICA' ? (
          enVentanaMercado ? (
            <section className="mb-3.5 sm:mb-6">
              <div className="trapo-ascenso h-2 w-full border-3 border-b-0 border-[#0b1528] sm:h-3" />
              <div className="retro-card overflow-hidden bg-amber-300 text-[#0b1528]">
                {/* Franja superior azul oscuro */}
                <div className="bg-navy-retro flex flex-wrap items-center justify-between gap-1.5 border-b-3 border-[#0b1528] px-3 py-1.5 text-white sm:gap-2 sm:px-6 sm:py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-arcade text-[8px] text-amber-300 sm:gap-2 sm:text-xs">
                    <Megaphone className="animate-badge-pulse h-3.5 w-3.5 text-sky-400 sm:h-4 sm:w-4" />
                    {esMercadoInvierno
                      ? `MERCADO DE INVIERNO • SEM ${semanaMercadoActual}/${totalSemanasMercado}`
                      : `MERCADO ABIERTO • SEM ${semanaMercadoActual}/${totalSemanasMercado}`}
                  </span>
                  <span className="border-2 border-sky-400 bg-[#1c3b73] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-sky-200 sm:px-2.5 sm:text-xs">
                    {etiquetaSemanaMes}
                  </span>
                </div>

                {/* Cuerpo central compacto en móvil */}
                <div className="flex flex-col items-center gap-2.5 px-3 py-3 text-center sm:gap-4 sm:px-6 sm:py-5">
                  <div>
                    <h2 className="font-display text-base font-black uppercase tracking-tight text-[#0b1528] sm:text-2xl">
                      {esMercadoInvierno
                        ? 'Receso de mitad de torneo: ¡Mercado de Invierno abierto!'
                        : 'Pretemporada: ¡Aprovechá la ventana de pases!'}
                    </h2>
                    {(() => {
                      const restantes = Math.max(1, totalSemanasMercado - semanaMercadoActual + 1);
                      return (
                        <p className="mx-auto mt-0.5 max-w-2xl text-[11px] font-bold text-[#0f2143] sm:mt-1 sm:text-sm">
                          {restantes === 1 ? (
                            <>
                              <strong>¡Última semana de mercado!</strong> Cerrá refuerzos y revisá{' '}
                              <strong>Ofertas</strong> antes de que cierre la ventana.
                            </>
                          ) : (
                            <>
                              Tenés{' '}
                              <strong className="underline decoration-2">
                                {restantes} semanas
                              </strong>{' '}
                              para aprovechar el mercado de pases: revisá <strong>Scouting</strong>{' '}
                              y <strong>Ofertas</strong> antes de avanzar.
                            </>
                          )}
                        </p>
                      );
                    })()}
                  </div>

                  {/* Botones de Scouting + Ofertas en 2 columnas en móvil */}
                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-center sm:gap-3">
                    <button
                      type="button"
                      onClick={() => cambiarTab('SCOUTING')}
                      className="retro-btn animate-scouting-glow flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 font-display text-xs font-black uppercase tracking-wide text-[#0b1528] sm:px-6 sm:py-3.5 sm:text-base"
                    >
                      <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                      SCOUTING ({reportesScouting.length})
                    </button>

                    <button
                      type="button"
                      disabled={!hayOfertas}
                      onClick={() => cambiarTab('OFERTAS')}
                      className={`retro-btn flex items-center justify-center gap-1.5 px-3 py-2 font-display text-xs font-black uppercase sm:px-5 sm:py-3 sm:text-sm ${
                        hayOfertas
                          ? 'cursor-pointer bg-emerald-400 text-[#0b1528]'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Wallet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      {hayOfertas
                        ? `Ofertas (${ofertasPendientes})`
                        : 'Sin Ofertas'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onAvanzarSemanaMercado();
                      }}
                      className="retro-btn animate-sim-pulse bg-navy-retro col-span-2 flex cursor-pointer items-center justify-center gap-2 px-4 py-2.5 font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:px-7 sm:py-3.5 sm:text-lg"
                    >
                      <FastForward className="h-4 w-4 sm:h-5 sm:w-5" />
                      {semanaMercadoActual < totalSemanasMercado
                        ? `AVANZAR SEMANA (${semanaMercadoActual}/${totalSemanasMercado})`
                        : esMercadoInvierno
                          ? 'CERRAR MERCADO Y SEGUIR TORNEO'
                          : 'CERRAR MERCADO Y ARRANCAR'}
                    </button>
                  </div>

                  {semanaMercadoActual < totalSemanasMercado && (
                    <button
                      type="button"
                      onClick={onSaltearMercado}
                      className="cursor-pointer border-2 border-[#0b1528] bg-[#f6eed8] px-3 py-1 font-display text-[11px] font-black uppercase text-[#0f2143] hover:bg-white"
                    >
                      Saltear mercado e ir directo a la Fecha 1 →
                    </button>
                  )}

                  {/* Advertencia especial si el club juega Copa Libertadores este año */}
                  {libertadores?.usuarioParticipa && (
                    <div className="mt-1 flex w-full max-w-2xl items-center justify-center gap-2 border-2 border-[#0b1528] bg-rose-600 px-3 py-2 text-left text-[11px] font-bold text-white shadow-[3px_3px_0px_#0b1528] sm:text-xs">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                      <span>
                        <strong className="text-amber-200">🏆 JUGÁS COPA LIBERTADORES:</strong> Armá
                        un plantel largo con buena rotación porque vas a disputar doble/triple
                        competencia este año.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : tocaPartidoCopaArgentina && copaArgentina?.cruceUsuario ? (() => {
            const cruceCopa = copaArgentina.cruceUsuario;
            const locCopa = clubes.find((c) => c.id === cruceCopa.localId);
            const visCopa = clubes.find((c) => c.id === cruceCopa.visitanteId);
            const premioCopa =
              copaArgentina.rondaActual !== 'TERMINADA'
                ? PREMIOS_COPA_ARGENTINA[copaArgentina.rondaActual]
                : 0;
            return (
              <section className="mb-3.5 sm:mb-6">
                <div className="trapo-ascenso h-2.5 w-full border-3 border-b-0 border-[#0b1528]" />
                <div className="retro-card flex flex-col items-center justify-between gap-3 bg-gradient-to-r from-[#0f2143] via-[#133267] to-[#0f2143] px-3.5 py-3 text-white sm:gap-4 sm:px-6 sm:py-4 lg:flex-row">
                  <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                    <span className="inline-flex items-center gap-1.5 border-2 border-amber-300 bg-sky-500 px-2.5 py-0.5 font-arcade text-[8px] text-[#0b1528] sm:text-[9px]">
                      🏆 COPA ARGENTINA • {copaArgentina.etiquetaRonda.toUpperCase()}
                    </span>
                    <div className="mt-1.5 font-display text-xs font-black uppercase text-amber-300 sm:text-sm">
                      Partido único en cancha neutral (si empatan hay penales)
                    </div>
                    {premioCopa > 0 && (
                      <div className="mt-1 inline-flex items-center gap-1 border border-emerald-400 bg-[#0b1528] px-2 py-0.5 font-display text-[11px] font-black text-emerald-300">
                        💰 Premio por avanzar: +{formatearPlata(premioCopa)} a Fichajes
                      </div>
                    )}
                  </div>

                  <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-5">
                    {locCopa && visCopa && (
                      <div className="flex items-center gap-3 border-2 border-amber-300/60 bg-[#0b1528]/85 px-4 py-2">
                        <div className="flex items-center gap-2">
                          <ClubCrest
                            sigla={locCopa.sigla}
                            colorPrimario={locCopa.colorPrimario}
                            colorSecundario={locCopa.colorSecundario}
                            patron={locCopa.patronEscudo}
                            escudoUrl={locCopa.escudoUrl}
                            size={36}
                            className="animate-crest-float"
                          />
                          <span className="font-display text-xs font-black uppercase sm:text-sm">
                            {locCopa.sigla}
                          </span>
                        </div>
                        <span className="animate-badge-pulse font-arcade text-xs text-amber-300">
                          VS
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xs font-black uppercase sm:text-sm">
                            {visCopa.sigla}
                          </span>
                          <ClubCrest
                            sigla={visCopa.sigla}
                            colorPrimario={visCopa.colorPrimario}
                            colorSecundario={visCopa.colorSecundario}
                            patron={visCopa.patronEscudo}
                            escudoUrl={visCopa.escudoUrl}
                            size={36}
                            className="animate-crest-float"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={hayLesionadoTitular}
                      onClick={onJugarRondaCopaArgentina}
                      className={`retro-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-sky-400 px-5 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:w-auto sm:px-7 sm:py-3.5 sm:text-base ${
                        hayLesionadoTitular ? '' : 'animate-sim-pulse'
                      }`}
                    >
                      <Trophy className="h-5 w-5" />
                      JUGAR {copaArgentina.etiquetaRonda.toUpperCase()}
                    </button>
                  </div>
                </div>
              </section>
            );
          })() : tocaPartidoLibertadores && libertadores?.cruceUsuario ? (() => {
            const cruceLib = libertadores.cruceUsuario;
            const locLib = libertadores.equipos[cruceLib.localId];
            const visLib = libertadores.equipos[cruceLib.visitanteId];
            const premioLib =
              libertadores.fase === 'GRUPOS'
                ? PREMIOS_LIBERTADORES.VICTORIA_GRUPO
                : libertadores.fase === 'OCTAVOS'
                  ? PREMIOS_LIBERTADORES.OCTAVOS
                  : libertadores.fase === 'CUARTOS'
                    ? PREMIOS_LIBERTADORES.CUARTOS
                    : libertadores.fase === 'SEMIS'
                      ? PREMIOS_LIBERTADORES.SEMIS
                      : PREMIOS_LIBERTADORES.FINAL;
            return (
              <section className="mb-3.5 sm:mb-6">
                <div className="trapo-ascenso h-2.5 w-full border-3 border-b-0 border-[#0b1528]" />
                <div className="retro-card flex flex-col items-center justify-between gap-3 bg-gradient-to-r from-[#1a1204] via-[#2c1f06] to-[#1a1204] px-3.5 py-3 text-white sm:gap-4 sm:px-6 sm:py-4 lg:flex-row">
                  <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                    <span className="inline-flex items-center gap-1.5 border-2 border-amber-300 bg-amber-400 px-2.5 py-0.5 font-arcade text-[8px] text-[#0b1528] sm:text-[9px]">
                      🏆 COPA LIBERTADORES • {libertadores.etiquetaFase.toUpperCase()}
                    </span>
                    <div className="mt-1.5 font-display text-xs font-black uppercase text-amber-200 sm:text-sm">
                      {libertadores.fase === 'GRUPOS'
                        ? cruceLib.etiqueta ?? 'Fase de Grupos'
                        : 'Mata-Mata continental (si empatan hay penales)'}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 border border-emerald-400 bg-[#0b1528] px-2 py-0.5 font-display text-[11px] font-black text-emerald-300">
                      💰 Premio por ganar: +{formatearPlata(premioLib)} a Fichajes
                    </div>
                  </div>

                  <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-5">
                    {locLib && visLib && (
                      <div className="flex items-center gap-3 border-2 border-amber-300/60 bg-[#0b1528]/85 px-4 py-2">
                        <div className="flex items-center gap-2">
                          <ClubCrest
                            sigla={locLib.sigla}
                            colorPrimario={locLib.colorPrimario}
                            colorSecundario={locLib.colorSecundario}
                            patron={locLib.patronEscudo}
                            escudoUrl={locLib.escudoUrl}
                            size={36}
                            className="animate-crest-float"
                          />
                          <div className="text-left">
                            <div className="font-display text-xs font-black uppercase sm:text-sm">
                              {locLib.sigla}
                            </div>
                            <div className="text-[9px] font-bold text-amber-300">{locLib.pais}</div>
                          </div>
                        </div>
                        <span className="animate-badge-pulse font-arcade text-xs text-amber-300">
                          VS
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="text-right">
                            <div className="font-display text-xs font-black uppercase sm:text-sm">
                              {visLib.sigla}
                            </div>
                            <div className="text-[9px] font-bold text-amber-300">{visLib.pais}</div>
                          </div>
                          <ClubCrest
                            sigla={visLib.sigla}
                            colorPrimario={visLib.colorPrimario}
                            colorSecundario={visLib.colorSecundario}
                            patron={visLib.patronEscudo}
                            escudoUrl={visLib.escudoUrl}
                            size={36}
                            className="animate-crest-float"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={hayLesionadoTitular}
                      onClick={onJugarJornadaLibertadores}
                      className={`retro-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 px-5 py-3 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:w-auto sm:px-7 sm:py-3.5 sm:text-base ${
                        hayLesionadoTitular ? '' : 'animate-sim-pulse'
                      }`}
                    >
                      <Trophy className="h-5 w-5" />
                      JUGAR LIBERTADORES
                    </button>
                  </div>
                </div>
              </section>
            );
          })() : !temporadaTerminada && !rival ? (
            /* Fecha Libre en zonas de cantidad impar (ej. 15 en Primera o 17 en B Nacional) */
            <section className="mb-6">
              <div className="trapo-ascenso h-2.5 w-full border-3 border-b-0 border-[#0b1528]" />
              <div className="retro-card bg-navy-retro flex flex-col items-center justify-between gap-4 px-4 py-4 text-white sm:px-6 lg:flex-row">
                <div className="text-center lg:text-left">
                  <span className="inline-flex items-center gap-1.5 border-2 border-sky-400 bg-[#0b1528] px-2.5 py-0.5 font-arcade text-[9px] text-sky-300">
                    FECHA {fechaTorneo} DE {totalFechas} • {etiquetaSemanaMes.toUpperCase()}
                  </span>
                  <h2 className="mt-2 font-display text-lg font-black uppercase text-amber-300 sm:text-xl">
                    ¡Tenés Fecha Libre esta semana!
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-sky-100 sm:text-sm">
                    No jugás partido oficial esta fecha. Tu plantel descansa y recupera energía
                    mientras se disputa el resto de la jornada.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onSimularFecha}
                  className="retro-btn animate-sim-pulse flex w-full cursor-pointer items-center justify-center gap-2.5 bg-sky-400 px-6 py-4 font-display text-lg font-black uppercase tracking-wider text-[#0b1528] sm:w-auto sm:px-8"
                >
                  <FastForward className="h-5 w-5" />
                  AVANZAR FECHA {fechaTorneo} (LIBRE)
                </button>
              </div>
            </section>
          ) : !temporadaTerminada && rival ? (
            <section className="mb-3.5 sm:mb-6">
              <div className="trapo-ascenso h-2 w-full border-3 border-b-0 border-[#0b1528] sm:h-2.5" />
              <div className="retro-card bg-navy-retro flex flex-col items-center justify-between gap-2.5 px-3 py-2.5 text-white sm:gap-4 sm:px-6 sm:py-4 lg:flex-row">
                <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                  <span className="inline-flex items-center gap-1.5 border-2 border-amber-300 bg-[#0b1528] px-2 py-0.5 font-arcade text-[8px] text-amber-300 sm:px-2.5 sm:text-[9px]">
                    {esClausuraPrimera ? 'CLAUSURA • ' : clubUsuario.categoria === 'PRIMERA' ? 'APERTURA • ' : ''}
                    FECHA {fechaVisible} DE {totalFechasVisible} • {etiquetaSemanaMes.toUpperCase()}
                  </span>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 font-display text-xs font-bold uppercase text-sky-100 sm:mt-2 sm:gap-2 sm:text-sm">
                    {esLocalProximo ? (
                      <>
                        <MapPin className="h-4 w-4 text-emerald-400" />
                        Jugás de LOCAL en tu estadio
                      </>
                    ) : (
                      <>
                        <Bus className="h-4 w-4 text-sky-300" />
                        {clubUsuario.categoria === 'PRIMERA'
                          ? 'Jugás de VISITANTE'
                          : 'Viaje en micro: jugás de VISITANTE'}
                      </>
                    )}
                    {modificadoresEvento.etiquetaActiva && (
                      <span className="border border-amber-300 bg-[#1c3b73] px-2 py-0.5 text-[11px] text-amber-300">
                        {modificadoresEvento.etiquetaActiva}
                      </span>
                    )}
                    {esClasicoActual && (
                      <span className="animate-badge-pulse border border-amber-300 bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                        🔥 CLÁSICO
                      </span>
                    )}
                    {!esClasicoActual && proximoEsClasicoSiguiente && rivalSiguiente && (
                      <span className="border border-amber-300 bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-[#0b1528]">
                        🔥 PRÓX. FECHA: CLÁSICO vs {rivalSiguiente.sigla}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-5">
                  <div className="flex items-center gap-3 border-2 border-sky-400/40 bg-[#0b1528]/80 px-4 py-2">
                    <div className="flex items-center gap-2">
                      <ClubCrest
                        sigla={esLocalProximo ? clubUsuario.sigla : rival.sigla}
                        colorPrimario={
                          esLocalProximo ? clubUsuario.colorPrimario : rival.colorPrimario
                        }
                        colorSecundario={
                          esLocalProximo ? clubUsuario.colorSecundario : rival.colorSecundario
                        }
                        patron={esLocalProximo ? clubUsuario.patronEscudo : rival.patronEscudo}
                        escudoUrl={esLocalProximo ? clubUsuario.escudoUrl : rival.escudoUrl}
                        size={36}
                        className="animate-crest-float"
                      />
                      <span className="font-display text-xs font-bold uppercase sm:text-sm">
                        {esLocalProximo ? clubUsuario.sigla : rival.sigla}
                      </span>
                    </div>

                    <span className="animate-badge-pulse font-arcade text-xs text-amber-300">VS</span>

                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold uppercase sm:text-sm">
                        {esLocalProximo ? rival.sigla : clubUsuario.sigla}
                      </span>
                      <ClubCrest
                        sigla={esLocalProximo ? rival.sigla : clubUsuario.sigla}
                        colorPrimario={
                          esLocalProximo ? rival.colorPrimario : clubUsuario.colorPrimario
                        }
                        colorSecundario={
                          esLocalProximo ? rival.colorSecundario : clubUsuario.colorSecundario
                        }
                        patron={esLocalProximo ? rival.patronEscudo : clubUsuario.patronEscudo}
                        escudoUrl={esLocalProximo ? rival.escudoUrl : clubUsuario.escudoUrl}
                        size={36}
                        className="animate-crest-float"
                      />
                    </div>
                  </div>

                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                    <button
                      type="button"
                      disabled={hayLesionadoTitular}
                      onClick={() => {
                        soundEngine.playSilbato();
                        onSimularFecha();
                      }}
                      title={
                        hayLesionadoTitular
                          ? 'Tenés un jugador lesionado en el 11 titular. Reemplazalo desde el banco en Táctica y 11.'
                          : 'Simular toda la fecha de Primera y B Nacional'
                      }
                      className={`retro-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 px-4 py-2.5 font-display text-base font-black uppercase tracking-wider text-[#0b1528] sm:w-auto sm:gap-2.5 sm:px-7 sm:py-4 sm:text-xl ${
                        hayLesionadoTitular ? '' : 'animate-sim-pulse'
                      }`}
                    >
                      <Play className="h-5 w-5 fill-[#0b1528] sm:h-6 sm:w-6" />
                      SIMULAR FECHA {fechaVisible}
                    </button>

                    {(clubUsuario.categoria === 'B_NACIONAL' ||
                      clubUsuario.categoria === 'B_METRO') && (
                      <button
                        type="button"
                        disabled={hayLesionadoTitular}
                        onClick={() => {
                          soundEngine.playClick();
                          setConfirmarAdelanto(true);
                        }}
                        title="Simula hasta 10 fechas con rotación inteligente del plantel (frena en Mercado de Invierno o fin de fase regular)"
                        className="retro-btn flex w-full cursor-pointer items-center justify-center gap-1.5 bg-sky-300 px-3.5 py-2 font-display text-xs font-black uppercase tracking-wider text-[#0b1528] hover:bg-sky-200 sm:w-auto sm:py-4 sm:text-sm"
                      >
                        <FastForward className="h-4 w-4" />
                        Adelantar {Math.min(10, totalFechas - fechaTorneo + 1)} fechas
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          ) : estadoPostTemporada && estadoPostTemporada.cruceUsuario ? (
            /* INSTANCIAS FINALES: FINAL POR EL ASCENSO / REDUCIDO / PLAYOFFS (PARTIDO ÚNICO) */
            (() => {
              const cruce = estadoPostTemporada.cruceUsuario;
              const localPost = clubes.find((c) => c.id === cruce.localId)!;
              const visPost = clubes.find((c) => c.id === cruce.visitanteId)!;
              const todosCrucesPost = [cruce, ...estadoPostTemporada.otrosCruces];
              const mapaPost = new Map(clubes.map((c) => [c.id, c]));
              return (
                <section className="mb-4 space-y-2.5 sm:mb-6">
                  <div>
                    <div className="h-2.5 w-full border-3 border-b-0 border-[#0b1528] bg-rose-600" />
                    <div className="retro-card bg-navy-retro flex flex-col items-center justify-between gap-3 border-rose-500 px-3 py-3 text-white sm:gap-4 sm:px-6 sm:py-4 lg:flex-row">
                      <div className="text-center lg:text-left">
                        <span className="animate-badge-pulse inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-rose-600 px-2.5 py-0.5 font-arcade text-[8px] text-amber-300 sm:text-[9px]">
                          🔥 MATA-MATA • PARTIDO ÚNICO • A TODO O NADA
                        </span>
                        <h2 className="mt-1.5 font-display text-base font-black uppercase text-amber-300 sm:text-xl">
                          {estadoPostTemporada.etiquetaFase}
                        </h2>
                        <p className="mt-0.5 text-[11px] font-semibold text-sky-100 sm:text-xs">
                          Solo ida: el que pierde queda eliminado. Si empatan, hay PENALES.
                        </p>
                      </div>

                      <div className="flex w-full flex-col items-center gap-2.5 sm:w-auto sm:flex-row sm:gap-4">
                        <div className="flex items-center gap-3 border-2 border-amber-300/70 bg-[#0b1528]/90 px-3.5 py-1.5 sm:px-4 sm:py-2">
                          <div className="flex items-center gap-1.5">
                            <ClubCrest
                              sigla={localPost.sigla}
                              colorPrimario={localPost.colorPrimario}
                              colorSecundario={localPost.colorSecundario}
                              patron={localPost.patronEscudo}
                              escudoUrl={localPost.escudoUrl}
                              size={34}
                              className="animate-crest-float"
                            />
                            <span className="font-display text-xs font-bold uppercase sm:text-sm">
                              {localPost.sigla}
                            </span>
                          </div>
                          <span className="animate-badge-pulse font-arcade text-xs text-amber-300">
                            VS
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs font-bold uppercase sm:text-sm">
                              {visPost.sigla}
                            </span>
                            <ClubCrest
                              sigla={visPost.sigla}
                              colorPrimario={visPost.colorPrimario}
                              colorSecundario={visPost.colorSecundario}
                              patron={visPost.patronEscudo}
                              escudoUrl={visPost.escudoUrl}
                              size={34}
                              className="animate-crest-float"
                            />
                          </div>
                        </div>

                        <div className="flex w-full gap-2 sm:w-auto">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setMostrarModalLlave(true);
                            }}
                            className="retro-btn cursor-pointer bg-sky-300 px-3 py-2.5 font-display text-xs font-black uppercase text-[#0b1528] sm:px-4"
                          >
                            Ver Llave
                          </button>

                          <button
                            type="button"
                            disabled={hayLesionadoTitular}
                            onClick={() => {
                              soundEngine.playSilbato();
                              onJugarRondaPostTemporada();
                            }}
                            className={`retro-btn flex flex-1 cursor-pointer items-center justify-center gap-2 bg-amber-400 px-4 py-2.5 font-display text-sm font-black uppercase tracking-wider text-[#0b1528] sm:flex-none sm:px-7 sm:py-3.5 sm:text-lg ${
                              hayLesionadoTitular ? '' : 'animate-sim-pulse'
                            }`}
                          >
                            <Play className="h-5 w-5 fill-[#0b1528]" />
                            JUGAR PARTIDO ÚNICO
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cuadro visible de todos los cruces de la ronda actual (separando Final 1° Ascenso del Reducido) */}
                  {(() => {
                    const finalDirectaPost = todosCrucesPost.find((c) =>
                      c.etiqueta?.toUpperCase().includes('1° ASCENSO')
                    );
                    const crucesReducidoPost = todosCrucesPost.filter(
                      (c) => c !== finalDirectaPost
                    );
                    return (
                      <div className="retro-card-sm space-y-2 bg-[#efe4c6] p-2.5 sm:p-3">
                        {finalDirectaPost && (
                          <div className="border-2 border-[#0b1528] bg-amber-200 px-2.5 py-1.5">
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                              <span className="font-display text-[10px] font-black uppercase text-[#0f2143]">
                                🏆 Final Directa 1° Ascenso (1°A vs 1°B)
                              </span>
                              <span className="font-display text-[9px] font-bold uppercase text-rose-700">
                                Perdedor entra a Cuartos del Reducido
                              </span>
                            </div>
                            <div className="flex items-center justify-center gap-2.5 py-1 text-xs font-black text-[#0b1528] sm:text-sm">
                              <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                                <span className="truncate font-display uppercase">
                                  {mapaPost.get(finalDirectaPost.localId)?.nombre ??
                                    finalDirectaPost.localId}
                                </span>
                                {mapaPost.get(finalDirectaPost.localId) && (
                                  <ClubCrest
                                    sigla={mapaPost.get(finalDirectaPost.localId)!.sigla}
                                    colorPrimario={mapaPost.get(finalDirectaPost.localId)!.colorPrimario}
                                    colorSecundario={mapaPost.get(finalDirectaPost.localId)!.colorSecundario}
                                    patron={mapaPost.get(finalDirectaPost.localId)!.patronEscudo}
                                    escudoUrl={mapaPost.get(finalDirectaPost.localId)!.escudoUrl}
                                    size={24}
                                  />
                                )}
                              </div>
                              <span className="shrink-0 bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
                                VS
                              </span>
                              <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                                {mapaPost.get(finalDirectaPost.visitanteId) && (
                                  <ClubCrest
                                    sigla={mapaPost.get(finalDirectaPost.visitanteId)!.sigla}
                                    colorPrimario={mapaPost.get(finalDirectaPost.visitanteId)!.colorPrimario}
                                    colorSecundario={mapaPost.get(finalDirectaPost.visitanteId)!.colorSecundario}
                                    patron={mapaPost.get(finalDirectaPost.visitanteId)!.patronEscudo}
                                    escudoUrl={mapaPost.get(finalDirectaPost.visitanteId)!.escudoUrl}
                                    size={24}
                                  />
                                )}
                                <span className="truncate font-display uppercase">
                                  {mapaPost.get(finalDirectaPost.visitanteId)?.nombre ??
                                    finalDirectaPost.visitanteId}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}

                        {crucesReducidoPost.length > 0 && (
                          <div>
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className="font-display text-xs font-black uppercase tracking-wider text-[#0f2143]">
                                {finalDirectaPost
                                  ? '⚔️ Reducido — Octavos de Final (2° a 8°)'
                                  : `🏆 Cruces en juego — ${estadoPostTemporada.etiquetaFase}`}
                              </span>
                              <span className="font-display text-[10px] font-bold uppercase text-rose-700">
                                {crucesReducidoPost.length} llave(s)
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                              {crucesReducidoPost.map((c, idx) => {
                                const l = mapaPost.get(c.localId);
                                const v = mapaPost.get(c.visitanteId);
                                const esMio =
                                  c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId;
                                return (
                                  <div
                                    key={`${c.localId}-${c.visitanteId}-${idx}`}
                                    className={`flex items-center justify-center gap-2 border-2 border-[#0b1528] px-2.5 py-1.5 text-xs font-bold sm:text-sm ${
                                      esMio
                                        ? 'bg-amber-300 text-[#0b1528] shadow-[3px_3px_0px_#0b1528]'
                                        : 'bg-[#fffdf7] text-slate-900'
                                    }`}
                                  >
                                    <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                                      <span className="truncate font-display font-black">
                                        {l?.nombre ?? c.localId}
                                      </span>
                                      {l && (
                                        <ClubCrest
                                          sigla={l.sigla}
                                          colorPrimario={l.colorPrimario}
                                          colorSecundario={l.colorSecundario}
                                          patron={l.patronEscudo}
                                          escudoUrl={l.escudoUrl}
                                          size={22}
                                        />
                                      )}
                                    </div>
                                    <span className="shrink-0 bg-[#0f2143] px-1.5 py-0.5 font-arcade text-[8px] text-amber-300">
                                      VS
                                    </span>
                                    <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                                      {v && (
                                        <ClubCrest
                                          sigla={v.sigla}
                                          colorPrimario={v.colorPrimario}
                                          colorSecundario={v.colorSecundario}
                                          patron={v.patronEscudo}
                                          escudoUrl={v.escudoUrl}
                                          size={22}
                                        />
                                      )}
                                      <span className="truncate font-display font-black">
                                        {v?.nombre ?? c.visitanteId}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </section>
              );
            })()
          ) : (() => {
            const esCierreApertura =
              clubUsuario.categoria === 'PRIMERA' && semestrePrimera === 'APERTURA';
            const festejoBanner = Boolean(
              estadoPostTemporada?.usuarioAscendio || estadoPostTemporada?.usuarioSalioCampeon
            );
            return (
              <div
                className={`retro-card relative mb-6 flex flex-wrap items-center justify-between gap-4 p-4 text-[#0b1528] sm:p-5 ${
                  festejoBanner ? 'bg-emerald-300' : 'bg-amber-300'
                }`}
              >
                {festejoBanner && !ultimoResumen && !resumenFinTemporada && !mostrarRenovaciones && (
                  <ConfettiRain
                    colores={[
                      clubUsuario.colorPrimario,
                      clubUsuario.colorSecundario,
                      '#facc15',
                      '#ffffff',
                    ]}
                  />
                )}
                <div className="flex items-center gap-3">
                  {festejoBanner && (
                    <div className="animate-trophy-bounce flex h-12 w-12 shrink-0 items-center justify-center border-3 border-[#0b1528] bg-[#0f2143] text-amber-300 shadow-[3px_3px_0px_#0b1528]">
                      <Trophy className="h-7 w-7" />
                    </div>
                  )}
                  <div>
                    <span className="font-arcade text-[10px] text-[#0b1528]">
                      {esCierreApertura
                        ? `FIN DEL TORNEO APERTURA ${temporadaActual}`
                        : `FIN DE TEMPORADA ${temporadaActual}`}
                    </span>
                    <h2 className="mt-1 font-display text-xl font-black uppercase sm:text-2xl">
                      {esCierreApertura
                        ? estadoPostTemporada?.usuarioSalioCampeon
                          ? `¡CAMPEÓN DEL APERTURA CON ${clubUsuario.nombre.toUpperCase()}!`
                          : `Finalizó el Apertura ${temporadaActual} (${posicion}° en zona)`
                        : estadoPostTemporada?.usuarioAscendio
                          ? `¡ASCENDISTE CON ${clubUsuario.nombre.toUpperCase()}!`
                          : estadoPostTemporada?.usuarioSalioCampeon
                            ? `¡CAMPEÓN CON ${clubUsuario.nombre.toUpperCase()}!`
                            : `Terminaste ${posicion}° con ${clubUsuario.nombre}`}
                    </h2>
                    <p className="text-xs font-semibold text-[#0f2143] sm:text-sm">
                      {esCierreApertura
                        ? `Presupuesto de fichajes: ${formatearPlata(
                            clubUsuario.presupuestoFichajes
                          )}. Cerrá el Apertura para abrir el Mercado de Invierno y arrancar el Torneo Clausura ${temporadaActual}.`
                        : `Presupuesto de fichajes: ${formatearPlata(
                            clubUsuario.presupuestoFichajes
                          )}. Cerrá la temporada para ver todos los campeones, ascensos y pasar al año ${
                            temporadaActual + 1
                          }.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onCerrarTemporada}
                  className="retro-btn animate-sim-pulse bg-navy-retro flex cursor-pointer items-center gap-2 px-5 py-3 font-display text-xs font-black uppercase text-amber-300 sm:px-6 sm:py-3.5 sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  {esCierreApertura
                    ? `Cerrar Apertura y Pasar al Clausura ${temporadaActual}`
                    : `Ver Ascensos y Pasar a ${temporadaActual + 1}`}
                </button>
              </div>
            );
          })()
        ) : (
          /* Cinta compacta de sección activa + acceso rápido a avanzar semana */
          <div className="retro-card-sm bg-navy-retro animate-tab-enter mb-4 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 bg-amber-400" />
              <span className="font-arcade text-[10px] uppercase text-amber-300 sm:text-xs">
                {tab === 'PLANTEL'
                  ? 'PLANTEL PROFESIONAL'
                  : tab === 'TABLA'
                    ? 'TABLA Y FIXTURE'
                    : tab === 'SCOUTING'
                      ? 'RED DE SCOUTING'
                      : 'OFERTAS RECIBIDAS'}
              </span>
            </div>

            {enVentanaMercado ? (
              <button
                type="button"
                onClick={onAvanzarSemanaMercado}
                className="retro-btn flex cursor-pointer items-center gap-1.5 bg-amber-400 px-3 py-1.5 font-display text-xs font-black uppercase text-[#0b1528]"
              >
                <FastForward className="h-3.5 w-3.5" />
                {semanaCalendario < SEMANAS_MERCADO_INICIAL
                  ? `Avanzar Sem. (${semanaCalendario}/${SEMANAS_MERCADO_INICIAL})`
                  : 'Arrancar Torneo'}
              </button>
            ) : (
              !temporadaTerminada && (
                <button
                  type="button"
                  disabled={hayLesionadoTitular}
                  onClick={onSimularFecha}
                  className="retro-btn flex cursor-pointer items-center gap-1.5 bg-amber-400 px-3 py-1.5 font-display text-xs font-black uppercase text-[#0b1528]"
                >
                  <Play className="h-3.5 w-3.5 fill-[#0b1528]" />
                  Simular Fecha {fechaTorneo}
                </button>
              )
            )}
          </div>
        )}

        {/* Contenedor con key={tab} y animación de entrada notoria al cambiar de pestaña */}
        <div key={tab} className="animate-tab-enter">
          {tab === 'TACTICA' && (
            <TacticsTab
              club={clubUsuario}
              tactica={tactica}
              onCambiarTactica={onCambiarTactica}
            />
          )}

          {tab === 'PLANTEL' && (
            <SquadTab
              club={clubUsuario}
              titularesIds={tactica.titularesIds}
              partidos={partidos}
              semanaCalendario={semanaCalendario}
              onToggleTransferible={onToggleTransferible}
            />
          )}

          {tab === 'TABLA' && (
            <StandingsFixtureTab
              clubes={clubes}
              partidos={partidos}
              clubUsuarioId={clubUsuarioId}
              semanaActual={Math.max(1, fechaTorneo)}
              totalFechas={totalFechas}
              estadoPostTemporada={estadoPostTemporada}
              copaArgentina={copaArgentina}
              libertadores={libertadores}
            />
          )}

          {(tab === 'SCOUTING' || tab === 'OFERTAS') && (
            <MarketTab
              vista={tab}
              clubes={clubes}
              clubUsuarioId={clubUsuarioId}
              enVentanaMercado={enVentanaMercado}
              semanaMercado={semanaMercadoActual}
              fechaMitadTemporada={fechaMitadTemporada}
              reportes={reportesScouting}
              ofertas={ofertasRecibidas}
              encargosFiltros={encargosFiltros}
              pedidosIndividuales={pedidosIndividuales}
              puedeVender={puedeVender}
              onActualizarEncargoFiltros={onActualizarEncargoFiltros}
              onTogglePedidoIndividual={onTogglePedidoIndividual}
              onAceptarOferta={onAceptarOferta}
              onRechazarOferta={onRechazarOferta}
              onFicharJugador={onFicharJugador}
            />
          )}
        </div>
      </main>

      {/* Modal de Bienvenida y Arenga al asumir en el club */}
      {mostrarIntroClub && (
        <ClubIntroModal
          nombreDT={nombreDT}
          fotoDT={fotoDT}
          club={clubUsuario}
          onComenzar={onCerrarIntroClub}
        />
      )}

      {/* Modal de Aviso de Juveniles Promovidos por falta de jugadores al iniciar nueva temporada */}
      {juvenilesSubidosAviso.length > 0 && !mostrarIntroClub && !mostrarRenovaciones && (
        <YouthPromotionModal
          clubNombre={clubUsuario.nombre}
          temporada={temporadaActual}
          juveniles={juvenilesSubidosAviso}
          onCerrar={onCerrarJuvenilesSubidos}
        />
      )}

      {/* Modal Boletín Semanal de Mercado de Pases */}
      {boletinMercadoActual && (
        <MarketBulletinModal
          boletin={boletinMercadoActual}
          totalSemanasMercado={totalSemanasMercado}
          totalOfertasDisponibles={ofertasRecibidas.length}
          onIrAScouting={() => {
            onCerrarBoletinMercado();
            cambiarTab('SCOUTING');
          }}
          onIrAOfertas={() => {
            onCerrarBoletinMercado();
            cambiarTab('OFERTAS');
          }}
          onCerrar={onCerrarBoletinMercado}
        />
      )}

      {/* Modal Post-Partido estilo portada de diario retro */}
      {ultimoResumen && (
        <PostMatchModal
          resumen={ultimoResumen}
          clubes={clubes}
          clubUsuarioId={clubUsuarioId}
          equiposExtras={libertadores?.equipos}
          onCerrar={onCerrarResumen}
        />
      )}

      {/* Modal de Advertencia antes de Adelantar 10 fechas */}
      {confirmarAdelanto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
          >
            <div className="newspaper-bg w-full max-w-md border-4 border-[#0b1528] shadow-[8px_8px_0px_#0b1528]">
              <div className="flex items-center gap-2 border-b-3 border-[#0b1528] bg-rose-600 px-4 py-2.5 text-white">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" />
                <span className="font-arcade text-[9px] text-amber-300 sm:text-[10px]">
                  ADVERTENCIA ANTES DE ADELANTAR
                </span>
              </div>

              <div className="space-y-3 p-4 text-[#0b1528]">
                <h3 className="font-display text-lg font-black uppercase leading-tight">
                  ¿Seguro que querés adelantar{' '}
                  {Math.min(10, totalFechas - fechaTorneo + 1)} fechas de corrido?
                </h3>
                <p className="text-xs font-bold leading-relaxed text-slate-800 sm:text-sm">
                  El juego rotará automáticamente jugadores cansados o lesionados, pero{' '}
                  <strong className="text-rose-700">
                    si el equipo encadena malos resultados en ese tramo, la dirigencia puede
                    echarte del cargo
                  </strong>
                  . Asegurate de tener tu 11 titular, el banco y la postura bien armados antes de
                  confirmar.
                </p>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setConfirmarAdelanto(false);
                    }}
                    className="retro-btn flex-1 cursor-pointer bg-slate-200 py-2.5 font-display text-xs font-black uppercase text-[#0b1528]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSilbato();
                      setConfirmarAdelanto(false);
                      onAdelantarFechasBNacional(10);
                    }}
                    className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-amber-400 py-2.5 font-display text-xs font-black uppercase text-[#0b1528]"
                  >
                    <FastForward className="h-4 w-4" />
                    Sí, adelantar
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Resumen de Bloque (Adelantar 10 fechas en B Nacional / B Metro) */}
      {resumenBloque && !ultimoResumen && (
        <FastForwardSummaryModal
          resumen={resumenBloque}
          onCerrar={onCerrarResumenBloque}
        />
      )}

      {/* Modal de Recomendaciones del Segundo Entrenador (tras seguidilla sin ganar) */}
      {mostrarConsejoAyudante && !ultimoResumen && !motivoDespido && !mostrarIntroClub && (
        <AssistantCoachModal
          nombreDT={nombreDT}
          club={clubUsuario}
          tactica={tactica}
          partidosSinGanar={partidosSinGanar}
          onCerrar={onCerrarConsejoAyudante}
        />
      )}

      {/* Modal de Repercusión Post-Clásico (Festejo o Bronca de la hinchada) */}
      {consecuenciaClasico && !ultimoResumen && !motivoDespido && (
        <ClasicoResultadoModal
          clubUsuario={clubUsuario}
          consecuencia={consecuenciaClasico}
          onCerrar={onCerrarConsecuenciaClasico}
        />
      )}

      {/* Modal de Banderazo y Aviso de Clásico (+18% energía al plantel) */}
      {mostrarModalBanderazoClasico && !consecuenciaClasico && proximoPartido && rival && (
        <ClasicoBanderazoModal
          clubUsuario={clubUsuario}
          rivalClasico={rival}
          fechaClasico={fechaTorneo}
          esLocal={Boolean(esLocalProximo)}
          onAceptarBanderazo={() => onAplicarBanderazoClasico(proximoPartido.id)}
        />
      )}

      {/* Modal de Evento Aleatorio de la Semana */}
      {eventoAleatorioActual &&
        !mostrarModalBanderazoClasico &&
        !ultimoResumen &&
        !motivoDespido &&
        !mostrarIntroClub &&
        !mostrarConsejoAyudante && (
          <RandomEventModal
            evento={eventoAleatorioActual}
            onResolver={onResolverEventoAleatorio}
          />
        )}

      {/* Modal de Tensión y Cuadro de Instancias Eliminatorias (Octavos, Cuartos, Semis, Final) */}
      {mostrarModalLlave && estadoPostTemporada && !ultimoResumen && !motivoDespido && (
        <PlayoffsBracketModal
          estadoPost={estadoPostTemporada}
          clubes={clubes}
          clubUsuarioId={clubUsuarioId}
          onCerrar={() => setMostrarModalLlave(false)}
        />
      )}

      {/* Modal de Resumen de Fin de Temporada y Ascensos/Descensos */}
      {resumenFinTemporada && !mostrarRenovaciones && !ultimoResumen && (
        <SeasonSummaryModal
          resumen={resumenFinTemporada}
          onSiguienteTemporada={onSiguienteTemporada}
        />
      )}

      {/* Modal de Renovación de Contratos al final del año */}
      {mostrarRenovaciones && !ultimoResumen && (
        <ContractRenewalModal
          club={clubUsuario}
          temporadaQueTermina={temporadaActual}
          clubAscendio={Boolean(resumenFinTemporada?.usuarioAscendio)}
          onConfirmarRenovaciones={onConfirmarRenovaciones}
        />
      )}

      {/* Modal de Fin de Carrera tras completar las 10 temporadas */}
      {mostrarFinCarrera && (
        <CareerEndModal
          nombreDT={nombreDT}
          fotoDT={fotoDT}
          historial={historialCarrera}
          partidosGanados={statsCarrera.g}
          partidosEmpatados={statsCarrera.e}
          partidosPerdidos={statsCarrera.p}
          onNuevaPartida={onReiniciarCarreraCompleta}
        />
      )}

      {/* Modal de Despido (solo aparece luego de cerrar el diario post-partido) */}
      {motivoDespido && !ultimoResumen && (
        <SackedModal
          nombreDT={nombreDT}
          club={clubUsuario}
          motivo={motivoDespido}
          onNuevaCarrera={onNuevaCarreraTrasDespido}
        />
      )}
    </div>
  );
};
