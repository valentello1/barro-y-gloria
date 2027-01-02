import { Jugador } from './Jugador';
import type { Categoria, ClubData, ObjetivoClub, PatronEscudo, ZonaLiga } from './types';

function promedio(valores: number[]): number {
  if (valores.length === 0) return 5.0;
  const suma = valores.reduce((acc, v) => acc + v, 0);
  return Math.round((suma / valores.length) * 10) / 10;
}

export class Club {
  public readonly id: string;
  public readonly nombre: string;
  public readonly sigla: string;
  public readonly colorPrimario: string;
  public readonly colorSecundario: string;
  public readonly patronEscudo: PatronEscudo;
  public readonly escudoUrl?: string;
  public readonly categoria: Categoria;
  public readonly zona: ZonaLiga;
  public readonly rivalClasicoId?: string;
  public popularidad: number;
  public readonly capacidadEstadio: number;
  /** Presupuesto destinado a compras/ventas de jugadores y caja de fichajes */
  public presupuestoFichajes: number;
  /** Tope salarial semanal asignado por la dirigencia (se libera según sueldos del plantel) */
  public presupuestoSalarial: number;
  public plantel: Jugador[];
  public objetivo: ObjetivoClub;

  constructor(data: ClubData) {
    this.id = data.id;
    this.nombre = data.nombre;
    this.sigla = data.sigla;
    this.colorPrimario = data.colorPrimario;
    this.colorSecundario = data.colorSecundario;
    this.patronEscudo = data.patronEscudo;
    this.escudoUrl = data.escudoUrl;
    this.categoria = data.categoria;
    this.zona = data.zona ?? 'UNICA';
    this.rivalClasicoId = data.rivalClasicoId;
    this.popularidad = data.popularidad;
    this.capacidadEstadio = data.capacidadEstadio;
    this.presupuestoFichajes = data.presupuestoFichajes;
    this.presupuestoSalarial = data.presupuestoSalarial;
    this.objetivo = data.objetivo;
    this.plantel = data.plantel.map((j) => {
      if (j.aniosContrato !== undefined) {
        return new Jugador({ ...j, categoriaClub: data.categoria });
      }
      // En el ascenso argentino los contratos son siempre a 1 año; en Primera pueden ser de 1, 2 o 3 años
      let anios = 1;
      if (data.categoria === 'PRIMERA' && !j.esPrestamo) {
        const hash = j.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
        if (j.edad <= 24) anios = hash % 3 === 0 ? 2 : 3;
        else if (j.edad <= 30) anios = (hash % 3) + 1;
        else anios = hash % 2 === 0 ? 1 : 2;
      }
      return new Jugador({ ...j, aniosContrato: anios, categoriaClub: data.categoria });
    });
  }

  /** Promedio de valoración de los delanteros */
  public get ataque(): number {
    const delanteros = this.plantel
      .filter((j) => j.posicion === 'DEL')
      .map((j) => j.valoracion);
    return promedio(delanteros);
  }

  /** Promedio de valoración de los mediocampistas */
  public get medio(): number {
    const medios = this.plantel
      .filter((j) => j.posicion === 'MED')
      .map((j) => j.valoracion);
    return promedio(medios);
  }

  /** Promedio de valoración de arqueros y defensores */
  public get defensa(): number {
    const defensores = this.plantel
      .filter((j) => j.posicion === 'ARQ' || j.posicion === 'DEF')
      .map((j) => j.valoracion);
    return promedio(defensores);
  }

  /** Promedio general ponderado del club */
  public get valoracionGeneral(): number {
    return Math.round(((this.ataque + this.medio + this.defensa) / 3) * 10) / 10;
  }

  /**
   * Escala de 1 a 5 en pasos de 0.5.
   * Boca y River alcanzan 5.0 estrellas; B Nacional 2.0-3.5; B Metro y Federal A 1.0-2.5.
   */
  public get estrellas(): number {
    const avg = this.valoracionGeneral;
    const raw = 1 + ((avg - 4.0) / (8.1 - 4.0)) * 4;
    const clamped = Math.min(5, Math.max(1, raw));
    return Math.round(clamped * 2) / 2;
  }

  /** Suma de todos los salarios semanales del plantel */
  public get masaSalarialSemanal(): number {
    return this.plantel.reduce((acc, j) => acc + j.salarioSemanal, 0);
  }

  /** Margen salarial semanal disponible (se libera al bajar sueldos del plantel) */
  public get presupuestoSalarialDisponible(): number {
    return this.presupuestoSalarial - this.masaSalarialSemanal;
  }

  public obtenerJugador(id: string): Jugador | undefined {
    return this.plantel.find((j) => j.id === id);
  }

  public clonar(): Club {
    return new Club({
      id: this.id,
      nombre: this.nombre,
      sigla: this.sigla,
      colorPrimario: this.colorPrimario,
      colorSecundario: this.colorSecundario,
      patronEscudo: this.patronEscudo,
      escudoUrl: this.escudoUrl,
      categoria: this.categoria,
      zona: this.zona,
      rivalClasicoId: this.rivalClasicoId,
      popularidad: this.popularidad,
      capacidadEstadio: this.capacidadEstadio,
      presupuestoFichajes: this.presupuestoFichajes,
      presupuestoSalarial: this.presupuestoSalarial,
      objetivo: this.objetivo,
      plantel: this.plantel.map((j) => ({
        id: j.id,
        nombre: j.nombre,
        edad: j.edad,
        posicion: j.posicion,
        valoracion: j.valoracion,
        energia: j.energia,
        semanasLesionado: j.semanasLesionado,
        semanasSancionado: j.semanasSancionado,
        clubId: j.clubId,
        categoriaClub: this.categoria,
        salarioAcordado: j.salarioAcordado,
        aniosContrato: j.aniosContrato,
        esTransferible: j.esTransferible,
        esPrestamo: j.esPrestamo,
        clubPropietarioNombre: j.clubPropietarioNombre,
      })),
    });
  }
}
