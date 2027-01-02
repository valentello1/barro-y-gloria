import type { Categoria, EstadoFisico, JugadorData, Posicion } from './types';

function redondear1Decimal(valor: number): number {
  return Math.round(valor * 10) / 10;
}

function clamp(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}

function calcularSalarioInicial(valoracion: number, edad: number): number {
  const base = Math.pow(valoracion / 4.5, 2.8) * 1_200;
  let factorEdad = 1.0;
  if (edad <= 20) factorEdad = 0.72;
  else if (edad <= 24) factorEdad = 0.9;
  else if (edad <= 30) factorEdad = 1.08;
  else factorEdad = 0.95;

  return Math.max(600, Math.round((base * factorEdad) / 100) * 100);
}

export class Jugador {
  public readonly id: string;
  public readonly nombre: string;
  public edad: number;
  public readonly posicion: Posicion;
  public valoracion: number;
  public energia: number;
  public semanasLesionado: number;
  public semanasSancionado: number;
  public clubId: string;
  public categoriaClub?: Categoria;
  public salarioAcordado?: number;
  public aniosContrato: number;
  public esTransferible?: boolean;
  public esPrestamo?: boolean;
  public clubPropietarioNombre?: string;

  constructor(data: JugadorData) {
    this.id = data.id;
    this.nombre = data.nombre;
    this.edad = data.edad;
    this.posicion = data.posicion;
    this.valoracion = redondear1Decimal(clamp(data.valoracion, 1.0, 10.0));
    this.energia = Math.round(clamp(data.energia, 0, 100));
    this.semanasLesionado = Math.max(0, Math.round(data.semanasLesionado));
    this.semanasSancionado = Math.max(0, Math.round(data.semanasSancionado ?? 0));
    this.clubId = data.clubId;
    this.categoriaClub = data.categoriaClub;
    // Fijamos el salario contractual al crear el jugador para que el Salarial Libre
    // no baje solo cuando un jugador progresa +0.1 de valoración en mitad del torneo.
    this.salarioAcordado =
      data.salarioAcordado ?? calcularSalarioInicial(this.valoracion, this.edad);
    this.aniosContrato = Math.max(1, Math.round(data.aniosContrato ?? 1));
    this.esTransferible = Boolean(data.esTransferible);
    this.esPrestamo = data.esPrestamo;
    this.clubPropietarioNombre = data.clubPropietarioNombre;
  }

  /**
   * Valor de mercado calculado automáticamente (en USD) según valoración y edad.
   * Referencias en edad media (25-28):
   * - 5.6 ≈ $110.000 USD
   * - 6.8 ≈ $300.000 USD
   * - 8.0 ≈ $2.150.000 USD
   * - 8.5 ≈ $7.000.000 USD (más si es joven)
   * - 9.0 ≈ $22.000.000 USD
   */
  public get valorMercado(): number {
    let base: number;
    if (this.valoracion <= 6.8) {
      base = 300_000 * Math.exp((this.valoracion - 6.8) * 0.85);
    } else if (this.valoracion <= 8.0) {
      base = 300_000 * Math.exp((this.valoracion - 6.8) * 1.65);
    } else {
      const base8 = 300_000 * Math.exp((8.0 - 6.8) * 1.65); // ~2.17M
      base = base8 * Math.exp((this.valoracion - 8.0) * 2.35);
    }

    let factorEdad = 1.0;
    if (this.edad <= 21) factorEdad = 1.35;
    else if (this.edad <= 24) factorEdad = 1.15;
    else if (this.edad <= 27) factorEdad = 1.0;
    else if (this.edad <= 29) factorEdad = 0.85;
    else if (this.edad <= 31) factorEdad = 0.58; // A partir de los 30 cae fuerte por menor reventa
    else if (this.edad <= 33) factorEdad = 0.38;
    else if (this.edad <= 35) factorEdad = 0.24;
    else factorEdad = 0.15;

    // Vidriera de categoría: un jugador del ascenso es mucho más accesible que uno de igual nivel en Primera
    let factorCategoria = 1.0;
    if (this.categoriaClub === 'B_NACIONAL') factorCategoria = 0.58;
    else if (this.categoriaClub === 'B_METRO') factorCategoria = 0.42;
    else if (this.categoriaClub === 'FEDERAL_A') factorCategoria = 0.38;

    const bruto = base * factorEdad * factorCategoria;
    const paso =
      bruto >= 3_000_000
        ? 100_000
        : bruto >= 1_000_000
          ? 50_000
          : bruto >= 200_000
            ? 10_000
            : 5_000;
    return Math.max(35_000, Math.round(bruto / paso) * paso);
  }

  /**
   * Salario semanal calculado automáticamente según valoración y edad
   * (o el salario negociado si fue fichado en el mercado).
   */
  public get salarioSemanal(): number {
    if (this.salarioAcordado !== undefined) {
      return this.salarioAcordado;
    }
    const base = Math.pow(this.valoracion / 4.5, 2.8) * 1_200;
    let factorEdad = 1.0;
    if (this.edad <= 20) factorEdad = 0.72;
    else if (this.edad <= 24) factorEdad = 0.9;
    else if (this.edad <= 30) factorEdad = 1.08;
    else factorEdad = 0.95;

    return Math.max(600, Math.round((base * factorEdad) / 100) * 100);
  }

  public get estaLesionado(): boolean {
    return this.semanasLesionado > 0;
  }

  public get estaSancionado(): boolean {
    return this.semanasSancionado > 0;
  }

  public get noDisponible(): boolean {
    return this.estaLesionado || this.estaSancionado;
  }

  public get estadoFisico(): EstadoFisico {
    if (this.energia >= 80) return 'OPTIMO';
    if (this.energia >= 60) return 'CANSADO';
    return 'ENTRE_ALGODONES';
  }

  public ajustarEnergia(delta: number): void {
    this.energia = Math.round(clamp(this.energia + delta, 0, 100));
  }

  public aplicarCambioValoracion(delta: number): number {
    const anterior = this.valoracion;
    this.valoracion = redondear1Decimal(clamp(this.valoracion + delta, 1.0, 10.0));
    return redondear1Decimal(this.valoracion - anterior);
  }

  public clonar(): Jugador {
    return new Jugador({
      id: this.id,
      nombre: this.nombre,
      edad: this.edad,
      posicion: this.posicion,
      valoracion: this.valoracion,
      energia: this.energia,
      semanasLesionado: this.semanasLesionado,
      semanasSancionado: this.semanasSancionado,
      clubId: this.clubId,
      categoriaClub: this.categoriaClub,
      salarioAcordado: this.salarioAcordado,
      aniosContrato: this.aniosContrato,
      esTransferible: this.esTransferible,
      esPrestamo: this.esPrestamo,
      clubPropietarioNombre: this.clubPropietarioNombre,
    });
  }
}
