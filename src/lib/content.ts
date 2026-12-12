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
      "Tecnología creativa de espectro completo.",
      "Traduciendo conceptos experienciales al mundo real.",
    ],
    support: "Dirección hasta el build — digital, físico, espacial.",
    contactCta: "Contáctanos",
    contactRest: "para ver todas nuestras capacidades",
    whatsapp: "WhatsApp",
    deck: "Deck",
    lang: "Idioma",
    menu: "Menú",
    close: "Cerrar",
    capabilities: [
      "Dirección creativa y estrategia",
      "Experiencial y activaciones",
      "Tecnología creativa",
      "Audio inmersivo / espacial",
      "Fabricación, sets y producción",
      "Product development",
    ],
    roles: {
      lamer: "Activación experiencial",
      kidsuper: "Retail / CX",
      ebay: "Pop-up retail",
      meta: "Activación en Cannes",
      mova: "Desarrollo de app",
      android: "Estrategia de marca",
    },
  },
  en: {
    title: "STUDIO GAMA",
    headline: [
      "Full-spectrum creative technology.",
      "Translating experiential concepts into the real world.",
    ],
    support: "Direction through build — digital, physical, spatial.",
    contactCta: "Contact us",
    contactRest: "to see our full capabilities",
    whatsapp: "WhatsApp",
    deck: "Deck",
    lang: "Language",
    menu: "Menu",
    close: "Close",
    capabilities: [
      "Creative direction & strategy",
      "Experiential & activations",
      "Creative technology",
      "Immersive / spatial audio",
      "Fabrication, sets & production",
      "Product development",
    ],
    roles: {
      lamer: "Experiential Activation",
      kidsuper: "Retail / CX",
      ebay: "Retail Pop-up",
      meta: "Cannes Activation",
      mova: "App Development",
      android: "Brand Strategy",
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
  },
  {
    id: "kidsuper",
    name: "KidSuper",
    kind: "image",
    src: "/work/kidsuper.gif",
    poster: "/work/kidsuper.jpg",
  },
  {
    id: "ebay",
    name: "eBay",
    kind: "image",
    src: "/work/ebay.gif",
    poster: "/work/ebay.jpg",
  },
  {
    id: "meta",
    name: "Meta",
    kind: "image",
    src: "/work/meta.jpg",
  },
  {
    id: "mova",
    name: "Mova",
    kind: "video",
    src: "/work/mova.mp4",
  },
  {
    id: "android",
    name: "Android",
    kind: "image",
    src: "/work/android.gif",
    poster: "/work/android.jpg",
  },
];
