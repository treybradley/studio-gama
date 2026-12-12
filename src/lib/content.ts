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
    capabilitiesCta: "Ver todas nuestras capacidades.",
    contactCta: "Contáctanos",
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
      lamer: "Experiencial",
      kidsuper: "Retail / CX",
      ebay: "Concept / pitch",
      meta: "Creative tech",
      mova: "Producto",
      android: "Marca",
    },
  },
  en: {
    title: "STUDIO GAMA",
    headline: [
      "Full-spectrum creative technology.",
      "Translating experiential concepts into the real world.",
    ],
    support: "Direction through build — digital, physical, spatial.",
    capabilitiesCta: "See our full capabilities.",
    contactCta: "Contact us",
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
      lamer: "Experiential",
      kidsuper: "Retail / CX",
      ebay: "Concept / pitch",
      meta: "Creative tech",
      mova: "Product",
      android: "Brand",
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
