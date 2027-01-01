import React, { useState } from 'react';
import {
  Banknote,
  Building2,
  Check,
  Clock,
  Eye,
  EyeOff,
  Filter,
  Handshake,
  Lock,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import {
  Club,
  type Categoria,
  type EncargoScoutingFiltros,
  type OfertaJugador,
  type PedidoScoutingIndividual,
  type Posicion,
  type RangoValoracionScouting,
  type ReporteScouting,
} from '../models';
import {
  CATEGORIAS_ORDEN,
  CONFIG_LIGAS,
  MAX_SCOUTING_INDIVIDUAL_SEMANAL,
  nombreCategoria,
  obtenerMaxEncargosScouting,
} from '../engine';
import { ClubCrest } from './ClubCrest';
import { NegotiationModal } from './NegotiationModal';
import { badgePosicion, formatearPlata } from './uiHelpers';

interface MarketTabProps {
  vista: 'SCOUTING' | 'OFERTAS';
  clubes: Club[];
  clubUsuarioId: string;
  enVentanaMercado: boolean;
  semanaMercado: number;
  fechaMitadTemporada: number | null;
  reportes: ReporteScouting[];
  ofertas: OfertaJugador[];
  encargosFiltros: EncargoScoutingFiltros[];
  pedidosIndividuales: PedidoScoutingIndividual[];
  puedeVender: boolean;
  onActualizarEncargoFiltros: (indice: number, nuevo: EncargoScoutingFiltros) => void;
  onTogglePedidoIndividual: (pedido: PedidoScoutingIndividual) => void;
  onAceptarOferta: (ofertaId: string) => void;
  onRechazarOferta: (ofertaId: string) => void;
  onFicharJugador: (params: {
    reporte: ReporteScouting;
    modalidad: 'COMPRA' | 'PRESTAMO';
    montoTransferencia: number;
    salarioSemanal: number;
  }) => void;
}

const POSICIONES_FILTRO: {
  id: 'CUALQUIERA' | Posicion;
  label: string;
  sub: string;
  inactiva: string;
  activa: string;
}[] = [
  {
    id: 'CUALQUIERA',
    label: 'Todas',
    sub: 'Mix',
    inactiva: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
    activa: 'bg-[#0f2143] text-amber-300 shadow-[2px_2px_0px_#0b1528]',
  },
  {
    id: 'ARQ',
    label: 'ARQ',
    sub: 'Arco',
    inactiva: 'bg-amber-100 text-amber-950 hover:bg-amber-200',
    activa: 'bg-amber-400 text-[#0b1528] shadow-[2px_2px_0px_#0b1528]',
  },
  {
    id: 'DEF',
    label: 'DEF',
    sub: 'Defensa',
    inactiva: 'bg-sky-100 text-sky-950 hover:bg-sky-200',
    activa: 'bg-sky-600 text-white shadow-[2px_2px_0px_#0b1528]',
  },
  {
    id: 'MED',
    label: 'MED',
    sub: 'Medio',
    inactiva: 'bg-emerald-100 text-emerald-950 hover:bg-emerald-200',
    activa: 'bg-emerald-600 text-white shadow-[2px_2px_0px_#0b1528]',
  },
  {
    id: 'DEL',
    label: 'DEL',
    sub: 'Ataque',
    inactiva: 'bg-rose-100 text-rose-950 hover:bg-rose-200',
    activa: 'bg-rose-600 text-white shadow-[2px_2px_0px_#0b1528]',
  },
];

const RANGOS_VAL: {
  id: RangoValoracionScouting;
  label: string;
  desc: string;
  acento: string;
}[] = [
  { id: 'CUALQUIERA', label: 'Cualquiera', desc: 'Todo el radar', acento: 'bg-slate-400' },
  { id: '5.0-5.7', label: '5.0 – 5.7', desc: 'Apuestas', acento: 'bg-amber-400' },
  { id: '5.8-6.4', label: '5.8 – 6.4', desc: 'Titular B', acento: 'bg-sky-500' },
  { id: '6.5-7.2', label: '6.5 – 7.2', desc: 'Figura B', acento: 'bg-emerald-500' },
  { id: '7.3+', label: '7.3+', desc: 'Nivel Primera', acento: 'bg-purple-500' },
];

export const MarketTab: React.FC<MarketTabProps> = ({
  vista,
  clubes,
  clubUsuarioId,
  enVentanaMercado,
  semanaMercado,
  fechaMitadTemporada,
  reportes,
  ofertas,
  encargosFiltros,
  pedidosIndividuales,
  puedeVender,
  onActualizarEncargoFiltros,
  onTogglePedidoIndividual,
  onAceptarOferta,
  onRechazarOferta,
  onFicharJugador,
}) => {
  const [modoScouting, setModoScouting] = useState<'FILTROS' | 'EQUIPO'>('FILTROS');
  const [categoriaExplorada, setCategoriaExplorada] = useState<Categoria>('B_NACIONAL');
  const [reporteNegociando, setReporteNegociando] = useState<ReporteScouting | null>(null);

  const clubUsuario = clubes.find((c) => c.id === clubUsuarioId)!;
  const jugadoresPropiosIds = new Set(clubUsuario.plantel.map((j) => j.id));
  const maxEncargos = obtenerMaxEncargosScouting(clubUsuario.categoria);

  const clubesDisponibles = clubes.filter(
    (c) => c.categoria === categoriaExplorada && c.id !== clubUsuarioId
  );
  const [clubExploradoId, setClubExploradoId] = useState<string>(
    () => clubes.find((c) => c.categoria === 'B_NACIONAL' && c.id !== clubUsuarioId)?.id ?? ''
  );

  const clubExplorado =
    clubesDisponibles.find((c) => c.id === clubExploradoId) ?? clubesDisponibles[0];

  const ojeadosPorId = new Map(reportes.map((r) => [r.jugadorId, r]));
  const pedidosIds = new Set(pedidosIndividuales.map((p) => p.jugadorId));

  const handleCambiarCategoriaExplorada = (cat: Categoria) => {
    setCategoriaExplorada(cat);
    const primero = clubes.find((c) => c.categoria === cat && c.id !== clubUsuarioId);
    if (primero) setClubExploradoId(primero.id);
  };

  if (vista === 'OFERTAS') {
    return (
      <div className="animate-fade-up space-y-5">
        <div
          className={`retro-card-sm flex flex-wrap items-center justify-between gap-3 p-4 ${
            enVentanaMercado ? 'bg-navy-retro text-white' : 'bg-[#0b1528] text-white'
          }`}
        >
          <div>
            <span className="font-arcade text-[9px] uppercase text-amber-300">
              {enVentanaMercado
                ? `OFERTAS DE MERCADO • SEMANA ${semanaMercado} DE 5`
                : 'MERCADO DE PASES CERRADO'}
            </span>
            <p className="mt-1 font-display text-sm font-bold text-sky-100">
              {enVentanaMercado
                ? 'Cada semana pueden llegar varias ofertas por tus jugadores. Vender suma a Fichajes y libera sueldo en Salarial.'
                : 'La ventana de pases ya cerró. Las ofertas pendientes expiraron.'}
            </p>
          </div>
        </div>

        <section className="retro-card overflow-hidden">
          <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-3 text-white">
            <h2 className="flex items-center gap-2 font-display text-lg font-black uppercase text-amber-300">
              <Wallet className="h-5 w-5 text-emerald-400" />
              Ofertas Recibidas por tus Jugadores ({ofertas.length})
            </h2>
          </div>

          <div className="p-4 sm:p-5">
            {ofertas.length === 0 ? (
              <p className="border-2 border-dashed border-zinc-400 bg-[#efe4c6] p-4 text-sm font-semibold text-zinc-700">
                Todavía no llegaron ofertas formales por jugadores de tu plantel.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {ofertas.map((of) => (
                  <article
                    key={of.id}
                    className="border-3 border-[#0b1528] bg-[#efe4c6] p-4 text-[#0b1528] shadow-[5px_5px_0px_#0b1528]"
                  >
                    {/* Club oferente CON ESCUDO */}
                    <div className="flex items-center justify-between gap-2 border-b-2 border-[#0b1528] pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <ClubCrest
                          sigla={of.clubOferenteSigla}
                          colorPrimario={of.clubOferenteColorPrimario}
                          colorSecundario={of.clubOferenteColorSecundario}
                          patron={of.clubOferentePatronEscudo}
                          escudoUrl={of.clubOferenteEscudoUrl}
                          size={42}
                          className="animate-crest-float"
                        />
                        <div>
                          <div className="font-display text-[10px] font-bold uppercase text-slate-600">
                            Oferta de
                          </div>
                          <div className="font-display text-base font-black uppercase leading-tight text-[#0b1528]">
                            {of.clubOferenteNombre}
                          </div>
                        </div>
                      </div>
                      <span className="border-2 border-[#0b1528] bg-[#0f2143] px-2 py-0.5 font-display text-[10px] font-bold uppercase text-amber-300">
                        Semana {of.semana}
                      </span>
                    </div>

                    {/* Jugador buscado (con edad visible) */}
                    <div className="mt-3 flex items-center gap-2">
                      <span
                        className={`border-2 px-1.5 py-0.5 font-display text-xs font-bold ${badgePosicion(
                          of.posicion
                        )}`}
                      >
                        {of.posicion}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-base font-black leading-tight sm:text-lg">
                          {of.jugadorNombre}
                        </div>
                        <div className="text-[11px] font-bold text-slate-700">
                          {of.edad} años
                        </div>
                      </div>
                      <span className="ml-auto shrink-0 border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-score text-xl leading-none font-bold">
                        {of.valoracion.toFixed(1)}
                      </span>
                    </div>

                    {/* MONTO DE TRANSFERENCIA GRANDE Y LLAMATIVO */}
                    <div className="bg-navy-retro mt-3 border-3 border-[#0b1528] px-4 py-3 text-center shadow-[3px_3px_0px_#10b981]">
                      <div className="font-display text-[10px] font-bold uppercase tracking-widest text-amber-300">
                        MONTO DE LA TRANSFERENCIA
                      </div>
                      <div className="font-score text-4xl leading-none font-bold tracking-wide text-emerald-400 sm:text-5xl">
                        {formatearPlata(of.montoOfrecido)}{' '}
                        <span className="text-xl text-emerald-200">USD</span>
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-sky-300">
                        <Banknote className="h-3.5 w-3.5" />
                        Además libera {formatearPlata(of.salarioLiberado)}/sem en Salarial
                      </div>
                    </div>

                    {of.estado === 'PENDIENTE' && enVentanaMercado ? (
                      <div className="mt-3.5 flex gap-2.5">
                        <button
                          type="button"
                          disabled={!puedeVender}
                          onClick={() => onAceptarOferta(of.id)}
                          className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-emerald-400 py-2.5 font-display text-xs font-black uppercase text-[#0b1528] sm:text-sm"
                        >
                          <Check className="h-4 w-4" />
                          {puedeVender ? 'Aceptar Venta' : 'Mínimo 12 jug.'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRechazarOferta(of.id)}
                          className="retro-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 bg-rose-600 py-2.5 font-display text-xs font-black uppercase text-white sm:text-sm"
                        >
                          <X className="h-4 w-4" /> Rechazar
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`mt-3 border-2 border-[#0b1528] px-3 py-1.5 text-center font-display text-xs font-black uppercase ${
                          of.estado === 'ACEPTADA'
                            ? 'bg-emerald-300 text-[#0b1528]'
                            : 'bg-slate-300 text-slate-700'
                        }`}
                      >
                        {of.estado === 'ACEPTADA'
                          ? '✓ VENTA CONFIRMADA'
                          : of.estado === 'RECHAZADA'
                            ? '✕ OFERTA RECHAZADA'
                            : 'VENTANA CERRADA'}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  // ==================== VISTA SCOUTING ====================
  if (!enVentanaMercado) {
    return (
      <div className="animate-fade-up space-y-4">
        <section className="retro-card overflow-hidden">
          <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-3 text-white">
            <h2 className="flex items-center gap-2 font-display text-base font-black uppercase text-amber-300 sm:text-lg">
              <Lock className="h-5 w-5 text-rose-400" />
              Scouting y Mercado Cerrados
            </h2>
          </div>
          <div className="bg-[#f6eed8] p-5 text-center sm:p-8">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border-3 border-[#0b1528] bg-rose-600 text-white shadow-[4px_4px_0px_#0b1528]">
              <Lock className="h-7 w-7" />
            </div>
            <h3 className="font-display text-lg font-black uppercase text-[#0b1528] sm:text-xl">
              La ventana de transferencias está cerrada
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-xs font-semibold leading-relaxed text-slate-700 sm:text-sm">
              Fuera del mercado de pases no se pueden ojear ni fichar jugadores, y la carpeta de
              ojeados anteriores se limpia automáticamente al cierre.
            </p>
            <div className="mx-auto mt-4 inline-block border-2 border-[#0b1528] bg-amber-300 px-4 py-2 font-display text-xs font-black uppercase text-[#0b1528] sm:text-sm">
              {fechaMitadTemporada
                ? `Próxima apertura: Mercado de Invierno (tras la Fecha ${fechaMitadTemporada}) o al cierre de temporada`
                : 'Próxima apertura: al finalizar el Torneo Apertura'}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-4 sm:space-y-6">
      {/* Selector de modo de scouting */}
      <section className="retro-card overflow-hidden">
        <div className="bg-navy-retro flex items-center justify-between gap-2 border-b-3 border-[#0b1528] px-3.5 py-2.5 text-white sm:px-4 sm:py-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 shrink-0 text-amber-300 sm:h-5 sm:w-5" />
            <h2 className="font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-lg">
              Red de Ojeadores • {nombreCategoria(clubUsuario.categoria)}
            </h2>
          </div>
          <span className="shrink-0 border border-amber-300 bg-[#0b1528] px-2 py-0.5 font-display text-[10px] font-black uppercase text-amber-300">
            {maxEncargos} {maxEncargos === 1 ? 'Ojeador' : 'Ojeadores'}
          </span>
        </div>

        {/* Botones visuales grandes para elegir el modo de búsqueda */}
        <div className="grid grid-cols-2 gap-2 border-b-3 border-[#0b1528] bg-[#efe4c6] p-2.5 sm:gap-3 sm:p-3.5">
          <button
            type="button"
            onClick={() => setModoScouting('FILTROS')}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 border-3 border-[#0b1528] px-2.5 py-2.5 text-center transition-all sm:flex-row sm:gap-3 sm:px-4 sm:py-3 sm:text-left ${
              modoScouting === 'FILTROS'
                ? 'bg-amber-400 text-[#0b1528] shadow-[4px_4px_0px_#0b1528]'
                : 'bg-[#fffdf7] text-slate-700 hover:bg-amber-100'
            }`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#0b1528] ${
                modoScouting === 'FILTROS'
                  ? 'bg-[#0f2143] text-amber-300'
                  : 'bg-amber-200 text-[#0b1528]'
              }`}
            >
              <Filter className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xs font-black uppercase leading-tight sm:text-sm">
                Por Filtros
              </div>
              <div className="mt-0.5 text-[10px] font-bold opacity-85 sm:text-xs">
                Activos: {encargosFiltros.filter((e) => e.activo).length}/{maxEncargos}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setModoScouting('EQUIPO')}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 border-3 border-[#0b1528] px-2.5 py-2.5 text-center transition-all sm:flex-row sm:gap-3 sm:px-4 sm:py-3 sm:text-left ${
              modoScouting === 'EQUIPO'
                ? 'bg-sky-400 text-[#0b1528] shadow-[4px_4px_0px_#0b1528]'
                : 'bg-[#fffdf7] text-slate-700 hover:bg-sky-100'
            }`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#0b1528] ${
                modoScouting === 'EQUIPO'
                  ? 'bg-[#0f2143] text-sky-300'
                  : 'bg-sky-200 text-[#0b1528]'
              }`}
            >
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xs font-black uppercase leading-tight sm:text-sm">
                Por Equipo
              </div>
              <div className="mt-0.5 text-[10px] font-bold opacity-85 sm:text-xs">
                Pedidos: {pedidosIndividuales.length}/{MAX_SCOUTING_INDIVIDUAL_SEMANAL}
              </div>
            </div>
          </button>
        </div>

        {modoScouting === 'FILTROS' ? (
          <div className="space-y-3 p-3 sm:space-y-4 sm:p-5">
            <p className="text-[11px] font-semibold text-slate-700 sm:text-sm">
              Cada ojeador activo trae <strong>3 a 4 jugadores nuevos</strong> por semana según la
              posición y nivel que elijas.
            </p>

            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
              {encargosFiltros.map((encargo, idx) => (
                <div
                  key={encargo.id}
                  className={`border-3 border-[#0b1528] p-3 shadow-[4px_4px_0px_#0b1528] sm:p-4 ${
                    encargo.activo ? 'bg-[#fffdf7]' : 'bg-[#efe4c6] opacity-90'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[#0b1528] pb-2">
                    <div className="flex items-center gap-2">
                      <span className="bg-navy-retro px-2 py-0.5 font-arcade text-[9px] text-amber-300">
                        OJEADOR #{idx + 1}
                      </span>
                      {encargo.activo ? (
                        <span className="border border-[#0b1528] bg-emerald-400 px-2 py-0.5 font-display text-[10px] font-black uppercase text-[#0b1528]">
                          ● BUSCANDO
                        </span>
                      ) : (
                        <span className="border border-[#0b1528] bg-slate-300 px-2 py-0.5 font-display text-[10px] font-bold uppercase text-slate-700">
                          PAUSADO
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onActualizarEncargoFiltros(idx, {
                          ...encargo,
                          activo: !encargo.activo,
                        })
                      }
                      className={`retro-btn cursor-pointer px-2.5 py-1 font-display text-[10px] font-black uppercase ${
                        encargo.activo
                          ? 'bg-slate-200 text-slate-800'
                          : 'bg-emerald-400 text-[#0b1528]'
                      }`}
                    >
                      {encargo.activo ? 'Pausar' : 'Activar'}
                    </button>
                  </div>

                  {/* Posición con colores diferenciados por línea */}
                  <div className="mb-3.5">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-display text-[11px] font-black uppercase tracking-wide text-[#0f2143]">
                        1. Posición a buscar
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {POSICIONES_FILTRO.map((p) => {
                        const activa = encargo.posicion === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              onActualizarEncargoFiltros(idx, {
                                ...encargo,
                                posicion: p.id,
                                activo: true,
                              })
                            }
                            className={`flex cursor-pointer flex-col items-center justify-center border-2 border-[#0b1528] px-1 py-1.5 transition-all ${
                              activa ? p.activa : p.inactiva
                            }`}
                          >
                            <span className="font-display text-xs font-black uppercase leading-none">
                              {p.label}
                            </span>
                            <span className="mt-0.5 text-[9px] font-bold leading-none opacity-85">
                              {p.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Valoración aproximada con banda de color por nivel */}
                  <div>
                    <div className="mb-1.5 font-display text-[11px] font-black uppercase tracking-wide text-[#0f2143]">
                      2. Nivel / Valoración aproximada
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {RANGOS_VAL.map((r) => {
                        const activo = encargo.rangoValoracion === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() =>
                              onActualizarEncargoFiltros(idx, {
                                ...encargo,
                                rangoValoracion: r.id,
                                activo: true,
                              })
                            }
                            className={`relative flex cursor-pointer items-center justify-between gap-1 overflow-hidden border-2 border-[#0b1528] py-1.5 pr-2 pl-3 text-left transition-all ${
                              activo
                                ? 'bg-[#0f2143] text-white shadow-[2px_2px_0px_#0b1528]'
                                : 'bg-[#f6eed8] text-[#0b1528] hover:bg-amber-100'
                            }`}
                          >
                            <span
                              className={`absolute top-0 bottom-0 left-0 w-1.5 ${r.acento}`}
                            />
                            <div className="min-w-0">
                              <div
                                className={`font-score text-lg leading-none font-bold ${
                                  activo ? 'text-amber-300' : 'text-[#0b1528]'
                                }`}
                              >
                                {r.label}
                              </div>
                              <div
                                className={`mt-0.5 truncate text-[10px] font-bold ${
                                  activo ? 'text-sky-200' : 'text-slate-600'
                                }`}
                              >
                                {r.desc}
                              </div>
                            </div>
                            {activo && (
                              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* MODO B: EXPLORAR POR EQUIPO (MAX 3 POR SEMANA, SIN VALORACIÓN HASTA TERMINAR) */
          <div className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-800 sm:text-sm">
                Elegí cualquier plantel rival y mandá a ojear hasta{' '}
                <strong>{MAX_SCOUTING_INDIVIDUAL_SEMANAL} jugadores por semana</strong>. Su
                valoración permanecerá oculta (<span className="font-mono font-bold">???</span>)
                hasta completar 1 semana de scouting.
              </p>
              <span className="border-2 border-[#0b1528] bg-sky-300 px-3 py-1 font-display text-xs font-black uppercase text-[#0b1528]">
                Cupo semanal: {pedidosIndividuales.length} / {MAX_SCOUTING_INDIVIDUAL_SEMANAL}
              </span>
            </div>

            {pedidosIndividuales.length > 0 && (
              <div className="border-2 border-[#0b1528] bg-amber-200 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-black uppercase text-[#0b1528]">
                  <Clock className="h-3.5 w-3.5" />
                  En seguimiento (se revelan al avanzar la semana):
                </div>
                <div className="flex flex-wrap gap-2">
                  {pedidosIndividuales.map((p) => (
                    <span
                      key={p.jugadorId}
                      className="inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-[#f6eed8] px-2.5 py-1 text-xs font-bold"
                    >
                      [{p.posicion}] {p.jugadorNombre} ({p.clubNombre})
                      <button
                        type="button"
                        onClick={() => onTogglePedidoIndividual(p)}
                        className="ml-1 cursor-pointer text-rose-600 hover:text-rose-800"
                        title="Cancelar seguimiento"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {CATEGORIAS_ORDEN.map((cat) => {
                const tieneClubes = clubes.some(
                  (c) => c.categoria === cat && c.id !== clubUsuarioId
                );
                if (!tieneClubes) return null;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCambiarCategoriaExplorada(cat)}
                    className={`retro-btn cursor-pointer px-3 py-1.5 font-display text-xs font-bold uppercase ${
                      categoriaExplorada === cat
                        ? 'bg-amber-400 text-[#0b1528]'
                        : 'bg-[#efe4c6] text-slate-800'
                    }`}
                  >
                    {CONFIG_LIGAS[cat].nombreCorto}
                  </button>
                );
              })}

              <select
                value={clubExplorado?.id ?? ''}
                onChange={(e) => setClubExploradoId(e.target.value)}
                className="min-w-[210px] flex-1 border-2 border-[#0b1528] bg-white px-3 py-1.5 font-display text-sm font-bold text-[#0b1528] sm:flex-none"
              >
                {clubesDisponibles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>

            {clubExplorado && (
              <div className="border-2 border-[#0b1528] bg-[#efe4c6]">
                <div className="bg-navy-retro flex items-center gap-3 border-b-2 border-[#0b1528] px-3.5 py-2.5 text-white">
                  <ClubCrest
                    sigla={clubExplorado.sigla}
                    colorPrimario={clubExplorado.colorPrimario}
                    colorSecundario={clubExplorado.colorSecundario}
                    patron={clubExplorado.patronEscudo}
                    escudoUrl={clubExplorado.escudoUrl}
                    size={36}
                  />
                  <div>
                    <div className="font-display text-base font-black uppercase text-amber-300">
                      Plantel de {clubExplorado.nombre}
                    </div>
                    <div className="text-xs font-semibold text-sky-100">
                      {clubExplorado.plantel.length} jugadores • Tocá &ldquo;Ojear&rdquo; para
                      revelar su valoración en 1 semana
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-300">
                  {clubExplorado.plantel.map((j) => {
                    const yaOjeado = ojeadosPorId.get(j.id);
                    const enCola = pedidosIds.has(j.id);
                    const cupoLleno =
                      !enCola && pedidosIndividuales.length >= MAX_SCOUTING_INDIVIDUAL_SEMANAL;

                    return (
                      <div
                        key={j.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-[#f6eed8] px-3 py-2 text-sm hover:bg-amber-100/70"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-10 border-2 py-0.5 text-center font-display text-[11px] font-bold ${badgePosicion(
                              j.posicion
                            )}`}
                          >
                            {j.posicion}
                          </span>
                          <div>
                            <div className="font-display font-bold text-[#0b1528]">{j.nombre}</div>
                            <div className="text-xs text-slate-600">{j.edad} años</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          {yaOjeado ? (
                            <span className="inline-flex items-center gap-1 border-2 border-[#0b1528] bg-emerald-300 px-2.5 py-0.5 font-score text-lg leading-none font-bold text-[#0b1528]">
                              <Eye className="h-3.5 w-3.5" />
                              {yaOjeado.valoracion.toFixed(1)}
                            </span>
                          ) : (
                            <span
                              title="Valoración oculta hasta completar 1 semana de scouting"
                              className="inline-flex items-center gap-1 border-2 border-slate-500 bg-slate-200 px-2.5 py-0.5 font-score text-lg leading-none font-bold text-slate-600"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              ???
                            </span>
                          )}

                          {yaOjeado ? (
                            <span className="border border-[#0b1528] bg-[#0f2143] px-2 py-1 font-display text-[10px] font-bold uppercase text-amber-300">
                              OJEADO ✓
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={cupoLleno}
                              onClick={() =>
                                onTogglePedidoIndividual({
                                  jugadorId: j.id,
                                  clubId: clubExplorado.id,
                                  jugadorNombre: j.nombre,
                                  posicion: j.posicion,
                                  edad: j.edad,
                                  clubNombre: clubExplorado.nombre,
                                })
                              }
                              className={`retro-btn cursor-pointer px-3 py-1 font-display text-xs font-black uppercase ${
                                enCola
                                  ? 'bg-amber-300 text-[#0b1528]'
                                  : 'bg-sky-400 text-[#0b1528]'
                              }`}
                            >
                              {enCola ? 'En seguimiento (✕)' : 'Ojear (1 sem)'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Carpeta de Jugadores Ojeados */}
      <section className="retro-card overflow-hidden">
        <div className="bg-navy-retro flex flex-wrap items-center justify-between gap-2 border-b-3 border-[#0b1528] px-4 py-3 text-white">
          <h2 className="flex items-center gap-2 font-display text-lg font-black uppercase text-amber-300">
            <Eye className="h-5 w-5 text-emerald-400" />
            Carpeta de Jugadores Ojeados ({reportes.length})
          </h2>
          {!enVentanaMercado && (
            <span className="inline-flex items-center gap-1 border-2 border-amber-300 bg-[#163061] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase text-amber-200">
              <Lock className="h-3 w-3" /> Mercado Cerrado
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5">
          {reportes.length === 0 ? (
            <div className="border-2 border-dashed border-slate-500 bg-[#efe4c6] p-5 text-center text-sm font-semibold text-slate-700">
              Todavía no tenés jugadores ojeados. Activá arriba tus{' '}
              <strong>{maxEncargos} ojeadores por filtros</strong> o elegí hasta{' '}
              <strong>3 jugadores por equipo</strong> y avanzá la semana para recibir informes.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {reportes.map((rep) => (
                <div
                  key={rep.id}
                  className="border-2 border-[#0b1528] bg-sky-100/90 p-3.5 text-[#0b1528] shadow-[3px_3px_0px_#0b1528]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`border-2 px-1.5 py-0.5 font-display text-[10px] font-bold ${badgePosicion(
                          rep.posicion
                        )}`}
                      >
                        {rep.posicion}
                      </span>
                      <span className="border border-[#0b1528] bg-[#0f2143] px-1.5 py-0.5 font-display text-[9px] font-bold uppercase text-sky-200">
                        {rep.origen === 'EQUIPO' ? 'Ojeo Directo' : 'Por Filtros'}
                      </span>
                    </div>
                    <span className="border-2 border-[#0b1528] bg-amber-300 px-2 py-0.5 font-score text-xl leading-none font-bold">
                      {rep.valoracion.toFixed(1)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <ClubCrest
                      sigla={rep.clubOrigenSigla}
                      colorPrimario={rep.clubOrigenColorPrimario}
                      colorSecundario={rep.clubOrigenColorSecundario}
                      patron={rep.clubOrigenPatronEscudo}
                      escudoUrl={rep.clubOrigenEscudoUrl}
                      size={32}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-display text-base font-black leading-tight">
                        {rep.jugadorNombre}
                      </div>
                      <div className="truncate text-xs font-semibold text-slate-700">
                        {rep.clubOrigenNombre} • {rep.edad} años
                      </div>
                    </div>
                  </div>

                  <p className="mt-2 text-xs italic text-slate-800">&ldquo;{rep.notaOjeador}&rdquo;</p>
                  <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-slate-500 pt-2 text-xs font-bold">
                    <span>Valor: {formatearPlata(rep.valorMercado)}</span>
                    <span>{formatearPlata(rep.salarioSemanal)}/sem</span>
                  </div>

                  {/* Botón NEGOCIAR */}
                  <div className="mt-3">
                    {jugadoresPropiosIds.has(rep.jugadorId) ? (
                      <div className="border-2 border-[#0b1528] bg-emerald-300 py-1.5 text-center font-display text-xs font-black uppercase text-[#0b1528]">
                        ✓ YA FICHADO EN TU PLANTEL
                      </div>
                    ) : !enVentanaMercado ? (
                      <button
                        type="button"
                        disabled
                        className="retro-btn flex w-full items-center justify-center gap-1.5 bg-slate-300 py-1.5 font-display text-xs font-bold uppercase text-slate-700"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Mercado Cerrado
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReporteNegociando(rep)}
                        className="retro-btn flex w-full cursor-pointer items-center justify-center gap-1.5 bg-amber-400 py-2 font-display text-xs font-black uppercase tracking-wider text-[#0b1528]"
                      >
                        <Handshake className="h-4 w-4" />
                        NEGOCIAR PASE
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {reporteNegociando && (
        <NegotiationModal
          reporte={reporteNegociando}
          clubUsuario={clubUsuario}
          clubVendedor={clubes.find((c) => c.id === reporteNegociando.clubOrigenId)}
          onCerrar={() => setReporteNegociando(null)}
          onFicharJugador={onFicharJugador}
        />
      )}
    </div>
  );
};
