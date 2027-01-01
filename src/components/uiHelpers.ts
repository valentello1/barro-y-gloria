import type { Categoria, EstadoFisico, ObjetivoClub, Posicion } from '../models';

/**
 * Devuelve #18181b o #ffffff según la luminancia del color hex de fondo,
 * garantizando contraste legible para clubes blancos o amarillos (River, Quilmes, Morón, Atlanta).
 */
export function textoContraste(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminancia > 0.62 ? '#18181b' : '#ffffff';
}

/**
 * Elige un color de acento visible sobre fondo claro (si el primario es blanco, usa el secundario).
 */
export function colorAcentoVisible(primario: string, secundario: string): string {
  return textoContraste(primario) === '#18181b' && primario.toLowerCase() === '#ffffff'
    ? secundario
    : primario;
}

export function formatearPlata(monto: number): string {
  const signo = monto < 0 ? '-' : '';
  const abs = Math.abs(Math.round(monto));
  return `${signo}$${abs.toLocaleString('es-AR')}`;
}

export function etiquetaObjetivo(
  objetivo: ObjetivoClub,
  categoria?: Categoria
): { texto: string; color: string } {
  const esPrimera = categoria === 'PRIMERA';
  switch (objetivo) {
    case 'ASCENSO':
      return {
        texto: esPrimera ? 'Salir Campeón' : 'Pelear el Ascenso',
        color: 'bg-amber-300 text-zinc-950',
      };
    case 'REDUCIDO':
      return {
        texto: esPrimera ? 'Entrar a Playoffs' : 'Entrar al Reducido',
        color: 'bg-sky-300 text-zinc-950',
      };
    case 'MITAD_TABLA':
      return { texto: 'Mitad de Tabla', color: 'bg-emerald-300 text-zinc-950' };
    case 'PERMANENCIA':
      return { texto: 'Evitar el Descenso', color: 'bg-orange-300 text-zinc-950' };
  }
}

export function badgePosicion(pos: Posicion): string {
  switch (pos) {
    case 'ARQ':
      return 'bg-amber-400 text-zinc-950 border-zinc-950';
    case 'DEF':
      return 'bg-sky-400 text-zinc-950 border-zinc-950';
    case 'MED':
      return 'bg-emerald-400 text-zinc-950 border-zinc-950';
    case 'DEL':
      return 'bg-rose-500 text-white border-zinc-950';
  }
}

export function estiloEstadoFisico(estado: EstadoFisico): {
  etiqueta: string;
  claseBadge: string;
  claseBarra: string;
} {
  switch (estado) {
    case 'OPTIMO':
      return {
        etiqueta: 'Óptimo',
        claseBadge: 'bg-emerald-400 text-zinc-950 border-zinc-950',
        claseBarra: 'bg-emerald-500',
      };
    case 'CANSADO':
      return {
        etiqueta: 'Cansado',
        claseBadge: 'bg-amber-300 text-zinc-950 border-zinc-950',
        claseBarra: 'bg-amber-400',
      };
    case 'ENTRE_ALGODONES':
      return {
        etiqueta: 'Entre algodones',
        claseBadge: 'bg-rose-500 text-white border-zinc-950',
        claseBarra: 'bg-rose-500',
      };
  }
}
