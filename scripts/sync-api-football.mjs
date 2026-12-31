import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function cargarEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  const contenido = fs.readFileSync(envPath, 'utf8');
  for (const linea of contenido.split(/\r?\n/)) {
    const trimmed = linea.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

cargarEnvLocal();

const API_KEY = process.env.API_FOOTBALL_KEY;
if (!API_KEY) {
  console.error('❌ Falta API_FOOTBALL_KEY en .env.local');
  process.exit(1);
}

const API_BASE = 'https://v3.football.api-sports.io';
const SNAPSHOT_PATH = path.join(ROOT, 'src', 'data', 'apiSnapshot.json');

// Las 4 ligas oficiales argentinas a sincronizar completas
const LIGAS_OBJETIVO = [
  { leagueId: 128, categoria: 'PRIMERA', nombre: 'Liga Profesional Argentina' },
  { leagueId: 129, categoria: 'B_NACIONAL', nombre: 'Primera Nacional' },
  { leagueId: 131, categoria: 'B_METRO', nombre: 'Primera B Metropolitana' },
  { leagueId: 134, categoria: 'FEDERAL_A', nombre: 'Torneo Federal A' },
];

// Paletas retro para asignar automáticamente a clubes nuevos sin colores predefinidos
const PALETAS_CLUB = [
  { p: '#00338d', s: '#ffffff', pat: 'BASTONES' },
  { p: '#c8102e', s: '#ffffff', pat: 'BASTONES' },
  { p: '#007a3d', s: '#ffffff', pat: 'FRANJA' },
  { p: '#18181b', s: '#facc15', pat: 'BASTONES' },
  { p: '#0ea5e9', s: '#ffffff', pat: 'FRANJA' },
  { p: '#7c2d12', s: '#ffffff', pat: 'MITADES' },
  { p: '#1e3a8a', s: '#facc15', pat: 'BANDA' },
  { p: '#b91c1c', s: '#18181b', pat: 'BASTONES' },
  { p: '#ffffff', s: '#dc2626', pat: 'BANDA' },
  { p: '#047857', s: '#18181b', pat: 'MITADES' },
  { p: '#4c1d95', s: '#ffffff', pat: 'FRANJA' },
  { p: '#ca8a04', s: '#18181b', pat: 'BASTONES' },
];

// Colores conocidos para clubes famosos de Primera adicionales
const COLORES_CONOCIDOS = {
  'newells old boys': { id: 'newells', p: '#c8102e', s: '#18181b', pat: 'MITADES', pop: 80 },
  'gimnasia l.p.': { id: 'gimnasia-lp', p: '#ffffff', s: '#002f6c', pat: 'FRANJA', pop: 76 },
  banfield: { id: 'banfield', p: '#007a3d', s: '#ffffff', pat: 'BASTONES', pop: 68 },
  'argentinos jrs': { id: 'argentinos', p: '#d91c24', s: '#ffffff', pat: 'BANDA', pop: 68 },
  'defensa y justicia': { id: 'defensa', p: '#facc15', s: '#007a3d', pat: 'FRANJA', pop: 64 },
  'godoy cruz': { id: 'godoy-cruz', p: '#003882', s: '#ffffff', pat: 'BASTONES', pop: 70 },
  'union santa fe': { id: 'union', p: '#d91c24', s: '#ffffff', pat: 'BASTONES', pop: 72 },
  'atletico tucuman': { id: 'atletico-tuc', p: '#38bdf8', s: '#ffffff', pat: 'BASTONES', pop: 74 },
  platense: { id: 'platense', p: '#ffffff', s: '#5c2c16', pat: 'FRANJA', pop: 62 },
  tigre: { id: 'tigre', p: '#003882', s: '#d91c24', pat: 'FRANJA', pop: 66 },
  instituto: { id: 'instituto', p: '#d91c24', s: '#ffffff', pat: 'BASTONES', pop: 71 },
  'central cordoba': { id: 'central-cordoba', p: '#18181b', s: '#ffffff', pat: 'BASTONES', pop: 60 },
  'sarmiento junin': { id: 'sarmiento', p: '#007a3d', s: '#ffffff', pat: 'FRANJA', pop: 58 },
  'barracas central': { id: 'barracas', p: '#d91c24', s: '#ffffff', pat: 'BASTONES', pop: 52 },
  'deportivo riestra': { id: 'riestra', p: '#18181b', s: '#ffffff', pat: 'FRANJA', pop: 48 },
  'independiente rivadavia': { id: 'ind-rivadavia', p: '#00338d', s: '#ffffff', pat: 'FRANJA', pop: 66 },
};

// Diccionario curado de figuras conocidas
const VALORACIONES_FIGURAS = {
  'angel correa': 8.9,
  'a. correa': 8.9,
  'leandro paredes': 8.8,
  'edinson cavani': 8.7,
  'e. cavani': 8.7,
  'marcos acuna': 8.6,
  'm. acuna': 8.6,
  'miguel borja': 8.6,
  'm. borja': 8.6,
  'adrian martinez': 8.6,
  'juan quintero': 8.6,
  'juan fernando quintero': 8.6,
  'franco armani': 8.5,
  'f. armani': 8.5,
  'german pezzella': 8.5,
  'g. pezzella': 8.5,
  'gonzalo montiel': 8.5,
  'g. montiel': 8.5,
  'ander herrera': 8.5,
  'miguel merentiel': 8.4,
  'm. merentiel': 8.4,
  'paulo diaz': 8.4,
  'p. diaz': 8.4,
  'santiago ascacibar': 8.4,
  's. ascacibar': 8.4,
  'kevin zenon': 8.3,
  'k. zenon': 8.3,
  'gabriel arias': 8.3,
  'g. arias': 8.3,
  'iker muniain': 8.3,
  'claudio aquino': 8.3,
  'guido carrillo': 8.3,
  'rodrigo rey': 8.2,
  'felipe loyola': 8.2,
  'jaminton campaz': 8.2,
  'braian romero': 8.2,
  'franco mastantuono': 8.2,
  'facundo colidio': 8.2,
  'ignacio malcorra': 8.1,
  'exequiel zeballos': 8.1,
  'enzo perez': 8.1,
  'lucas martinez quarta': 8.4,
  'maximiliano salas': 8.1,
  'marcelino moreno': 8.2,
  'ruben botta': 8.0,
  'guido herrera': 8.1,
  'cristian medina': 8.1,
  'agustin marchesin': 8.2,
  'sergio romero': 8.0,
  'marcos rojo': 8.0,
  'carlos palacios': 8.1,
  'alan velasco': 8.1,
  'kevin lomonaco': 8.2,
  'gabriel avalos': 8.0,
  'sebastian villa': 8.1,
  'ever banega': 8.0,
  'ramon abila': 7.2,
  'gonzalo rios': 6.8,
};

function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function slugify(texto) {
  return normalizar(texto)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function hashTexto(texto) {
  let h = 0;
  for (let i = 0; i < texto.length; i++) {
    h = (h * 31 + texto.charCodeAt(i)) >>> 0;
  }
  return h;
}

function generarSigla(nombre) {
  const palabras = normalizar(nombre)
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !['de', 'del', 'la', 'los', 'y', 'club', 'atletico', 'ca', 'cs'].includes(w));
  if (palabras.length >= 3) {
    return (palabras[0][0] + palabras[1][0] + palabras[2][0]).toUpperCase();
  }
  if (palabras.length === 2) {
    return (palabras[0].slice(0, 2) + palabras[1][0]).toUpperCase();
  }
  return (palabras[0] || nombre).slice(0, 3).toUpperCase();
}

function mapearPosicion(pos) {
  const p = normalizar(pos);
  if (p.includes('goal')) return 'ARQ';
  if (p.includes('defen')) return 'DEF';
  if (p.includes('mid')) return 'MED';
  return 'DEL';
}

function nivelYLimitesCategoria(categoria, hash) {
  const offset = ((hash % 100) / 100 - 0.5) * 0.6;
  if (categoria === 'PRIMERA') {
    return {
      nivelBase: 7.2 + offset,
      minVal: 6.5,
      maxVal: 8.6,
      fichajes: 2_800_000 + (hash % 6) * 400_000,
      margenSal: 16_000 + (hash % 5) * 2_500,
      pop: 55 + (hash % 24),
    };
  }
  if (categoria === 'B_NACIONAL') {
    return {
      nivelBase: 5.75 + offset,
      minVal: 4.7,
      maxVal: 6.8,
      fichajes: 210_000 + (hash % 6) * 45_000,
      margenSal: 6_000 + (hash % 5) * 1_500,
      pop: 44 + (hash % 24),
    };
  }
  if (categoria === 'B_METRO') {
    return {
      nivelBase: 5.05 + offset * 0.8,
      minVal: 4.2,
      maxVal: 5.9,
      fichajes: 85_000 + (hash % 6) * 18_000,
      margenSal: 3_500 + (hash % 4) * 800,
      pop: 35 + (hash % 22),
    };
  }
  // FEDERAL_A
  return {
    nivelBase: 4.65 + offset * 0.8,
    minVal: 3.8,
    maxVal: 5.6,
    fichajes: 55_000 + (hash % 6) * 15_000,
    margenSal: 2_500 + (hash % 4) * 700,
    pop: 32 + (hash % 24),
  };
}

function calcularValoracionRealista(jugadorApi, cfg) {
  const nombreNorm = normalizar(jugadorApi.name);
  if (VALORACIONES_FIGURAS[nombreNorm] !== undefined) {
    return VALORACIONES_FIGURAS[nombreNorm];
  }

  const edad = Number(jugadorApi.age) || 24;
  const dorsal = Number(jugadorApi.number) || 25;

  let modEdad = 0;
  if (edad <= 19) modEdad = -0.4;
  else if (edad <= 21) modEdad = -0.2;
  else if (edad >= 24 && edad <= 29) modEdad = 0.2;
  else if (edad >= 30 && edad <= 33) modEdad = 0.08;
  else if (edad >= 35) modEdad = -0.22;

  let modDorsal = 0;
  if (dorsal >= 1 && dorsal <= 11) modDorsal = 0.25;
  else if (dorsal >= 12 && dorsal <= 22) modDorsal = 0.05;
  else if (dorsal >= 30) modDorsal = -0.2;

  const variacion = ((hashTexto(nombreNorm) % 1000) / 1000 - 0.5) * 0.5;
  const raw = cfg.nivelBase + modEdad + modDorsal + variacion;
  return Math.round(Math.min(cfg.maxVal, Math.max(cfg.minVal, raw)) * 10) / 10;
}

function calcularSalarioEstimado(valoracion, edad) {
  const base = Math.pow(valoracion / 4.5, 2.8) * 1_200;
  let factorEdad = 1.0;
  if (edad <= 20) factorEdad = 0.72;
  else if (edad <= 24) factorEdad = 0.9;
  else if (edad <= 30) factorEdad = 1.08;
  else factorEdad = 0.95;
  return Math.max(600, Math.round((base * factorEdad) / 100) * 100);
}

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class DailyLimitError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'DailyLimitError';
  }
}

