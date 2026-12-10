import visor from './assets/images/ZonasTrabajo.webp'
import soldaduras from './assets/images/SoldadurasAGT.webp'
import pesapp from './assets/images/PesApp.webp'
import bc from './assets/images/BCcomponentes.webp'
import esau from './assets/images/EsauDonado.webp'
import deviceHub from './assets/images/DeviceHub.png'
import listaCompra from './assets/images/ListaCompra.webp'
import miPlantilla from './assets/images/MiPlantilla.webp'
import checkAgent from './assets/images/CheckAgent.webp'
import publicadorReels from './assets/images/PublicadorReels.webp'

export const projects = [
  {
    name: 'BCcomponentes',
    type: 'Comercio electrónico',
    description: 'Elegir entre muchos productos lleva tiempo. Tienda online con gestión de productos y un asistente de IA que orienta durante la compra.',
    image: bc,
    stack: ['React', 'Java', 'Spring Boot', 'MySQL', 'Spring AI', 'GSAP'],
    live: 'https://b-ccomponentes-front.vercel.app/',
    repo: 'https://github.com/bryancastanosansegundo5/BCcomponentesFront',
  },
  {
    name: 'Visor 3D de viaductos',
    type: 'Visualización interactiva',
    description: 'Entender cómo está construido un viaducto no es intuitivo. Un visor 3D para explorar la estructura de dos viaductos y consultar cada uno de sus elementos.',
    image: visor,
    stack: ['React', 'Three.js', 'Tailwind CSS'],
    live: 'https://zonas-de-trabajo.vercel.app/viaducto3d',
  },
  {
    name: 'PesApp',
    type: 'Aplicación full stack',
    description: 'Llevar los entrenamientos en notas sueltas es incómodo. Aplicación full stack para organizar ejercicios y sesiones, pensada para usarla a diario.',
    image: pesapp,
    stack: ['React', 'Tailwind CSS', 'Java', 'Spring Boot', 'MySQL'],
    live: 'https://pesapp.bryancas.qzz.io/',
    repo: 'https://github.com/bryancastanosansegundo5/PesAppFrontEnd',
  },
  {
    name: 'CheckAgent',
    type: 'Aplicación de escritorio',
    description: 'Los chats de Claude Code y Codex quedan repartidos entre herramientas. Una app que los reúne y te deja seguir conversando con ambos agentes desde una sola ventana.',
    image: checkAgent,
    stack: ['Electron', 'React', 'TypeScript'],
    demo: '/demos/checkagent/index.html',
    repo: 'https://github.com/bryancastanosansegundo5/CheckAgent',
  },
  {
    name: 'Publicador de Reels',
    type: 'Aplicación de escritorio',
    description: 'Publicar a mano el mismo reel en Instagram, TikTok y YouTube es repetitivo. Programa el vídeo en las tres a la vez, arrastrándolo a su día y hora en un calendario.',
    image: publicadorReels,
    stack: ['Electron', 'React', 'TypeScript'],
    demo: '/demos/publicador/index.html',
    repo: 'https://github.com/bryancastanosansegundo5/MultiPublicacionRRSS',
  },
  {
    name: 'Compra',
    type: 'Aplicación full stack',
    description: 'Coordinar la compra entre varias personas acaba en mensajes perdidos. Listas compartidas por tienda o habitación, con precios de supermercado y total por tienda.',
    image: listaCompra,
    stack: ['React', 'GSAP'],
    live: 'https://compra.bryancas.qzz.io/',
    repo: 'https://github.com/bryancastanosansegundo5/lista-compra',
  },
  {
    name: 'MiPlantilla',
    type: 'Aplicación web',
    description: 'Montar un once de fútbol equilibrado es difícil. Sugiere onces según química, presupuesto y una nota propia, con una extensión de navegador para importar tu club.',
    image: miPlantilla,
    stack: ['React', 'Tailwind CSS', 'GSAP'],
    live: 'https://futsite.bryancas.qzz.io/',
  },
  {
    name: 'AGT Soldaduras',
    type: 'Web corporativa',
    description: 'Una empresa industrial necesita una presencia online cuidada. Web corporativa con animaciones que presenta la empresa de forma clara.',
    image: soldaduras,
    stack: ['React', 'Tailwind CSS', 'GSAP'],
    live: 'https://soldadurasagt.vercel.app/',
    repo: 'https://github.com/bryancastanosansegundo5/SoldadurasAGT',
  },
  {
    name: 'Esaú Donado',
    type: 'Portfolio de artista',
    description: 'Un artista visual necesita mostrar su obra a público de distintos idiomas. Portfolio bilingüe con galería de obras y filtros.',
    image: esau,
    stack: ['Astro', 'Tailwind CSS', 'GSAP'],
    live: 'https://esau-donado-artist.vercel.app/',
    repo: 'https://github.com/bryancastanosansegundo5/EsauDonadoArtist',
  },
  {
    name: 'Nexo Device Hub',
    type: 'Aplicación de escritorio',
    description: 'Cada periférico trae su propio software. Prototipo de escritorio que reúne los dispositivos, sus perfiles locales y su estado en un único panel.',
    image: deviceHub,
    stack: ['C#', 'WPF', '.NET'],
  },
]

