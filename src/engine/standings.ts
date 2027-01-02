import { Club, type Categoria, type FilaTabla, type Partido, type ZonaLiga } from '../models';

export function calcularTabla(
  clubes: Club[],
  partidos: Partido[],
  categoria: Categoria,
  zona?: ZonaLiga
): FilaTabla[] {
  const mapa = new Map<string, FilaTabla>();

  for (const club of clubes) {
    if (club.categoria !== categoria) continue;
    if (zona && zona !== 'UNICA' && club.zona !== zona) continue;
    mapa.set(club.id, {
      clubId: club.id,
      clubNombre: club.nombre,
      clubSigla: club.sigla,
      colorPrimario: club.colorPrimario,
      colorSecundario: club.colorSecundario,
      patronEscudo: club.patronEscudo,
      escudoUrl: club.escudoUrl,
      pj: 0,
      g: 0,
      e: 0,
      p: 0,
      gf: 0,
      gc: 0,
      dg: 0,
      pts: 0,
    });
  }

  // En Primera División: si se pide Zona A o Zona B y ya estamos en el Clausura,
  // filtramos solo los partidos del Clausura para las tablas de zona.
  // Si zona es undefined (Tabla Anual de 30 equipos), sumamos APERTURA + CLAUSURA completo!
  const hayClausuraPrimera =
    categoria === 'PRIMERA' &&
    zona !== undefined &&
    zona !== 'UNICA' &&
    partidos.some((p) => p.categoria === 'PRIMERA' && p.torneo === 'CLAUSURA');

  for (const partido of partidos) {
    if (partido.categoria !== categoria || !partido.jugado) continue;
    if (hayClausuraPrimera && partido.torneo !== 'CLAUSURA') continue;
    const gl = partido.golesLocal ?? 0;
    const gv = partido.golesVisitante ?? 0;
    const local = mapa.get(partido.localId);
    const visitante = mapa.get(partido.visitanteId);

    // En interzonales/clásicos de Primera, un equipo puede estar en Zona A y el rival en Zona B
    if (local) {
      local.pj += 1;
      local.gf += gl;
      local.gc += gv;
      if (gl > gv) {
        local.g += 1;
        local.pts += 3;
      } else if (gl < gv) {
        local.p += 1;
      } else {
        local.e += 1;
        local.pts += 1;
      }
      local.dg = local.gf - local.gc;
    }

    if (visitante) {
      visitante.pj += 1;
      visitante.gf += gv;
      visitante.gc += gl;
      if (gv > gl) {
        visitante.g += 1;
        visitante.pts += 3;
      } else if (gv < gl) {
        visitante.p += 1;
      } else {
        visitante.e += 1;
        visitante.pts += 1;
      }
      visitante.dg = visitante.gf - visitante.gc;
    }
  }

  return Array.from(mapa.values()).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.dg !== a.dg) return b.dg - a.dg;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.clubNombre.localeCompare(b.clubNombre, 'es');
  });
}

export function obtenerPosicionClub(tabla: FilaTabla[], clubId: string): number {
  const idx = tabla.findIndex((f) => f.clubId === clubId);
  return idx === -1 ? tabla.length : idx + 1;
}
