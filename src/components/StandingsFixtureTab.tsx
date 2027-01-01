import React, { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Flame, Trophy } from 'lucide-react';
import { Club, type Categoria, type EstadoCopaArgentina, type EstadoPostTemporada, type Partido, type ZonaLiga } from '../models';
import {
  CATEGORIAS_ORDEN,
  CONFIG_LIGAS,
  PREMIOS_COPA_ARGENTINA,
  calcularTabla,
  etiquetaZona,
  obtenerTotalFechasCategoria,
} from '../engine';
import { ClubCrest } from './ClubCrest';
import { formatearPlata } from './uiHelpers';

interface StandingsFixtureTabProps {
  clubes: Club[];
  partidos: Partido[];
  clubUsuarioId: string;
  semanaActual: number;
  totalFechas: number;
  estadoPostTemporada?: EstadoPostTemporada | null;
  copaArgentina?: EstadoCopaArgentina | null;
}

export const StandingsFixtureTab: React.FC<StandingsFixtureTabProps> = ({
  clubes,
  partidos,
  clubUsuarioId,
  semanaActual,
  estadoPostTemporada,
  copaArgentina,
}) => {
  const clubUsuario = clubes.find((c) => c.id === clubUsuarioId);
  const [vistaCopa, setVistaCopa] = useState<boolean>(false);
  const [categoria, setCategoria] = useState<Categoria>(
    clubUsuario?.categoria ?? 'B_NACIONAL'
  );
  const [zonaVista, setZonaVista] = useState<ZonaLiga>(
    clubUsuario?.zona ?? CONFIG_LIGAS[clubUsuario?.categoria ?? 'B_NACIONAL'].zonas[0]
  );

  const configLiga = CONFIG_LIGAS[categoria];
  const totalFechasCat = obtenerTotalFechasCategoria(partidos, categoria);
  const [fechaVista, setFechaVista] = useState<number>(
    Math.min(semanaActual, totalFechasCat)
  );

  const handleCambiarCategoria = (nuevaCat: Categoria) => {
    setVistaCopa(false);
    setCategoria(nuevaCat);
    const zonasCat = CONFIG_LIGAS[nuevaCat].zonas;
    const zonaDefault =
      clubUsuario && clubUsuario.categoria === nuevaCat
        ? clubUsuario.zona
        : zonasCat[0];
    setZonaVista(zonaDefault);
    const maxF = obtenerTotalFechasCategoria(partidos, nuevaCat);
    setFechaVista(Math.min(semanaActual, maxF));
  };

  const tabla = calcularTabla(clubes, partidos, categoria, zonaVista);
  const mapaClubes = new Map(clubes.map((c) => [c.id, c]));

  const partidosFecha = partidos.filter(
    (p) =>
      p.categoria === categoria &&
      p.fecha === fechaVista &&
      (zonaVista === 'UNICA' || !p.zona || p.zona === zonaVista || p.esClasico)
  );

  const esFechaClasicos = partidosFecha.some((p) => p.esClasico);

  return (
    <div className="animate-fade-up space-y-4 sm:space-y-5">
      {/* Selector de las 4 Categorías + Copa Argentina */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIAS_ORDEN.map((cat) => {
          const cfg = CONFIG_LIGAS[cat];
          const cantidad = clubes.filter((c) => c.categoria === cat).length;
          if (cantidad < 2) return null;
          const activa = !vistaCopa && categoria === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCambiarCategoria(cat)}
              className={`retro-btn cursor-pointer px-3 py-2 font-display text-xs font-black uppercase sm:px-4 sm:text-sm ${
                activa
                  ? 'bg-amber-400 text-[#0b1528]'
                  : 'bg-[#f6eed8] text-[#0b1528] hover:bg-amber-100'
              }`}
            >
              {cfg.nombreCorto}
              {clubUsuario?.categoria === cat ? ' ★' : ''}
            </button>
          );
        })}

        {copaArgentina && (
          <button
            type="button"
            onClick={() => setVistaCopa(true)}
            className={`retro-btn flex cursor-pointer items-center gap-1.5 px-3 py-2 font-display text-xs font-black uppercase sm:px-4 sm:text-sm ${
              vistaCopa
                ? 'bg-sky-400 text-[#0b1528]'
                : 'bg-[#0f2143] text-amber-300 hover:bg-[#1c3b73]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Copa Argentina
          </button>
        )}
      </div>

      {vistaCopa && copaArgentina ? (
        <section className="retro-card overflow-hidden">
          <div className="bg-navy-retro flex flex-wrap items-center justify-between gap-2 border-b-3 border-[#0b1528] px-4 py-3 text-white">
            <h2 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
              <Trophy className="h-4 w-4 text-sky-400" />
              Copa Argentina {copaArgentina.temporada} — {copaArgentina.etiquetaRonda}
            </h2>
            <span className="border border-sky-400 bg-[#0b1528] px-2.5 py-0.5 font-display text-[10px] font-black uppercase text-sky-300">
              {copaArgentina.rondaActual === 'TERMINADA'
                ? `Campeón: ${copaArgentina.campeonNombre ?? '—'}`
                : copaArgentina.usuarioEliminado
                  ? 'Eliminado'
                  : 'En carrera ★'}
            </span>
          </div>

          <div className="space-y-4 bg-[#f6eed8] p-3.5 sm:p-5">
            {copaArgentina.rondaActual === 'TERMINADA' && copaArgentina.campeonNombre && (
              <div className="border-3 border-[#0b1528] bg-amber-300 p-4 text-center shadow-[4px_4px_0px_#0b1528]">
                <div className="font-arcade text-[9px] uppercase text-[#0f2143]">
                  🏆 CAMPEÓN COPA ARGENTINA {copaArgentina.temporada}
                </div>
                <div className="mt-1 font-display text-2xl font-black uppercase text-[#0b1528] sm:text-3xl">
                  {copaArgentina.campeonNombre}
                </div>
              </div>
            )}

            {/* Cruce destacado del usuario si sigue vivo */}
            {copaArgentina.cruceUsuario && (() => {
              const loc = mapaClubes.get(copaArgentina.cruceUsuario.localId);
              const vis = mapaClubes.get(copaArgentina.cruceUsuario.visitanteId);
              const premio =
                copaArgentina.rondaActual !== 'TERMINADA'
                  ? PREMIOS_COPA_ARGENTINA[copaArgentina.rondaActual]
                  : 0;
              return (
                <div className="border-3 border-[#0b1528] bg-amber-200 p-3 shadow-[4px_4px_0px_#0b1528]">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-xs font-black uppercase text-[#0f2143]">
                      ⚔️ Tu próximo partido ({copaArgentina.etiquetaRonda})
                    </span>
                    {premio > 0 && (
                      <span className="border border-[#0b1528] bg-emerald-400 px-2 py-0.5 font-display text-[10px] font-black uppercase text-[#0b1528]">
                        Premio: +{formatearPlata(premio)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2.5 text-sm font-black text-[#0b1528] sm:text-base">
                    <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                      <span className="truncate font-display uppercase">{loc?.nombre ?? '—'}</span>
                      {loc && (
                        <ClubCrest
                          sigla={loc.sigla}
                          colorPrimario={loc.colorPrimario}
                          colorSecundario={loc.colorSecundario}
                          patron={loc.patronEscudo}
                          escudoUrl={loc.escudoUrl}
                          size={28}
                        />
                      )}
                    </div>
                    <span className="shrink-0 bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
                      VS
                    </span>
                    <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                      {vis && (
                        <ClubCrest
                          sigla={vis.sigla}
                          colorPrimario={vis.colorPrimario}
                          colorSecundario={vis.colorSecundario}
                          patron={vis.patronEscudo}
                          escudoUrl={vis.escudoUrl}
                          size={28}
                        />
                      )}
                      <span className="truncate font-display uppercase">{vis?.nombre ?? '—'}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Todos los cruces de la ronda actual */}
            {copaArgentina.crucesActuales.length > 0 && (
              <div>
                <h3 className="mb-2 font-display text-xs font-black uppercase text-[#0f2143] sm:text-sm">
                  Cruces de {copaArgentina.etiquetaRonda} ({copaArgentina.crucesActuales.length})
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {copaArgentina.crucesActuales.map((c, idx) => {
                    const loc = mapaClubes.get(c.localId);
                    const vis = mapaClubes.get(c.visitanteId);
                    const esNuestro = c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId;
                    return (
                      <div
                        key={`${c.localId}-${c.visitanteId}-${idx}`}
                        className={`flex items-center justify-center gap-2 border-2 border-[#0b1528] p-2 text-xs font-bold ${
                          esNuestro ? 'bg-amber-200' : 'bg-[#efe4c6]'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                          <span className="truncate font-display font-black">
                            {loc?.nombre ?? c.localId}
                          </span>
                          {loc && (
                            <ClubCrest
                              sigla={loc.sigla}
                              colorPrimario={loc.colorPrimario}
                              colorSecundario={loc.colorSecundario}
                              patron={loc.patronEscudo}
                              escudoUrl={loc.escudoUrl}
                              size={20}
                            />
                          )}
                        </div>
                        <span className="shrink-0 bg-[#0f2143] px-1.5 py-0.5 font-arcade text-[7px] text-amber-300">
                          VS
                        </span>
                        <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                          {vis && (
                            <ClubCrest
                              sigla={vis.sigla}
                              colorPrimario={vis.colorPrimario}
                              colorSecundario={vis.colorSecundario}
                              patron={vis.patronEscudo}
                              escudoUrl={vis.escudoUrl}
                              size={20}
                            />
                          )}
                          <span className="truncate font-display font-black">
                            {vis?.nombre ?? c.visitanteId}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Resultados ya jugados (últimos primero) */}
            {copaArgentina.historial.length > 0 && (
              <div className="border-t-2 border-dashed border-[#0b1528]/30 pt-3">
                <h3 className="mb-2 font-display text-xs font-black uppercase text-[#0f2143]">
                  Resultados disputados ({copaArgentina.historial.length})
                </h3>
                <div className="grid max-h-[340px] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {[...copaArgentina.historial].reverse().map((h, i) => {
                    const esNuestro = h.localId === clubUsuarioId || h.visitanteId === clubUsuarioId;
                    return (
                      <div
                        key={`${h.ronda}-${h.localId}-${h.visitanteId}-${i}`}
                        className={`flex items-center justify-between gap-2 border border-[#0b1528]/40 px-2.5 py-1.5 text-xs font-bold ${
                          esNuestro ? 'bg-amber-200' : 'bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-display text-[9px] font-black uppercase text-slate-500">
                            {h.ronda}
                          </div>
                          <div className="truncate">
                            {h.localNombre} <strong>{h.golesLocal}-{h.golesVisitante}</strong>{' '}
                            {h.visitanteNombre}
                          </div>
                        </div>
                        {h.penalesLocal !== undefined && (
                          <span className="shrink-0 bg-[#0f2143] px-1.5 py-0.5 font-display text-[9px] font-bold text-amber-300">
                            PEN {h.penalesLocal}-{h.penalesVisitante}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
      {/* Selector de Zonas (si la liga tiene más de 1 zona) + resumen formato */}
      <div className="retro-card-sm flex flex-wrap items-center justify-between gap-2 bg-[#efe4c6] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {configLiga.zonas.length > 1 ? (
            configLiga.zonas.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZonaVista(z)}
                className={`cursor-pointer border-2 border-[#0b1528] px-3 py-1 font-display text-xs font-black uppercase ${
                  zonaVista === z
                    ? 'bg-[#0f2143] text-amber-300'
                    : 'bg-[#f6eed8] text-[#0b1528] hover:bg-amber-200'
                }`}
              >
                {etiquetaZona(z)}
              </button>
            ))
          ) : (
            <span className="border-2 border-[#0b1528] bg-[#0f2143] px-3 py-1 font-display text-xs font-black uppercase text-amber-300">
              Tabla Única
            </span>
          )}
        </div>
        <span className="text-xs font-bold text-slate-700">{configLiga.formatoResumen}</span>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Tabla de Posiciones */}
        <section className="retro-card overflow-hidden xl:col-span-7">
          <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-3 text-white">
            <h2 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
              <Trophy className="h-4 w-4" />
              {configLiga.nombreCorto} — {etiquetaZona(zonaVista)}
            </h2>
          </div>

          <div className="overflow-x-hidden sm:overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-left text-[11px] tabular-nums sm:table-auto sm:text-sm">
              <thead>
                <tr className="border-b-2 border-[#0b1528] bg-amber-200 font-display text-[10px] uppercase text-[#0b1528] sm:text-xs">
                  <th className="w-6 px-0.5 py-2 text-center sm:w-9 sm:px-2">#</th>
                  <th className="px-1 py-2 sm:px-2">Club</th>
                  <th className="w-6 px-0.5 py-2 text-center sm:w-auto sm:px-1.5">PJ</th>
                  <th className="w-5 px-0.5 py-2 text-center sm:w-auto sm:px-1.5">G</th>
                  <th className="w-5 px-0.5 py-2 text-center sm:w-auto sm:px-1.5">E</th>
                  <th className="w-5 px-0.5 py-2 text-center sm:w-auto sm:px-1.5">P</th>
                  <th className="hidden px-1.5 py-2 text-center sm:table-cell">GF</th>
                  <th className="hidden px-1.5 py-2 text-center sm:table-cell">GC</th>
                  <th className="w-7 px-0.5 py-2 text-center sm:w-auto sm:px-1.5">DG</th>
                  <th className="w-9 bg-amber-300/80 px-1 py-2 text-center font-black sm:w-auto sm:bg-transparent sm:px-2.5">
                    PTS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {tabla.map((fila, idx) => {
                  const pos = idx + 1;
                  const totalEnZona = tabla.length;
                  const esUsuario = fila.clubId === clubUsuarioId;

                  let marcaZona = 'bg-transparent';
                  if (categoria === 'PRIMERA') {
                    if (pos <= 8) marcaZona = 'bg-amber-400';
                    else if (pos === totalEnZona) marcaZona = 'bg-rose-500';
                  } else if (categoria === 'B_NACIONAL') {
                    if (pos === 1) marcaZona = 'bg-emerald-500';
                    else if (pos >= 2 && pos <= 8) marcaZona = 'bg-sky-400';
                    else if (pos === totalEnZona) marcaZona = 'bg-rose-500';
                  } else if (categoria === 'B_METRO') {
                    if (pos === 1) marcaZona = 'bg-emerald-500';
                    else if (pos >= 2 && pos <= 7) marcaZona = 'bg-sky-400';
                    else if (pos === totalEnZona) marcaZona = 'bg-rose-500';
                  } else {
                    // FEDERAL_A
                    if (pos <= 4) marcaZona = 'bg-emerald-500';
                    else if (pos <= 8) marcaZona = 'bg-sky-400';
                    else if (pos === totalEnZona) marcaZona = 'bg-rose-500';
                  }

                  return (
                    <tr
                      key={fila.clubId}
                      className={
                        esUsuario ? 'bg-amber-200/90 font-bold' : 'hover:bg-amber-100/60'
                      }
                    >
                      <td className="relative px-0.5 py-1.5 text-center font-display text-[11px] font-bold sm:px-2 sm:py-2 sm:text-sm">
                        <span className={`absolute top-0 bottom-0 left-0 w-1 sm:w-1.5 ${marcaZona}`} />
                        {pos}
                      </td>
                      <td className="px-1 py-1.5 sm:px-2 sm:py-2">
                        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
                          <div className="shrink-0 sm:hidden">
                            <ClubCrest
                              sigla={fila.clubSigla}
                              colorPrimario={fila.colorPrimario}
                              colorSecundario={fila.colorSecundario}
                              patron={fila.patronEscudo}
                              escudoUrl={fila.escudoUrl}
                              size={18}
                            />
                          </div>
                          <div className="hidden shrink-0 sm:block">
                            <ClubCrest
                              sigla={fila.clubSigla}
                              colorPrimario={fila.colorPrimario}
                              colorSecundario={fila.colorSecundario}
                              patron={fila.patronEscudo}
                              escudoUrl={fila.escudoUrl}
                              size={24}
                            />
                          </div>
                          <span className="truncate font-display text-[11px] font-bold text-[#0b1528] sm:text-sm">
                            {fila.clubNombre}
                          </span>
                          {esUsuario && (
                            <span className="hidden shrink-0 border border-[#0b1528] bg-[#0f2143] px-1.5 py-0.2 font-arcade text-[7px] text-amber-300 sm:inline-block">
                              VOS
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-0.5 py-1.5 text-center sm:px-1.5 sm:py-2">{fila.pj}</td>
                      <td className="px-0.5 py-1.5 text-center sm:px-1.5 sm:py-2">{fila.g}</td>
                      <td className="px-0.5 py-1.5 text-center sm:px-1.5 sm:py-2">{fila.e}</td>
                      <td className="px-0.5 py-1.5 text-center sm:px-1.5 sm:py-2">{fila.p}</td>
                      <td className="hidden px-1.5 py-2 text-center sm:table-cell">{fila.gf}</td>
                      <td className="hidden px-1.5 py-2 text-center sm:table-cell">{fila.gc}</td>
                      <td className="px-0.5 py-1.5 text-center font-semibold sm:px-1.5 sm:py-2">
                        {fila.dg > 0 ? `+${fila.dg}` : fila.dg}
                      </td>
                      <td className="bg-amber-100/60 px-1 py-1.5 text-center font-score text-base font-black text-[#0b1528] sm:bg-transparent sm:px-2.5 sm:py-2 sm:text-xl">
                        {fila.pts}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Leyenda de zonas real de la categoría */}
          <div className="flex flex-wrap items-center gap-3 border-t-2 border-[#0b1528] bg-[#efe4c6] px-4 py-2.5 text-xs font-semibold text-slate-800">
            {configLiga.leyendaZonas.map((lz) => (
              <span key={lz.texto} className="inline-flex items-center gap-1.5">
                <span className={`h-3 w-3 border border-[#0b1528] ${lz.color}`} />
                {lz.texto}
              </span>
            ))}
          </div>
        </section>

        {/* Fixture por Fecha O Cuadro de Playoffs / Final cuando están en instancia eliminatoria */}
        <section className="retro-card flex flex-col overflow-hidden xl:col-span-5">
          {estadoPostTemporada && estadoPostTemporada.categoria === categoria ? (() => {
            const todosCruces = [
              ...(estadoPostTemporada.cruceUsuario ? [estadoPostTemporada.cruceUsuario] : []),
              ...estadoPostTemporada.otrosCruces,
            ];
            const finalDirecta = todosCruces.find((c) =>
              c.etiqueta?.toUpperCase().includes('1° ASCENSO')
            );
            const crucesLlave = todosCruces.filter((c) => c !== finalDirecta);

            return (
              <>
                <div className="flex items-center justify-between border-b-3 border-[#0b1528] bg-rose-600 px-4 py-3 text-white">
                  <h2 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
                    <Flame className="h-4 w-4" />
                    INSTANCIAS FINALES • MATA-MATA
                  </h2>
                  <span className="border border-amber-300 bg-[#0b1528] px-2 py-0.5 font-display text-[10px] font-black uppercase text-amber-300">
                    Solo Ida
                  </span>
                </div>

                <div className="space-y-3 p-3.5 sm:p-4">
                  {finalDirecta && (
                    <div className="border-3 border-[#0b1528] bg-amber-200 p-2.5">
                      <div className="mb-1.5 font-display text-[10px] font-black uppercase text-[#0f2143]">
                        🏆 Final Directa por el 1° Ascenso
                      </div>
                      <div className="flex items-center justify-center gap-2 text-xs font-black text-[#0b1528] sm:text-sm">
                        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                          <span className="truncate font-display uppercase">
                            {mapaClubes.get(finalDirecta.localId)?.nombre ?? finalDirecta.localId}
                          </span>
                          {mapaClubes.get(finalDirecta.localId) && (
                            <ClubCrest
                              sigla={mapaClubes.get(finalDirecta.localId)!.sigla}
                              colorPrimario={mapaClubes.get(finalDirecta.localId)!.colorPrimario}
                              colorSecundario={mapaClubes.get(finalDirecta.localId)!.colorSecundario}
                              patron={mapaClubes.get(finalDirecta.localId)!.patronEscudo}
                              escudoUrl={mapaClubes.get(finalDirecta.localId)!.escudoUrl}
                              size={24}
                            />
                          )}
                        </div>
                        <span className="shrink-0 bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
                          VS
                        </span>
                        <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                          {mapaClubes.get(finalDirecta.visitanteId) && (
                            <ClubCrest
                              sigla={mapaClubes.get(finalDirecta.visitanteId)!.sigla}
                              colorPrimario={mapaClubes.get(finalDirecta.visitanteId)!.colorPrimario}
                              colorSecundario={mapaClubes.get(finalDirecta.visitanteId)!.colorSecundario}
                              patron={mapaClubes.get(finalDirecta.visitanteId)!.patronEscudo}
                              escudoUrl={mapaClubes.get(finalDirecta.visitanteId)!.escudoUrl}
                              size={24}
                            />
                          )}
                          <span className="truncate font-display uppercase">
                            {mapaClubes.get(finalDirecta.visitanteId)?.nombre ??
                              finalDirecta.visitanteId}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {crucesLlave.length > 0 && (
                    <div className="space-y-2">
                      <div className="font-display text-xs font-black uppercase text-[#0f2143]">
                        {finalDirecta
                          ? '⚔️ Reducido — Octavos de Final'
                          : `⚔️ ${estadoPostTemporada.etiquetaFase}`}
                      </div>
                      {crucesLlave.map((c, idx) => {
                        const loc = mapaClubes.get(c.localId);
                        const vis = mapaClubes.get(c.visitanteId);
                        const esNuestro =
                          c.localId === clubUsuarioId || c.visitanteId === clubUsuarioId;
                        return (
                          <div
                            key={`${c.localId}-${c.visitanteId}-${idx}`}
                            className={`flex items-center justify-center gap-2 border-2 border-[#0b1528] p-2.5 text-xs font-bold sm:text-sm ${
                              esNuestro
                                ? 'bg-amber-200 shadow-[3px_3px_0px_#0b1528]'
                                : 'bg-[#efe4c6]'
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-right">
                              <span className="truncate font-display font-black">
                                {loc?.nombre ?? c.localId}
                              </span>
                              {loc && (
                                <ClubCrest
                                  sigla={loc.sigla}
                                  colorPrimario={loc.colorPrimario}
                                  colorSecundario={loc.colorSecundario}
                                  patron={loc.patronEscudo}
                                  escudoUrl={loc.escudoUrl}
                                  size={24}
                                />
                              )}
                            </div>
                            <span className="shrink-0 bg-[#0f2143] px-2 py-0.5 font-arcade text-[8px] text-amber-300">
                              VS
                            </span>
                            <div className="flex min-w-0 flex-1 items-center justify-start gap-1.5 text-left">
                              {vis && (
                                <ClubCrest
                                  sigla={vis.sigla}
                                  colorPrimario={vis.colorPrimario}
                                  colorSecundario={vis.colorSecundario}
                                  patron={vis.patronEscudo}
                                  escudoUrl={vis.escudoUrl}
                                  size={24}
                                />
                              )}
                              <span className="truncate font-display font-black">
                                {vis?.nombre ?? c.visitanteId}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {estadoPostTemporada.historial.length > 0 && (
                    <div className="border-t-2 border-dashed border-[#0b1528]/30 pt-2.5">
                      <div className="mb-1.5 font-display text-[11px] font-black uppercase text-[#0f2143]">
                        Resultados ya definidos:
                      </div>
                      <div className="space-y-1">
                        {estadoPostTemporada.historial.map((h, i) => (
                          <div
                            key={`${h.localId}-${h.visitanteId}-${i}`}
                            className="flex items-center justify-between gap-2 border border-[#0b1528]/30 bg-[#f6eed8] px-2 py-1 text-xs font-bold"
                          >
                            <span className="truncate">
                              {h.localNombre} <strong>{h.golesLocal}-{h.golesVisitante}</strong>{' '}
                              {h.visitanteNombre}
                            </span>
                            {h.penalesLocal !== undefined && (
                              <span className="shrink-0 bg-[#0f2143] px-1.5 py-0.2 font-display text-[9px] font-bold text-amber-300">
                                PEN {h.penalesLocal}-{h.penalesVisitante}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            );
          })() : (
            <>
              <div className="bg-navy-retro flex items-center justify-between border-b-3 border-[#0b1528] px-4 py-3 text-white">
            <h2 className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
              <Calendar className="h-4 w-4" />
              Fecha {fechaVista}/{totalFechasCat}
              {esFechaClasicos && (
                <span className="inline-flex items-center gap-1 bg-rose-600 px-1.5 py-0.5 text-[10px] text-white">
                  <Flame className="h-3 w-3" /> CLÁSICOS
                </span>
              )}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={fechaVista <= 1}
                onClick={() => setFechaVista((f) => Math.max(1, f - 1))}
                className="cursor-pointer border-2 border-amber-300 bg-[#1c3b73] p-1 text-amber-300 hover:bg-[#274f96] disabled:opacity-40"
                aria-label="Fecha anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={fechaVista >= totalFechasCat}
                onClick={() => setFechaVista((f) => Math.min(totalFechasCat, f + 1))}
                className="cursor-pointer border-2 border-amber-300 bg-[#1c3b73] p-1 text-amber-300 hover:bg-[#274f96] disabled:opacity-40"
                aria-label="Fecha siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 p-3.5 sm:p-4">
            {partidosFecha.map((p) => {
              const local = mapaClubes.get(p.localId);
              const visitante = mapaClubes.get(p.visitanteId);
              if (!local || !visitante) return null;

              const esNuestro =
                local.id === clubUsuarioId || visitante.id === clubUsuarioId;

              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 border-2 border-[#0b1528] p-2.5 ${
                    esNuestro
                      ? 'bg-amber-200 shadow-[3px_3px_0px_#0b1528]'
                      : 'bg-[#efe4c6]'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
                    <span className="truncate font-display text-xs font-bold sm:text-sm">
                      {local.nombre}
                    </span>
                    <ClubCrest
                      sigla={local.sigla}
                      colorPrimario={local.colorPrimario}
                      colorSecundario={local.colorSecundario}
                      patron={local.patronEscudo}
                      escudoUrl={local.escudoUrl}
                      size={26}
                    />
                  </div>

                  <div className="bg-navy-retro flex w-14 shrink-0 items-center justify-center border-2 border-[#0b1528] py-1 font-score text-xl leading-none font-bold text-amber-300">
                    {p.jugado ? `${p.golesLocal} - ${p.golesVisitante}` : 'VS'}
                  </div>

                  <div className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <ClubCrest
                      sigla={visitante.sigla}
                      colorPrimario={visitante.colorPrimario}
                      colorSecundario={visitante.colorSecundario}
                      patron={visitante.patronEscudo}
                      escudoUrl={visitante.escudoUrl}
                      size={26}
                    />
                    <span className="truncate font-display text-xs font-bold sm:text-sm">
                      {visitante.nombre}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
            </>
          )}
        </section>
      </div>
        </>
      )}
    </div>
  );
};
