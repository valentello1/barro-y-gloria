import React, { useEffect, useState } from 'react';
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
} from '../models';
import {
  SEMANAS_MERCADO_INICIAL,
  calcularTabla,
  etiquetaZona,
  formatearSemanaMes,
  nombreCategoria,
  obtenerPosicionClub,
  soundEngine,
} from '../engine';
import { AssistantCoachModal } from './AssistantCoachModal';
import { ClubCrest } from './ClubCrest';
import { ClubIntroModal } from './ClubIntroModal';
import { MarketBulletinModal } from './MarketBulletinModal';
import { MarketTab } from './MarketTab';
import { PostMatchModal } from './PostMatchModal';
import { RandomEventModal } from './RandomEventModal';
import { SackedModal } from './SackedModal';
import { SeasonSummaryModal } from './SeasonSummaryModal';
import { SquadTab } from './SquadTab';
import { StandingsFixtureTab } from './StandingsFixtureTab';
import { TacticsTab } from './TacticsTab';
import { etiquetaObjetivo, formatearPlata, textoContraste } from './uiHelpers';

type TabActiva = 'TACTICA' | 'PLANTEL' | 'TABLA' | 'SCOUTING' | 'OFERTAS';

interface DashboardProps {
  nombreDT: string;
  fotoDT?: string;
  clubes: Club[];
  clubUsuarioId: string;
  partidos: Partido[];
  temporadaActual: number;
  semanaCalendario: number;
  fechaTorneo: number;
  totalFechas: number;
  tactica: ConfigTactica;
  estadoPostTemporada: EstadoPostTemporada | null;
  resumenFinTemporada: ResumenFinTemporada | null;
  derrotasConsecutivas: number;
  partidosSinGanar: number;
  mostrarConsejoAyudante: boolean;
  motivoDespido: MotivoDespido | null;
  mostrarIntroClub: boolean;
  eventoAleatorioActual: EventoAleatorio | null;
  modificadoresEvento: ModificadoresFechaEvento;
  ultimoResumen: ResumenFechaUsuario | null;
  boletinMercadoActual: BoletinMercadoSemanal | null;
  reportesScouting: ReporteScouting[];
  ofertasRecibidas: OfertaJugador[];
  encargosFiltros: EncargoScoutingFiltros[];
  pedidosIndividuales: PedidoScoutingIndividual[];
  onCambiarTactica: (nueva: ConfigTactica) => void;
  onActualizarEncargoFiltros: (indice: number, nuevo: EncargoScoutingFiltros) => void;
  onTogglePedidoIndividual: (pedido: PedidoScoutingIndividual) => void;
  onAvanzarSemanaMercado: () => void;
  onSaltearMercado: () => void;
  onSimularFecha: () => void;
  onJugarRondaPostTemporada: () => void;
  onCerrarTemporada: () => void;
  onSiguienteTemporada: () => void;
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
  onCerrarResumen: () => void;
  onNuevaCarreraTrasDespido: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  nombreDT,
  fotoDT,
  clubes,
  clubUsuarioId,
  partidos,
  temporadaActual,
  semanaCalendario,
  fechaTorneo,
  totalFechas,
  tactica,
  estadoPostTemporada,
  resumenFinTemporada,
  derrotasConsecutivas,
  partidosSinGanar,
  mostrarConsejoAyudante,
  motivoDespido,
  mostrarIntroClub,
  eventoAleatorioActual,
  modificadoresEvento,
  ultimoResumen,
  boletinMercadoActual,
  reportesScouting,
  ofertasRecibidas,
  encargosFiltros,
  pedidosIndividuales,
  onCambiarTactica,
  onActualizarEncargoFiltros,
  onTogglePedidoIndividual,
  onAvanzarSemanaMercado,
  onSaltearMercado,
  onSimularFecha,
  onJugarRondaPostTemporada,
  onCerrarTemporada,
  onSiguienteTemporada,
  onAceptarOferta,
  onRechazarOferta,
  onFicharJugador,
  onCerrarBoletinMercado,
  onCerrarIntroClub,
  onCerrarConsejoAyudante,
  onResolverEventoAleatorio,
  onCerrarResumen,
  onNuevaCarreraTrasDespido,
}) => {
  const [tab, setTab] = useState<TabActiva>('TACTICA');
  const [audioMuted, setAudioMuted] = useState<boolean>(() => soundEngine.isMuted());

  useEffect(() => soundEngine.subscribe(setAudioMuted), []);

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
      soundEngine.playVictoria();
    } else if (gf < gc) {
      soundEngine.playDerrota();
    } else if (p.penalesLocal !== undefined && p.penalesVisitante !== undefined) {
      const pf = esLocal ? p.penalesLocal : p.penalesVisitante;
      const pc = esLocal ? p.penalesVisitante : p.penalesLocal;
      if (pf > pc) soundEngine.playVictoria();
      else soundEngine.playDerrota();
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

  const enVentanaMercado = semanaCalendario <= SEMANAS_MERCADO_INICIAL;
  const temporadaTerminada = !enVentanaMercado && fechaTorneo > totalFechas;
  const etiquetaSemanaMes = formatearSemanaMes(semanaCalendario);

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

  const hayLesionadoTitular = tactica.titularesIds.some(
    (id) => clubUsuario.obtenerJugador(id)?.noDisponible
  );

  const textoHeader = textoContraste(clubUsuario.colorPrimario);
  const objetivo = etiquetaObjetivo(clubUsuario.objetivo);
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
      </header>

      {/* Navegación por pestañas en azul oscuro retro */}
      <nav className="bg-navy-retro border-b-3 border-[#0b1528]">
        <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-2.5 py-1.5 sm:flex-wrap sm:gap-2 sm:px-4 sm:py-2.5 md:px-6">
          <button
            type="button"
            onClick={() => cambiarTab('TACTICA')}
            className={`retro-btn flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
              tab === 'TACTICA'
                ? 'bg-amber-400 text-[#0b1528]'
                : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Táctica y 11
          </button>

          <button
            type="button"
            onClick={() => cambiarTab('PLANTEL')}
            className={`retro-btn flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
              tab === 'PLANTEL'
                ? 'bg-amber-400 text-[#0b1528]'
                : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
            }`}
          >
            <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Plantel
          </button>

          <button
            type="button"
            onClick={() => cambiarTab('TABLA')}
            className={`retro-btn flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
              tab === 'TABLA'
                ? 'bg-amber-400 text-[#0b1528]'
                : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            Tabla y Fixture
          </button>

          <button
            type="button"
            onClick={() => cambiarTab('SCOUTING')}
            className={`retro-btn flex shrink-0 cursor-pointer items-center gap-1 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm ${
              tab === 'SCOUTING'
                ? 'bg-amber-400 text-[#0b1528]'
                : enVentanaMercado
                  ? 'animate-scouting-glow text-[#0b1528]'
                  : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
            }`}
          >
            <Search className="h-4 w-4" />
            Scouting
            {enVentanaMercado && reportesScouting.length > 0 && (
              <span className="border border-[#0b1528] bg-[#0f2143] px-1.5 py-0.2 font-arcade text-[8px] text-amber-300">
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
                ? 'flex shrink-0 cursor-not-allowed items-center gap-1.5 border-2 border-dashed border-sky-300/35 bg-[#0b1528]/60 px-3 py-2 font-display text-xs font-bold uppercase text-sky-200/50'
                : `retro-btn flex shrink-0 cursor-pointer items-center gap-1.5 px-3 py-2 font-display text-xs font-bold uppercase sm:text-sm ${
                    tab === 'OFERTAS'
                      ? 'bg-amber-400 text-[#0b1528]'
                      : ofertasPendientes > 0
                        ? 'bg-emerald-400 text-[#0b1528] hover:bg-emerald-300'
                        : 'bg-[#1c3b73] text-sky-100 hover:bg-[#254d94]'
                  }`
            }
          >
            <Wallet className="h-4 w-4" />
            Ofertas
            {ofertasPendientes > 0 && (
              <span className="animate-badge-pulse border border-[#0b1528] bg-rose-600 px-1.5 py-0.2 font-arcade text-[8px] text-white">
                {ofertasPendientes}
              </span>
            )}
          </button>

          {/* Ofertas de Clubes deshabilitada hasta Fase 2 */}
          <button
            type="button"
            disabled
            className="flex shrink-0 cursor-not-allowed items-center gap-1.5 border-2 border-dashed border-sky-300/35 bg-[#0b1528]/60 px-3 py-2 font-display text-xs font-bold uppercase text-sky-200/50"
          >
            <Briefcase className="h-3.5 w-3.5" />
            Ofertas de Clubes
            <span className="inline-flex items-center gap-0.5 bg-[#163061] px-1.5 py-0.5 text-[9px] text-sky-200">
              <Lock className="h-2.5 w-2.5" /> Fase 2
            </span>
          </button>
        </div>
      </nav>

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
                    MERCADO ABIERTO • SEM {semanaCalendario}/{SEMANAS_MERCADO_INICIAL}
                  </span>
                  <span className="border-2 border-sky-400 bg-[#1c3b73] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-sky-200 sm:px-2.5 sm:text-xs">
                    {etiquetaSemanaMes}
                  </span>
                </div>

                {/* Cuerpo central compacto en móvil */}
                <div className="flex flex-col items-center gap-2.5 px-3 py-3 text-center sm:gap-4 sm:px-6 sm:py-5">
                  <div>
                    <h2 className="font-display text-base font-black uppercase tracking-tight text-[#0b1528] sm:text-2xl">
                      Pretemporada: ¡Aprovechá la ventana de pases!
                    </h2>
                    <p className="mx-auto mt-0.5 max-w-2xl text-[11px] font-bold text-[#0f2143] sm:mt-1 sm:text-sm">
                      Revisá <strong>Scouting</strong> y <strong>Ofertas</strong> antes de avanzar.{' '}
                      <span className="hidden underline decoration-2 sm:inline">
                        ¡Recordá cambiar las indicaciones de tus ojeadores para buscar distintos puestos!
                      </span>
                    </p>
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
                      {semanaCalendario < SEMANAS_MERCADO_INICIAL
                        ? `AVANZAR SEMANA (${semanaCalendario}/${SEMANAS_MERCADO_INICIAL})`
                        : 'CERRAR MERCADO Y ARRANCAR'}
                    </button>
                  </div>

                  {semanaCalendario < SEMANAS_MERCADO_INICIAL && (
                    <button
                      type="button"
                      onClick={onSaltearMercado}
                      className="cursor-pointer border-2 border-[#0b1528] bg-[#f6eed8] px-3 py-1 font-display text-[11px] font-black uppercase text-[#0f2143] hover:bg-white"
                    >
                      Saltear mercado e ir directo a la Fecha 1 →
                    </button>
                  )}
                </div>
              </div>
            </section>
          ) : !temporadaTerminada && !rival ? (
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
                    FECHA {fechaTorneo} DE {totalFechas} • {etiquetaSemanaMes.toUpperCase()}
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
                    className={`retro-btn flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-400 px-4 py-2.5 font-display text-base font-black uppercase tracking-wider text-[#0b1528] sm:w-auto sm:gap-2.5 sm:px-8 sm:py-4 sm:text-xl ${
                      hayLesionadoTitular ? '' : 'animate-sim-pulse'
                    }`}
                  >
                    <Play className="h-5 w-5 fill-[#0b1528] sm:h-6 sm:w-6" />
                    SIMULAR FECHA {fechaTorneo}
                  </button>
                </div>
              </div>
            </section>
          ) : estadoPostTemporada && estadoPostTemporada.cruceUsuario ? (
            /* INSTANCIAS FINALES: FINAL POR EL ASCENSO / REDUCIDO / PLAYOFFS (PARTIDO ÚNICO) */
            (() => {
              const cruce = estadoPostTemporada.cruceUsuario;
              const localPost = clubes.find((c) => c.id === cruce.localId)!;
              const visPost = clubes.find((c) => c.id === cruce.visitanteId)!;
              return (
                <section className="mb-6">
                  <div className="trapo-ascenso h-3 w-full border-3 border-b-0 border-[#0b1528]" />
                  <div className="retro-card bg-navy-retro flex flex-col items-center justify-between gap-4 border-amber-400 px-4 py-4 text-white sm:px-6 lg:flex-row">
                    <div className="text-center lg:text-left">
                      <span className="animate-badge-pulse inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-amber-400 px-2.5 py-0.5 font-arcade text-[9px] text-[#0b1528]">
                        🏆 INSTANCIA DECISIVA • PARTIDO ÚNICO
                      </span>
                      <h2 className="mt-2 font-display text-lg font-black uppercase text-amber-300 sm:text-xl">
                        {estadoPostTemporada.etiquetaFase}
                      </h2>
                      <p className="mt-0.5 text-xs font-semibold text-sky-100">
                        Solo ida: si empatan en los 90 minutos, se define por penales.
                      </p>
                    </div>

                    <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:gap-5">
                      <div className="flex items-center gap-3 border-2 border-amber-300/60 bg-[#0b1528]/90 px-4 py-2">
                        <div className="flex items-center gap-2">
                          <ClubCrest
                            sigla={localPost.sigla}
                            colorPrimario={localPost.colorPrimario}
                            colorSecundario={localPost.colorSecundario}
                            patron={localPost.patronEscudo}
                            escudoUrl={localPost.escudoUrl}
                            size={38}
                            className="animate-crest-float"
                          />
                          <span className="font-display text-xs font-bold uppercase sm:text-sm">
                            {localPost.sigla}
                          </span>
                        </div>
                        <span className="animate-badge-pulse font-arcade text-xs text-amber-300">
                          VS
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xs font-bold uppercase sm:text-sm">
                            {visPost.sigla}
                          </span>
                          <ClubCrest
                            sigla={visPost.sigla}
                            colorPrimario={visPost.colorPrimario}
                            colorSecundario={visPost.colorSecundario}
                            patron={visPost.patronEscudo}
                            escudoUrl={visPost.escudoUrl}
                            size={38}
                            className="animate-crest-float"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={hayLesionadoTitular}
                        onClick={() => {
                          soundEngine.playSilbato();
                          onJugarRondaPostTemporada();
                        }}
                        className={`retro-btn flex w-full cursor-pointer items-center justify-center gap-2.5 bg-amber-400 px-6 py-4 font-display text-lg font-black uppercase tracking-wider text-[#0b1528] sm:w-auto sm:px-8 ${
                          hayLesionadoTitular ? '' : 'animate-sim-pulse'
                        }`}
                      >
                        <Play className="h-6 w-6 fill-[#0b1528]" />
                        JUGAR PARTIDO ÚNICO
                      </button>
                    </div>
                  </div>
                </section>
              );
            })()
          ) : (
            <div className="retro-card mb-6 flex flex-wrap items-center justify-between gap-4 bg-amber-300 p-5 text-[#0b1528]">
              <div>
                <span className="font-arcade text-[10px] text-[#0b1528]">
                  FIN DE TEMPORADA {temporadaActual}
                </span>
                <h2 className="mt-1 font-display text-2xl font-black uppercase">
                  {estadoPostTemporada?.usuarioAscendio
                    ? `¡ASCENDISTE CON ${clubUsuario.nombre.toUpperCase()}!`
                    : estadoPostTemporada?.usuarioSalioCampeon
                      ? `¡CAMPEÓN CON ${clubUsuario.nombre.toUpperCase()}!`
                      : `Terminaste ${posicion}° con ${clubUsuario.nombre}`}
                </h2>
                <p className="text-sm font-semibold text-[#0f2143]">
                  Presupuesto de fichajes: {formatearPlata(clubUsuario.presupuestoFichajes)}. Cerrá
                  la temporada para ver todos los ascensos, descensos y pasar al año{' '}
                  {temporadaActual + 1}.
                </p>
              </div>
              <button
                type="button"
                onClick={onCerrarTemporada}
                className="retro-btn animate-sim-pulse bg-navy-retro flex cursor-pointer items-center gap-2 px-6 py-3.5 font-display text-sm font-black uppercase text-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
                Ver Ascensos y Pasar a {temporadaActual + 1}
              </button>
            </div>
          )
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
            <SquadTab club={clubUsuario} titularesIds={tactica.titularesIds} />
          )}

          {tab === 'TABLA' && (
            <StandingsFixtureTab
              clubes={clubes}
              partidos={partidos}
              clubUsuarioId={clubUsuarioId}
              semanaActual={Math.max(1, fechaTorneo)}
              totalFechas={totalFechas}
            />
          )}

          {(tab === 'SCOUTING' || tab === 'OFERTAS') && (
            <MarketTab
              vista={tab}
              clubes={clubes}
              clubUsuarioId={clubUsuarioId}
              enVentanaMercado={enVentanaMercado}
              semanaMercado={Math.min(semanaCalendario, SEMANAS_MERCADO_INICIAL)}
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

      {/* Modal Boletín Semanal de Mercado de Pases */}
      {boletinMercadoActual && (
        <MarketBulletinModal
          boletin={boletinMercadoActual}
          puedeVender={puedeVender}
          onAceptarOferta={onAceptarOferta}
          onRechazarOferta={onRechazarOferta}
          onCerrar={onCerrarBoletinMercado}
        />
      )}

      {/* Modal Post-Partido estilo portada de diario retro */}
      {ultimoResumen && (
        <PostMatchModal
          resumen={ultimoResumen}
          clubes={clubes}
          clubUsuarioId={clubUsuarioId}
          onCerrar={onCerrarResumen}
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

      {/* Modal de Evento Aleatorio de la Semana */}
      {eventoAleatorioActual &&
        !ultimoResumen &&
        !motivoDespido &&
        !mostrarIntroClub &&
        !mostrarConsejoAyudante && (
          <RandomEventModal
            evento={eventoAleatorioActual}
            onResolver={onResolverEventoAleatorio}
          />
        )}

      {/* Modal de Resumen de Fin de Temporada y Ascensos/Descensos */}
      {resumenFinTemporada && !ultimoResumen && (
        <SeasonSummaryModal
          resumen={resumenFinTemporada}
          onSiguienteTemporada={onSiguienteTemporada}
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
