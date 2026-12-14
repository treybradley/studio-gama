export type Locale = "es" | "en";

export const CONTACT = {
  email: "treyiscreating@gmail.com",
  whatsapp: "https://wa.me/525573744027",
  deckMailto:
    "mailto:treyiscreating@gmail.com?subject=Studio%20Gama%20%E2%80%94%20capabilities%20deck",
} as const;

export const copy = {
  es: {
    title: "Studio Gama",
    headline: [
      "Consultoría y producción de tecnología creativa.",
      "Traduciendo conceptos en experiencias de marca impactantes.",
    ],
    support: "",
    contactCta: "Contáctanos",
    contactRest: "para ver todas nuestras capacidades.",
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
    kinds: {
      lamer: "Activación inmersiva de marca",
      kidsuper: "Retail de moda",
      ebay: "Tienda pop-up",
      meta: "Activación de marca",
      mova: "App de fitness",
      android: "Estrategia de marca",
      replit: "Activación interactiva de marca",
      uber: "Activación interactiva de marca",
      resound: "Listening party inmersiva",
    },
    work: {
      lamer: "Tecnología creativa",
      kidsuper: "Estrategia: experiencia del consumidor",
      ebay: "Dirección creativa",
      meta: "Tecnología creativa",
      mova: "Desarrollo de sitios y apps",
      android: "Dirección creativa, consultoría de tecnología creativa",
      replit: "Consultoría de tecnología creativa",
      uber: "Tecnología creativa",
      resound: "Tecnología creativa",
    },
  },
  en: {
    title: "Studio Gama",
    headline: [
      "Creative technology consulting and production.",
      "Translating concepts into impactful brand experiences.",
    ],
    support: "",
    contactCta: "Contact us",
    contactRest: "to see our full capabilities.",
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
    kinds: {
      lamer: "Immersive Brand Activation",
      kidsuper: "Fashion Retail",
      ebay: "Pop-up Store",
      meta: "Brand Activation",
      mova: "Fitness App",
      android: "Brand Strategy",
      replit: "Interactive Brand Activation",
      uber: "Interactive Brand Activation",
      resound: "Immersive Listening Party",
    },
    work: {
      lamer: "Creative Technology",
      kidsuper: "Strategy: Consumer Experience",
      ebay: "Creative Direction",
      meta: "Creative Technology",
      mova: "Website & App Development",
      android: "Creative Direction, Creative Technology Consulting",
      replit: "Creative Technology Consulting",
      uber: "Creative Technology",
      resound: "Creative Technology",
    },
  },
} as const;

export type WorkId = keyof typeof copy.es.kinds;

export type WorkItem = {
  id: WorkId;
  name: string;
  location: string;
  kind: "video" | "image";
  src: string;
  poster?: string;
};

export const work: WorkItem[] = [
  {
    id: "lamer",
    name: "La Mer",
    location: "Singapore",
    kind: "video",
    src: "/work/la-mer.mp4",
    poster: "/work/la-mer.jpg",
  },
  {
    id: "kidsuper",
    name: "KidSuper",
    location: "NYC",
    kind: "image",
    src: "/work/kidsuper.gif",
  },
  {
    id: "ebay",
    name: "eBay",
    location: "NYC",
    kind: "video",
    src: "/work/ebay.mp4",
    poster: "/work/ebay.jpg",
  },
  {
    id: "meta",
    name: "Meta",
    location: "Cannes",
    kind: "video",
    src: "/work/meta.mp4",
    poster: "/work/meta.jpg",
  },
  {
    id: "mova",
    name: "Mova",
    location: "Tulum",
    kind: "video",
    src: "/work/mova.mp4?v=3",
    poster: "/work/mova.jpg?v=3",
  },
  {
    id: "android",
    name: "Android",
    location: "NYC",
    kind: "image",
    src: "/work/android.gif",
  },
  {
    id: "replit",
    name: "Replit",
    location: "NYC",
    kind: "video",
    src: "/work/vibecon.mp4?v=2",
    poster: "/work/vibecon.jpg?v=2",
  },
  {
    id: "uber",
    name: "Uber",
    location: "Chicago",
    kind: "video",
    src: "/work/uber.mp4",
    poster: "/work/uber.jpg",
  },
  {
    id: "resound",
    name: "reSOUND: Rosalía Lux",
    location: "NYC",
    kind: "image",
    src: "/work/resound-rosalia.webp",
  },
];
