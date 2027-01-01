import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function cargarEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const linea of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = linea.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[k]) process.env[k] = v;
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
const TARGET_PLANTEL = 21; // 11 titulares + 10 suplentes en el banco

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function normalizar(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function mapearPosicion(posApi) {
  const p = String(posApi || '').toLowerCase();
  if (p.includes('goal')) return 'ARQ';
  if (p.includes('def')) return 'DEF';
  if (p.includes('mid')) return 'MED';
  return 'DEL';
}

function calcularSalarioBase(valoracion, edad) {
  const base = Math.pow(valoracion / 4.5, 2.8) * 1_200;
  let factorEdad = 1.0;
  if (edad <= 20) factorEdad = 0.72;
  else if (edad <= 24) factorEdad = 0.9;
  else if (edad <= 30) factorEdad = 1.08;
  else factorEdad = 0.95;
  return Math.max(600, Math.round((base * factorEdad) / 100) * 100);
}

async function apiGet(endpoint, intento = 1) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'x-apisports-key': API_KEY },
  });
  if (res.status === 429 && intento <= 3) {
    console.log('   ⏳ Rate limit 429, esperando 15s...');
    await esperar(15_000);
    return apiGet(endpoint, intento + 1);
  }
  const json = await res.json();
  if (json.errors && Object.keys(json.errors).length > 0) {
    const msg = JSON.stringify(json.errors);
    if (msg.includes('rateLimit') && intento <= 3) {
      console.log('   ⏳ Límite por minuto, esperando 15s...');
      await esperar(15_000);
      return apiGet(endpoint, intento + 1);
    }
    throw new Error(`API error: ${msg}`);
  }
  return json.response || [];
}

function guardarSnapshot(snapshot) {
  snapshot.actualizadoEn = new Date().toISOString();
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(snapshot, null, 2), 'utf8');
}

function coincideClub(club, teamApi) {
  const nApi = normalizar(teamApi.name);
  const nClub = normalizar(club.nombre);
  if (nApi === nClub) return true;
  if (club.id === 'river' && nApi.includes('river plate')) return true;
  if (club.id === 'boca' && nApi.includes('boca juniors')) return true;
  if (club.id === 'racing' && nApi === 'racing club') return true;
  if (club.id === 'velez' && nApi.includes('velez')) return true;
  if (club.id === 'talleres' && nApi.includes('talleres') && nApi.includes('cordoba')) return true;
  if (club.id === 'estudiantes' && nApi.includes('estudiantes') && nApi.includes('l p')) return true;
  if (club.id === 'independiente' && nApi === 'independiente') return true;
  if (club.id === 'rosario-central' && nApi.includes('rosario central')) return true;
  if (club.id === 'san-lorenzo' && nApi.includes('san lorenzo')) return true;
  if (club.id === 'huracan' && nApi === 'huracan') return true;
  if (club.id === 'lanus' && nApi === 'lanus') return true;
  if (club.id === 'belgrano' && nApi.includes('belgrano') && nApi.includes('cordoba')) return true;
  if (club.id === 'colon' && nApi.includes('colon')) return true;
  if (club.id === 'san-martin-tuc' && nApi.includes('san martin') && nApi.includes('tuc')) return true;
  if (club.id === 'quilmes' && nApi === 'quilmes') return true;
  if (club.id === 'ferro' && nApi.includes('ferro carril oeste') && !nApi.includes('lp')) return true;
  if (club.id === 'chacarita' && nApi.includes('chacarita')) return true;
  if (club.id === 'nueva-chicago' && nApi.includes('nueva chicago')) return true;
  if (club.id === 'patronato' && nApi.includes('patronato')) return true;
  if (club.id === 'temperley' && nApi.includes('temperley')) return true;
  if (club.id === 'gimnasia-jujuy' && nApi.includes('gimnasia') && nApi.includes('jujuy')) return true;
  if (club.id === 'atlanta' && nApi === 'atlanta') return true;
  if (club.id === 'deportivo-moron' && nApi.includes('moron')) return true;
  if (club.id === 'gimnasia-mza' && nApi.includes('gimnasia') && (nApi.includes('mendoza') || nApi.includes('m '))) return true;
  return false;
}

