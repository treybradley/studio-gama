export type Locale = "es" | "en";

export const CONTACT = {
  email: "treyiscreating@gmail.com",
  whatsapp: "https://wa.me/19175470606",
  deckMailto:
    "mailto:treyiscreating@gmail.com?subject=Studio%20Gama%20%E2%80%94%20capabilities%20deck",
} as const;

export const copy = {
  es: {
    title: "STUDIO GAMA",
    headline: [
      "Consultoría y producción de tecnología creativa.",
      "Traduciendo conceptos en experiencias de marca impactantes.",
    ],
    support: "Dirección hasta el build — digital, físico, espacial.",
    contactCta: "Contáctanos",
    contactRest: "para ver todas nuestras capacidades",
    whatsapp: "WhatsApp",
    deck: "Deck",
    lang: "Idioma",
    langSwitch: "Cambiar a inglés",
    capabilities: [
      "Dirección Creativa y Estrategia",
      "Producción de Eventos Experienciales",
      "Consultoría de Tecnología Creativa",
      "Audio Inmersivo / Espacial",
      "Desarrollo de Sitios y Apps",
    ],
    roles: {
      lamer: "Activación experiencial",
      kidsuper: "Retail / CX",
      ebay: "Pop-up retail",
      meta: "Activación en Cannes",
      mova: "Desarrollo de app",
      android: "Estrategia de marca",
      vibecon: "Consultoría de tecnología creativa",
      uber: "Activación experiencial",
      resound: "Gráficos de listening party",
    },
  },
  en: {
    title: "STUDIO GAMA",
    headline: [
      "Creative technology consulting and production.",
      "Translating concepts into impactful brand experiences.",
    ],
    support: "Direction through build — digital, physical, spatial.",
    contactCta: "Contact us",
    contactRest: "to see our full capabilities",
    whatsapp: "WhatsApp",
    deck: "Deck",
    lang: "Language",
    langSwitch: "Switch to Spanish",
    capabilities: [
      "Creative Direction & Strategy",
      "Experiential Event Production",
      "Creative Technology Consulting",
      "Immersive / Spatial Audio",
      "Website & App Development",
    ],
    roles: {
      lamer: "Experiential Activation",
      kidsuper: "Retail / CX",
      ebay: "Retail Pop-up",
      meta: "Cannes Activation",
      mova: "App Development",
      android: "Brand Strategy",
      vibecon: "Creative Tech Consulting",
      uber: "Experiential Activation",
      resound: "Listening Party Graphics",
    },
  },
} as const;

export type WorkItem = {
  id: keyof typeof copy.es.roles;
  name: string;
  kind: "video" | "image";
  src: string;
  poster?: string;
};

export const work: WorkItem[] = [
  {
    id: "lamer",
    name: "La Mer",
    kind: "video",
    src: "/work/la-mer.mp4",
    poster: "/work/la-mer.jpg",
  },
  {
    id: "kidsuper",
    name: "KidSuper",
    kind: "image",
    src: "/work/kidsuper.gif",
  },
  {
    id: "ebay",
    name: "eBay",
    kind: "video",
    src: "/work/ebay.mp4",
    poster: "/work/ebay.jpg",
  },
  {
    id: "meta",
    name: "Meta",
    kind: "video",
    src: "/work/meta.mp4",
    poster: "/work/meta.jpg",
  },
  {
    id: "mova",
    name: "Mova",
    kind: "video",
    src: "/work/mova.mp4?v=3",
    poster: "/work/mova.jpg?v=3",
  },
  {
    id: "android",
    name: "Android",
    kind: "image",
    src: "/work/android.gif",
  },
  {
    id: "vibecon",
    name: "Vibecon",
    kind: "video",
    src: "/work/vibecon.mp4?v=2",
    poster: "/work/vibecon.jpg?v=2",
  },
  {
    id: "uber",
    name: "Uber",
    kind: "video",
    src: "/work/uber.mp4",
    poster: "/work/uber.jpg",
  },
  {
    id: "resound",
    name: "reSOUND: Rosalía Lux",
    kind: "image",
    src: "/work/resound-rosalia.webp",
  },
];
