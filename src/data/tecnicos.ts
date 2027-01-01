export interface TecnicoReal {
  id: string;
  nombre: string;
  fotoUrl: string;
  perfil: string;
}

// Perfiles con mística del fútbol argentino para cada DT real
const PERFILES_CONOCIDOS: Record<string, string> = {
  'alejandro orfila': 'El Chano • Garra uruguaya, intensidad y ascensos en el lomo',
  'alfredo berti': 'El Loco • Campeón del ascenso y fútbol intenso',
  'anibal biggieri': 'El Maestro • Arquitecto de ascensos históricos',
  'fernando quiroz': 'Teté • Experiencia, orden táctico y chapa histórica',
  'gabriel gomez': 'El Comandante • Equipos aguerridos y campañas bravas en la B',
  'gabriel gómez': 'El Comandante • Equipos aguerridos y campañas bravas en la B',
  'ivan delfino': 'El Viejo • Especialista en campañas memorables en la B',
  'iván delfino': 'El Viejo • Especialista en campañas memorables en la B',
  'luis garcia': 'DT moderno • Presión alta y gran ojo con juveniles',
  'luis garcía': 'DT moderno • Presión alta y gran ojo con juveniles',
  'omar de felippe': 'El Soldado • Temple, orden defensivo y chapa de Primera',
  'pablo de muner': 'Fútbol ofensivo • Tenencia, presión alta y apuestas jóvenes',
  'pablo vico': 'El Bigotón • Leyenda eterna del ascenso argentino',
  'pablo vicó': 'El Bigotón • Leyenda eterna del ascenso argentino',
  'ricardo lombardi': 'El Humo Sagrado • Especialista en milagros y salvaciones épicas',
  'ricardo zielinski': 'El Ruso • Equipos durísimos, rocosos y letales de contra',
  'rodolfo de paoli': 'Como DT, un muy buen relator',
  'ruben forestello': 'El Yagui • Garra, orden y conocimiento puro del ascenso',
  'rubén forestello': 'El Yagui • Garra, orden y conocimiento puro del ascenso',
  'sergio rondina': 'El Huevo • Orden táctico y campañas inolvidables',
  'walter otta': 'El Patrón • Referente de la B Nacional y especialista en Reducidos',
};

const imagenesModulos = import.meta.glob<string>(
  '/tecnicos/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  { eager: true, import: 'default' }
);

function extraerNombreArchivo(ruta: string): string {
  const limpio = ruta.split('/').pop() ?? ruta;
  return decodeURIComponent(limpio.replace(/\.[^.]+$/, '')).trim();
}

// Personajes/imágenes especiales que están en /tecnicos pero NO son DTs seleccionables al inicio
const PERSONAJES_NO_DT = new Set(['claudio tapia', 'auto quemado', 'pablo toviggino']);

export const FOTO_CHIQUI_TAPIA: string | undefined = Object.entries(imagenesModulos).find(
  ([ruta]) => extraerNombreArchivo(ruta).toLowerCase() === 'claudio tapia'
)?.[1];

export const FOTO_AUTO_QUEMADO: string | undefined = Object.entries(imagenesModulos).find(
  ([ruta]) => extraerNombreArchivo(ruta).toLowerCase() === 'auto quemado'
)?.[1];

export const FOTO_TOVIGGINO: string | undefined = Object.entries(imagenesModulos).find(
  ([ruta]) => extraerNombreArchivo(ruta).toLowerCase() === 'pablo toviggino'
)?.[1];

export const TECNICOS_REALES: TecnicoReal[] = Object.entries(imagenesModulos)
  .filter(([ruta]) => !PERSONAJES_NO_DT.has(extraerNombreArchivo(ruta).toLowerCase()))
  .map(([ruta, url]) => {
    const nombre = extraerNombreArchivo(ruta);
    const clave = nombre.toLowerCase();
    return {
      id: clave.replace(/\s+/g, '-'),
      nombre,
      fotoUrl: url,
      perfil: PERFILES_CONOCIDOS[clave] ?? 'Director Técnico Oficial (ATFA)',
    };
  })
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