export const moreProjects = [
  ['Pelotas Saltarinas', 'Experimento de animación', 'https://pelotas-jade.vercel.app'],
  ['CRUD de Usuarios', 'Aplicación PHP', 'https://github.com/bryancastanosansegundo5/CrudPHP'],
  ['Países del Mundo', 'Datos de una API', 'https://paises-teal.vercel.app'],
  ['Colores Hexadecimales', 'Generador de color', 'https://hexa-color.vercel.app'],
  ['Países en JavaScript', 'Buscador', 'https://paises-js.vercel.app'],
  ['Números Primos', 'Herramienta JavaScript', 'https://numeros-primos-psi.vercel.app'],
  ['Mi Portfolio anterior', 'React', 'https://portfolio-beta-seven-28.vercel.app'],
]

export const experience = [
  {
    role: 'Software Developer y Nuevas Tecnologías',
    company: 'Grupo TecoZam',
    period: 'Sep 2025 — Actualidad',
    description: 'Personalización de ERP con VB.NET y SQL Server, integración de APIs REST y automatización de procesos. Desarrollo de soluciones con Node.js, Spring Boot, Astro y JavaScript.',
  },
  {
    role: 'Desarrollador Full Stack',
    company: 'Questión de Imagen Comunicación',
    period: 'May — Ago 2025',
    description: 'Desarrollo web a medida con WordPress, PHP y JavaScript. Gestión de hosting, dominios y DNS; participación en soluciones con Java, Spring Boot y React.',
  },
  {
    role: 'Desarrollador Web',
    company: 'Serbatic S.A.',
    period: 'Mar — Jun 2025',
    description: 'Desarrollo de una tienda online y una aplicación de evaluación de candidatos con React y Spring Boot.',
  },
  {
    role: 'Consultor Tecnológico',
    company: 'Serinza Solution SL',
    period: 'Dic 2023 — Sep 2024',
    description: 'Definición e implementación de soluciones digitales alineadas con objetivos de negocio, incluyendo proyectos con WordPress.',
  },
]

export const earlier = [
  ['Ejército de Tierra', 'Soldado profesional', '2021 — 2023'],
  ['Decathlon España', 'Técnico informático', '2018 — 2021'],
  ['Zener Plus SL', 'Técnico instalador de redes', '2017'],
  ['Serinza Solution SL', 'Desarrollador web', '2017'],
  ['Bits & Company', 'Soporte informático', '2014 — 2017'],
]

export const education = [
  {
    title: 'Inteligencia Artificial y Big Data',
    qualification: 'Curso de Especialización · En curso',
    current: true,
  },
  {
    title: 'Desarrollo de Aplicaciones Web',
    qualification: 'Técnico Superior',
    detail: 'IES Claudio Moyano',
  },
  {
    title: 'Desarrollo de Aplicaciones Multiplataforma',
    qualification: 'Técnico Superior',
    detail: 'IES Claudio Moyano',
  },
  {
    title: 'Sistemas Microinformáticos y Redes',
    qualification: 'Técnico',
    detail: 'IES Claudio Moyano',
  },
]

export const toolGroups = [
  ['Frontend', 'React', 'JavaScript', 'Astro', 'HTML', 'CSS', 'Tailwind CSS'],
  ['Backend y datos', 'Java', 'Spring Boot', 'Node.js', 'PHP', 'SQL Server', 'MySQL', 'APIs REST'],
  ['Herramientas', 'Git', 'Vercel', 'WordPress', 'VB.NET', 'SAP Crystal Reports'],
]