async function apiGet(endpoint, intento = 1) {
  const url = `${API_BASE}${endpoint}`;
  const res = await fetch(url, {
    headers: { 'x-apisports-key': API_KEY },
  });

  if (res.status === 429 && intento <= 3) {
    console.log(`⏳ Rate limit 10/min. Esperando 15s...`);
    await esperar(15_000);
    return apiGet(endpoint, intento + 1);
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} en ${endpoint}`);
  }
  const json = await res.json();
  if (json.errors && Object.keys(json.errors).length > 0) {
    const errStr = JSON.stringify(json.errors);
    if (errStr.toLowerCase().includes('request limit') || json.errors.requests) {
      throw new DailyLimitError(errStr);
    }
    if (json.errors.rateLimit && intento <= 3) {
      console.log(`⏳ Rate limit API. Esperando 15s...`);
      await esperar(15_000);
      return apiGet(endpoint, intento + 1);
    }
    throw new Error(`API error en ${endpoint}: ${errStr}`);
  }
  return json.response || [];
}

async function descargarEscudoLocal(clubId, logoUrl) {
  if (!logoUrl) return undefined;
  const dir = path.join(ROOT, 'public', 'escudos');
  fs.mkdirSync(dir, { recursive: true });
  const destino = path.join(dir, `${clubId}.png`);
  if (fs.existsSync(destino)) return `/escudos/${clubId}.png`;
  try {
    const res = await fetch(logoUrl);
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(destino, buf);
      return `/escudos/${clubId}.png`;
    }
  } catch (err) {
    console.warn(`⚠ No se pudo bajar escudo de ${clubId}: ${err.message}`);
  }
  return logoUrl;
}

function seleccionarPlantelBalanceado(playersApi, clubId, cfg) {
  const convertidos = playersApi.map((p, idx) => {
    const posicion = mapearPosicion(p.position);
    const edad = Number(p.age) || 24;
    const valoracion = calcularValoracionRealista(p, cfg);
    return {
      id: `${clubId}_api_${p.id || idx + 1}`,
      nombre: p.name,
      edad,
      posicion,
      valoracion,
      energia: 92 + (idx % 9),
      semanasLesionado: 0,
      clubId,
    };
  });

  const cuotas = { ARQ: 2, DEF: 6, MED: 6, DEL: 4 };
  const elegidos = [];
  const usados = new Set();

  for (const [pos, cuota] of Object.entries(cuotas)) {
    const delPuesto = convertidos
      .filter((j) => j.posicion === pos)
      .sort((a, b) => b.valoracion - a.valoracion)
      .slice(0, cuota);
    for (const j of delPuesto) {
      elegidos.push(j);
      usados.add(j.id);
    }
  }

  const restantes = convertidos
    .filter((j) => !usados.has(j.id))
    .sort((a, b) => b.valoracion - a.valoracion);
  while (elegidos.length < 16 && restantes.length > 0) {
    elegidos.push(restantes.shift());
  }

  return elegidos;
}

function cargarSnapshotExistente() {
  if (!fs.existsSync(SNAPSHOT_PATH)) {
    return { version: 'api-sports-v3', temporada: 2024, clubes: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  } catch {
    return { version: 'api-sports-v3', temporada: 2024, clubes: [] };
  }
}

function guardarSnapshot(snapshot) {
  snapshot.actualizadoEn = new Date().toISOString();
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2), 'utf8');
}

function yaExisteEnSnapshot(teamApi, clubesExistentes) {
  const nombreNorm = normalizar(teamApi.name);
  const slug = slugify(teamApi.name);
  return clubesExistentes.some((c) => {
    if (c.apiTeamId && c.apiTeamId === teamApi.id) return true;
    const cNorm = normalizar(c.nombre);
    if (c.id === slug || cNorm === nombreNorm) return true;
    // Matches clásicos como "San Martín (T)" vs "San Martin Tucuman"
    if (c.id === 'san-martin-tuc' && nombreNorm.includes('san martin') && nombreNorm.includes('tuc')) return true;
    if (c.id === 'gimnasia-mza' && nombreNorm.includes('gimnasia') && (nombreNorm.includes('m.') || nombreNorm.includes('mendoza'))) return true;
    if (c.id === 'gimnasia-jujuy' && nombreNorm.includes('gimnasia') && nombreNorm.includes('jujuy')) return true;
    if (c.id === 'estudiantes' && nombreNorm.includes('estudiantes') && nombreNorm.includes('l.p')) return true;
    if (c.id === 'talleres' && nombreNorm.includes('talleres') && nombreNorm.includes('cordoba')) return true;
    if (c.id === 'belgrano' && nombreNorm.includes('belgrano') && nombreNorm.includes('cordoba')) return true;
    if (c.id === 'colon' && nombreNorm.includes('colon')) return true;
    if (c.id === 'independiente' && nombreNorm === 'independiente') return true;
    if (c.id === 'velez' && nombreNorm.includes('velez')) return true;
    return false;
  });
}

async function main() {
  const maxRequests = Number(process.env.MAX_REQUESTS || 68);
  const snapshot = cargarSnapshotExistente();
  const clubes = snapshot.clubes || [];
  let requestsUsadas = 0;
  let agregados = 0;

  console.log(`⚽ Sync incremental 4 Ligas Argentinas (ya tenés ${clubes.length} clubes guardados).`);
  console.log(`   Tope de esta corrida: ${maxRequests} requests.\n`);

  const season = Number(process.env.API_FOOTBALL_SEASON || 2024);

  try {
    for (const liga of LIGAS_OBJETIVO) {
      if (requestsUsadas >= maxRequests) break;

      console.log(`📋 Consultando equipos de ${liga.nombre} (liga ${liga.leagueId}, temp ${season})...`);
      const teams = await apiGet(`/teams?league=${liga.leagueId}&season=${season}`);
      requestsUsadas++;
      await esperar(6_500);

      const pendientes = teams.filter((t) => !yaExisteEnSnapshot(t.team, clubes));
      console.log(`   Total en liga: ${teams.length} | Nuevos por descargar: ${pendientes.length}`);

      for (const item of pendientes) {
        if (requestsUsadas >= maxRequests) {
          console.log(`⏹ Alcanzado el tope de ${maxRequests} requests de esta corrida.`);
          break;
        }

        const team = item.team;
        const nombreNorm = normalizar(team.name);
        const conocido = COLORES_CONOCIDOS[nombreNorm];
        const clubId = conocido?.id || slugify(team.name);
        const hash = hashTexto(clubId);
        const paleta = conocido
          ? { p: conocido.p, s: conocido.s, pat: conocido.pat }
          : PALETAS_CLUB[hash % PALETAS_CLUB.length];
        const cfg = nivelYLimitesCategoria(liga.categoria, hash);

        console.log(`   → [${liga.categoria}] ${team.name} (#${team.id})...`);
        const squadRes = await apiGet(`/players/squads?team=${team.id}`);
        requestsUsadas++;

        const playersApi = squadRes?.[0]?.players || [];
        const plantel = seleccionarPlantelBalanceado(playersApi, clubId, cfg);

        if (plantel.length >= 11) {
          const escudoUrl = await descargarEscudoLocal(clubId, team.logo);
          const masaInicial = plantel.reduce(
            (acc, j) => acc + calcularSalarioEstimado(j.valoracion, j.edad),
            0
          );
          const presupuestoSalarial =
            Math.round((masaInicial + cfg.margenSal) / 1_000) * 1_000;

          const objetivos = ['ASCENSO', 'REDUCIDO', 'MITAD_TABLA', 'PERMANENCIA'];
          const objetivo = objetivos[hash % objetivos.length];

          clubes.push({
            id: clubId,
            apiTeamId: team.id,
            nombre: team.name,
            sigla: generarSigla(team.name),
            colorPrimario: paleta.p,
            colorSecundario: paleta.s,
            patronEscudo: paleta.pat,
            escudoUrl,
            categoria: liga.categoria,
            popularidad: conocido?.pop || cfg.pop,
            capacidadEstadio: Number(item.venue?.capacity) || 12_000,
            presupuestoFichajes: cfg.fichajes,
            presupuestoSalarial,
            objetivo,
            plantel,
          });

          agregados++;
          snapshot.clubes = clubes;
          guardarSnapshot(snapshot);
        } else {
          console.warn(`   ⚠ Plantel incompleto para ${team.name} (${plantel.length} jug.), salteado.`);
        }

        await esperar(6_500);
      }
    }
  } catch (err) {
    if (err instanceof DailyLimitError) {
      console.log(`\n🛑 Límite diario de API-Football alcanzado (100 req/día). Todo lo descargado hasta acá quedó guardado.`);
    } else {
      console.error('❌ Error:', err.message);
    }
  }

  const resumen = {
    PRIMERA: clubes.filter((c) => c.categoria === 'PRIMERA').length,
    B_NACIONAL: clubes.filter((c) => c.categoria === 'B_NACIONAL').length,
    B_METRO: clubes.filter((c) => c.categoria === 'B_METRO').length,
    FEDERAL_A: clubes.filter((c) => c.categoria === 'FEDERAL_A').length,
  };

  console.log(`\n✅ Corrida finalizada: +${agregados} clubes nuevos (${requestsUsadas} requests usadas).`);
  console.log(`📊 Total en apiSnapshot.json: ${clubes.length} clubes`, resumen);
}

main();
