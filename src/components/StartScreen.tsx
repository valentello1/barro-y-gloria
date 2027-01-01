import React, { useState } from 'react';
import { Banknote, Briefcase, Search, Shield, Sparkles, Trophy, Users, Wallet } from 'lucide-react';
import { Club, type Categoria } from '../models';
import { CATEGORIAS_ORDEN, CONFIG_LIGAS, etiquetaZona, nombreCategoria } from '../engine';
import { ClubCrest } from './ClubCrest';
import { StarRating } from './StarRating';
import { colorAcentoVisible, etiquetaObjetivo, formatearPlata, textoContraste } from './uiHelpers';

interface StartScreenProps {
  nombreDT: string;
  fotoDT?: string;
  clubes: Club[];
  /** Si viene definido, muestra únicamente las 5 ofertas aleatorias de clubes del ascenso */
  clubesOfertadosIds?: string[] | null;
  onSeleccionarClub: (clubId: string) => void;
  onVolverBienvenida: () => void;
}

const BarraStat: React.FC<{ label: string; valor: number; color: string }> = ({
  label,
  valor,
  color,
}) => {
  const pct = Math.min(100, Math.max(10, (valor / 10) * 100));
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-10 font-display font-bold tracking-wider text-zinc-700">{label}</span>
      <div className="h-3.5 flex-1 overflow-hidden border-2 border-[#0b1528] bg-zinc-200">
        <div
          className={`h-full transition-all duration-300 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-8 text-right font-score text-lg leading-none font-bold text-[#0b1528]">
        {valor.toFixed(1)}
      </span>
    </div>
  );
};

export const StartScreen: React.FC<StartScreenProps> = ({
  nombreDT,
  fotoDT,
  clubes,
  clubesOfertadosIds,
  onSeleccionarClub,
  onVolverBienvenida,
}) => {
  const [categoriaTab, setCategoriaTab] = useState<Categoria>('B_NACIONAL');
  const [busqueda, setBusqueda] = useState('');

  const esModoOfertas = Boolean(clubesOfertadosIds && clubesOfertadosIds.length > 0);
  const configLiga = CONFIG_LIGAS[categoriaTab];
  const clubesCategoria = esModoOfertas
    ? clubes.filter((c) => clubesOfertadosIds!.includes(c.id))
    : clubes.filter((c) => c.categoria === categoriaTab);
  const clubesFiltrados = esModoOfertas
    ? clubesCategoria
    : clubesCategoria.filter((c) =>
        c.nombre.toLowerCase().includes(busqueda.trim().toLowerCase())
      );

  return (
    <div className="min-h-screen px-3 py-5 sm:px-4 md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">
        {/* Tira estilo trapo de tribuna del ascenso */}
        <div className="trapo-ascenso h-3.5 w-full border-3 border-b-0 border-[#0b1528]" />

        {/* Hero Banner Retro del Ascenso en azul oscuro */}
        <header className="retro-card bg-navy-retro animate-fade-up relative mb-6 overflow-hidden p-5 text-white md:p-7">
          <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 border-2 border-[#0b1528] bg-amber-400 px-2.5 py-1 font-arcade text-[9px] text-[#0b1528] shadow-[2px_2px_0px_#000]">
                  <Sparkles className="h-3.5 w-3.5" />
                  TEMPORADA 2026 • FÚTBOL ARGENTINO
                </span>
                <span className="inline-flex items-center gap-1.5 border-2 border-sky-400 bg-[#0b1528] px-2.5 py-1 font-display text-xs font-bold uppercase text-sky-300">
                  {fotoDT && (
                    <img
                      src={fotoDT}
                      alt={nombreDT}
                      className="h-5 w-5 border border-amber-300 object-cover"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                  DT: {nombreDT}
                </span>
              </div>

              <h1 className="font-arcade text-2xl leading-tight tracking-tight text-amber-300 drop-shadow-[4px_4px_0px_#dc2626] sm:text-4xl">
                {esModoOfertas ? '6 OFERTAS EN TU ESCRITORIO' : 'BARRO Y GLORIA'}
              </h1>
              <p className="mt-2 max-w-2xl font-display text-sm font-semibold text-sky-100 md:text-base">
                {esModoOfertas
                  ? 'Estos 6 clubes del ascenso te llamaron para dirigir esta temporada. Analizá sus planteles, billeteras y objetivos antes de firmar.'
                  : `4 Categorías Argentinas reales (${clubes.length} clubes cargados): Liga Profesional, Primera Nacional, B Metropolitana y Torneo Federal A.`}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 md:items-end">
              <div className="border-2 border-amber-300 bg-[#0b1528]/90 px-4 py-2.5 text-left shadow-[3px_3px_0px_#facc15] md:text-right">
                <span className="block font-arcade text-[9px] text-amber-300">CARNET ATFA ACTIVO</span>
                <span className="font-display text-sm font-bold text-white">
                  {clubes.length} Clubes • 4 Ligas Oficiales
                </span>
              </div>
              <button
                type="button"
                onClick={onVolverBienvenida}
                className="cursor-pointer font-display text-xs font-bold uppercase text-sky-200 underline decoration-2 underline-offset-4 hover:text-amber-300"
              >
                ← Cambiar dificultad
              </button>
            </div>
          </div>
        </header>

        {/* Selector de Categorías y buscador (solo en Modo Libre) */}
        {esModoOfertas ? (
          <div className="retro-card-sm mb-6 flex items-center gap-3 bg-amber-300 p-4 text-[#0b1528]">
            <Briefcase className="h-6 w-6 shrink-0 text-[#0f2143]" />
            <div>
              <div className="font-display text-sm font-black uppercase">
                Modo Barro y Gloria — Solo ofertas del Ascenso
              </div>
              <p className="text-xs font-bold text-[#0f2143]">
                Elegí una de estas 6 propuestas aleatorias de Primera Nacional, B Metropolitana o
                Federal A para arrancar tu carrera.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-2">
              {CATEGORIAS_ORDEN.map((cat) => {
                const cfg = CONFIG_LIGAS[cat];
                const cantidad = clubes.filter((c) => c.categoria === cat).length;
                const activa = categoriaTab === cat;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoriaTab(cat);
                      setBusqueda('');
                    }}
                    className={`retro-btn flex cursor-pointer items-center gap-2 px-3.5 py-2.5 font-display text-xs font-black uppercase tracking-wide sm:px-4 sm:text-sm ${
                      activa
                        ? 'bg-amber-400 text-[#0b1528]'
                        : 'bg-[#f6eed8] text-[#0b1528] hover:bg-amber-100'
                    }`}
                  >
                    <Trophy className="h-4 w-4" />
                    {cfg.nombreCorto}
                    <span
                      className={`border border-[#0b1528] px-1.5 py-0.5 text-[10px] ${
                        cantidad > 0
                          ? 'bg-[#0f2143] text-amber-300'
                          : 'bg-slate-300 text-slate-700'
                      }`}
                    >
                      {cantidad}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Info del formato real de la liga seleccionada + Buscador */}
            <div className="retro-card-sm mb-6 flex flex-col gap-3 bg-[#efe4c6] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <div>
                <div className="font-display text-sm font-black uppercase text-[#0f2143]">
                  {configLiga.nombre} — {configLiga.formatoResumen}
                </div>
                <p className="mt-0.5 text-xs font-semibold text-slate-700">
                  {configLiga.formatoAscensos}
                </p>
              </div>

              <div className="relative w-full shrink-0 sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar club..."
                  className="w-full border-2 border-[#0b1528] bg-white py-2 pr-3 pl-9 font-display text-sm font-bold text-[#0b1528] focus:bg-amber-50 focus:outline-none"
                />
              </div>
            </div>
          </>
        )}

        {/* Grilla de Clubes */}
        {clubesFiltrados.length === 0 ? (
          <div className="retro-card p-8 text-center">
            <p className="font-display text-lg font-black uppercase text-[#0f2143]">
              {clubesCategoria.length === 0
                ? `Todavía no se sincronizaron clubes de ${configLiga.nombreCorto}`
                : 'No se encontraron clubes con ese nombre'}
            </p>
            {clubesCategoria.length === 0 && (
              <p className="mt-2 text-sm font-semibold text-slate-700">
                Corré <code className="bg-amber-200 px-1.5 py-0.5">npm run sync:api</code> para
                descargar los clubes restantes de esta categoría.
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {clubesFiltrados.map((club, index) => {
              const obj = etiquetaObjetivo(club.objetivo, club.categoria);
              const acento = colorAcentoVisible(club.colorPrimario, club.colorSecundario);
              const textoHeader = textoContraste(club.colorPrimario);

              return (
                <article
                  key={club.id}
                  style={{ animationDelay: `${Math.min(index, 12) * 20}ms` }}
                  className="retro-card animate-fade-up flex flex-col overflow-hidden transition-transform duration-150 hover:-translate-y-1"
                >
                  {/* Cabecera con colores del club (ultra compacta en móvil para ver varias ofertas por pantalla) */}
                  <div
                    className="relative flex items-center gap-2 border-b-2 border-[#0b1528] px-2.5 py-1.5 sm:gap-3 sm:border-b-3 sm:px-4 sm:py-3"
                    style={{
                      backgroundColor: club.colorPrimario,
                      color: textoHeader,
                    }}
                  >
                    <div
                      className="absolute right-0 bottom-0 left-0 h-1 sm:h-1.5"
                      style={{ backgroundColor: club.colorSecundario }}
                    />
                    <div className="shrink-0 scale-75 sm:scale-100">
                      <ClubCrest
                        sigla={club.sigla}
                        colorPrimario={club.colorPrimario}
                        colorSecundario={club.colorSecundario}
                        patron={club.patronEscudo}
                        escudoUrl={club.escudoUrl}
                        size={44}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h2 className="truncate font-display text-sm font-black uppercase leading-tight sm:text-lg">
                          {club.nombre}
                        </h2>
                        <div className="shrink-0 border border-[#0b1528] bg-[#fffdf7] px-1 py-0.5 sm:hidden">
                          <StarRating estrellas={club.estrellas} size={10} />
                        </div>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 sm:mt-1 sm:gap-1.5">
                        <div className="hidden border-2 border-[#0b1528] bg-[#fffdf7] px-2 py-0.5 sm:inline-block">
                          <StarRating estrellas={club.estrellas} size={14} />
                        </div>
                        {esModoOfertas && (
                          <span className="border border-[#0b1528] bg-sky-300 px-1 py-0.2 font-display text-[8px] font-black uppercase text-[#0b1528] sm:border-2 sm:px-1.5 sm:py-0.5 sm:text-[10px]">
                            {nombreCategoria(club.categoria)}
                          </span>
                        )}
                        {club.zona !== 'UNICA' && (
                          <span className="border border-[#0b1528] bg-[#0f2143] px-1 py-0.2 font-display text-[8px] font-black uppercase text-amber-300 sm:border-2 sm:px-1.5 sm:py-0.5 sm:text-[10px]">
                            {etiquetaZona(club.zona)}
                          </span>
                        )}
                        <span
                          className={`border border-[#0b1528] px-1 py-0.2 font-display text-[8px] font-bold uppercase sm:hidden ${obj.color}`}
                        >
                          {obj.texto}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Cuerpo de stats */}
                  <div className="flex flex-1 flex-col gap-1.5 p-2 sm:gap-3 sm:p-4">
                    {/* En celular: 1 fila compacta con ATA/MED/DEF + presupuestos; en PC: barras completas */}
                    <div className="grid grid-cols-3 gap-1 sm:hidden">
                      <div className="flex items-center justify-between border border-[#0b1528] bg-rose-100 px-1.5 py-0.5">
                        <span className="font-display text-[9px] font-black text-rose-900">ATA</span>
                        <span className="font-score text-sm leading-none font-bold text-[#0b1528]">
                          {club.ataque.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border border-[#0b1528] bg-emerald-100 px-1.5 py-0.5">
                        <span className="font-display text-[9px] font-black text-emerald-900">MED</span>
                        <span className="font-score text-sm leading-none font-bold text-[#0b1528]">
                          {club.medio.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border border-[#0b1528] bg-sky-100 px-1.5 py-0.5">
                        <span className="font-display text-[9px] font-black text-sky-900">DEF</span>
                        <span className="font-score text-sm leading-none font-bold text-[#0b1528]">
                          {club.defensa.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="hidden space-y-1.5 sm:block">
                      <BarraStat label="ATA" valor={club.ataque} color="bg-rose-500" />
                      <BarraStat label="MED" valor={club.medio} color="bg-emerald-500" />
                      <BarraStat label="DEF" valor={club.defensa} color="bg-sky-500" />
                    </div>

                    <div className="grid grid-cols-3 gap-1 border-y border-dashed border-slate-400 py-1 text-xs sm:gap-2 sm:border-y-2 sm:py-2.5">
                      <div>
                        <div className="flex items-center gap-0.5 text-[8px] font-bold uppercase text-slate-600 sm:gap-1 sm:text-[10px]">
                          <Wallet className="h-2.5 w-2.5 text-emerald-700 sm:h-3 sm:w-3" />
                          Fichajes
                        </div>
                        <div className="font-score text-sm leading-none font-bold text-[#0b1528] sm:text-lg">
                          {formatearPlata(club.presupuestoFichajes)}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-0.5 text-[8px] font-bold uppercase text-slate-600 sm:gap-1 sm:text-[10px]">
                          <Banknote className="h-2.5 w-2.5 text-sky-700 sm:h-3 sm:w-3" />
                          Salarial
                        </div>
                        <div className="font-score text-sm leading-none font-bold text-[#0b1528] sm:text-lg">
                          {formatearPlata(club.presupuestoSalarial)}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-0.5 text-[8px] font-bold uppercase text-slate-600 sm:gap-1 sm:text-[10px]">
                          <Users className="h-2.5 w-2.5 text-amber-600 sm:h-3 sm:w-3" />
                          Hinchada
                        </div>
                        <div className="font-score text-sm leading-none font-bold text-[#0b1528] sm:text-lg">
                          {club.popularidad}/100
                        </div>
                      </div>
                    </div>

                    <div className="hidden items-center justify-between gap-2 text-xs sm:flex">
                      <span className="flex items-center gap-1 font-display text-xs font-bold uppercase text-slate-700">
                        <Shield className="h-3.5 w-3.5" />
                        Objetivo:
                      </span>
                      <span
                        className={`border-2 border-[#0b1528] px-2 py-0.5 font-display text-[11px] font-bold uppercase ${obj.color}`}
                      >
                        {obj.texto}
                      </span>
                    </div>

                    <div className="mt-auto pt-0.5 sm:pt-2">
                      <button
                        type="button"
                        onClick={() => onSeleccionarClub(club.id)}
                        className="retro-btn flex w-full cursor-pointer items-center justify-center gap-2 px-3 py-1.5 font-display text-xs font-black uppercase tracking-wider sm:px-4 sm:py-2.5 sm:text-sm"
                        style={{
                          backgroundColor: acento,
                          color: textoContraste(acento),
                        }}
                      >
                        {esModoOfertas ? '¡ACEPTAR OFERTA!' : '¡ASUMIR COMO DT!'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