async function main() {
  const maxRequests = Number(process.env.MAX_REQUESTS || 53);
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  const clubes = snapshot.clubes;
  let requestsUsadas = 0;
  let ampliados = 0;

  // 1. Completar apiTeamId faltantes en los 24 clubes base (solo 2 requests: Liga 128 y 129)
  const sinId = clubes.filter((c) => !c.apiTeamId);
  if (sinId.length > 0 && requestsUsadas + 2 <= maxRequests) {
    console.log(`🔎 Completando apiTeamId para ${sinId.length} clubes base...`);
    for (const leagueId of [128, 129]) {
      const teams = await apiGet(`/teams?league=${leagueId}&season=2024`);
      requestsUsadas++;
      await esperar(6_500);
      for (const c of sinId) {
        if (c.apiTeamId) continue;
        const match = teams.find((t) => coincideClub(c, t.team));
        if (match) {
          c.apiTeamId = match.team.id;
        }
      }
    }
    guardarSnapshot(snapshot);
    console.log(`   Listo: quedan ${clubes.filter((c) => !c.apiTeamId).length} sin apiTeamId.\n`);
  }

  // 2. Ordenar clubes pendientes (<21 jugadores) priorizando Primera -> B Nacional -> B Metro -> Federal A
  const ordenCat = { PRIMERA: 0, B_NACIONAL: 1, B_METRO: 2, FEDERAL_A: 3 };
  const pendientes = clubes
    .filter((c) => c.apiTeamId && c.plantel.length < TARGET_PLANTEL && !c._ampliado21Intentado)
    .sort((a, b) => (ordenCat[a.categoria] ?? 9) - (ordenCat[b.categoria] ?? 9));

  console.log(`⚽ Ampliando planteles a ${TARGET_PLANTEL} jugadores (pendientes: ${pendientes.length}, tope: ${maxRequests} req)...`);

  for (const club of pendientes) {
    if (requestsUsadas >= maxRequests) {
      console.log(`⏹ Alcanzado el tope de ${maxRequests} requests de hoy.`);
      break;
    }

    const faltan = TARGET_PLANTEL - club.plantel.length;
    if (faltan <= 0) continue;

    try {
      const squadRes = await apiGet(`/players/squads?team=${club.apiTeamId}`);
      requestsUsadas++;
      const playersApi = squadRes?.[0]?.players || [];

      const nombresExistentes = new Set(club.plantel.map((j) => normalizar(j.nombre)));
      const promedioClub =
        club.plantel.reduce((acc, j) => acc + j.valoracion, 0) / Math.max(1, club.plantel.length);

      // Cuotas objetivo para 21 jugadores: 2 ARQ, 7 DEF, 7 MED, 5 DEL
      const cuotasObj = { ARQ: 2, DEF: 7, MED: 7, DEL: 5 };
      const conteoActual = { ARQ: 0, DEF: 0, MED: 0, DEL: 0 };
      for (const j of club.plantel) {
        conteoActual[j.posicion] = (conteoActual[j.posicion] || 0) + 1;
      }

      const candidatos = playersApi
        .filter((p) => p.name && !nombresExistentes.has(normalizar(p.name)))
        .map((p, idx) => {
          const posicion = mapearPosicion(p.position);
          const edad = Number(p.age) || 21;
          const h = (String(p.name).length * 17 + idx * 13) % 7;
          // Suplentes / rotación ligeramente por debajo del promedio del plantel
          const valRaw = promedioClub - 0.35 + (h - 3) * 0.08;
          const minCat = club.categoria === 'PRIMERA' ? 6.0 : club.categoria === 'B_NACIONAL' ? 4.8 : 4.4;
          const valoracion = Math.round(Math.max(minCat, Math.min(promedioClub + 0.1, valRaw)) * 10) / 10;
          return {
            id: `${club.id}_ext_${p.id || Date.now() + idx}`,
            nombre: p.name,
            edad,
            posicion,
            valoracion,
            energia: 94,
            semanasLesionado: 0,
            clubId: club.id,
          };
        });

      const nuevos = [];
      const usados = new Set();

      // Primero cubrir puestos que falten para llegar a 2 ARQ, 7 DEF, 7 MED, 5 DEL
      for (const pos of ['DEF', 'MED', 'DEL', 'ARQ']) {
        while (
          nuevos.length < faltan &&
          (conteoActual[pos] || 0) < cuotasObj[pos]
        ) {
          const cand = candidatos.find((x) => x.posicion === pos && !usados.has(x.id));
          if (!cand) break;
          usados.add(cand.id);
          nuevos.push(cand);
          conteoActual[pos] = (conteoActual[pos] || 0) + 1;
        }
      }

      // Completar hasta 21 con cualquier candidato restante
      for (const cand of candidatos) {
        if (nuevos.length >= faltan) break;
        if (usados.has(cand.id)) continue;
        usados.add(cand.id);
        nuevos.push(cand);
      }

      if (nuevos.length > 0) {
        const salarioExtra = nuevos.reduce(
          (acc, j) => acc + calcularSalarioBase(j.valoracion, j.edad),
          0
        );
        club.plantel.push(...nuevos);
        // Ajustamos el tope salarial sumando el sueldo de los jugadores agregados para mantener el mismo Salarial Libre
        club.presupuestoSalarial =
          Math.round((club.presupuestoSalarial + salarioExtra) / 500) * 500;
        ampliados++;
      }

      club._ampliado21Intentado = true;
      guardarSnapshot(snapshot);
      console.log(
        `   ✓ [${club.categoria}] ${club.nombre}: ${club.plantel.length - nuevos.length} -> ${club.plantel.length} jug. (+${nuevos.length}) [${requestsUsadas}/${maxRequests}]`
      );
      await esperar(6_500);
    } catch (err) {
      console.error(`   ⚠ Error en ${club.nombre}: ${err.message}`);
      break;
    }
  }

  const con21 = clubes.filter((c) => c.plantel.length >= 21).length;
  const restantes = clubes.filter((c) => c.plantel.length < 21 && !c._ampliado21Intentado).length;
  console.log(`\n✅ Listo: ${ampliados} clubes ampliados (${requestsUsadas} req). Total con 21 jug: ${con21}/${clubes.length}. Pendientes para próxima corrida: ${restantes}.`);
}

main();
