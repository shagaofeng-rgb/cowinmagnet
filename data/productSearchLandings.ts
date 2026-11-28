import { productSearchLandingSlugs as slugs } from "@/data/productSearchLandingSlugs";
import type { Locale } from "@/lib/i18n";

type MarketLocale = "en" | "es";
type SelectionField = { name: string; label: string; placeholder: string };
type Landing = {
  name: string;
  shortName: string;
  title: string;
  summary: string;
  uses: string[];
  conditions: string[];
  fieldGroup: "conveyor" | "slurry";
};

const copy: Record<MarketLocale, Record<string, Landing>> = {
  en: {
    [slugs.permanentOverband]: {
      name: "RCYD Self-Cleaning Permanent Overband Separator",
      shortName: "RCYD permanent overband",
      title: "RCYD Self-Cleaning Permanent Overband Magnetic Separator",
      summary: "Remove stray iron and steel from a recycling or bulk-material conveyor with an overhead permanent magnet and a separate discharge belt.",
      uses: [
        "In a solid-waste or scrap sorting line, remove ferrous material before it reaches sorting equipment or an eddy current separator.",
        "On an aggregate, ore or other bulk-solids conveyor, capture stray iron upstream of a crusher, screen or transfer point."
      ],
      conditions: [
        "Send belt width, belt speed, material depth, and the gap from the magnet face to the belt. Describe the largest stray iron pieces and how often they enter the feed.",
        "Show the discharge side, chute or collection space and available service clearance. The self-cleaning belt needs a safe place to discharge captured steel."
      ],
      fieldGroup: "conveyor"
    },
    [slugs.electromagneticPlate]: {
      name: "RCDB Suspended Electromagnetic Plate Separator",
      shortName: "RCDB electromagnetic plate",
      title: "RCDB Suspended Electromagnetic Plate Separator for Conveyors",
      summary: "Capture stray iron and steel above a bulk-material conveyor with a self-cooling electromagnetic plate. Plan manual cleaning access when specifying the installation.",
      uses: [
        "Evaluate it upstream of a crusher, screen or transfer point on a bulk-solids belt where routine stops can be planned to remove captured metal.",
        "If the line needs continuous discharge, ask for a comparison with a self-cleaning separator. The RCDB is a manually cleaned plate."
      ],
      conditions: [
        "Send belt width, belt speed, material depth and the gap from the plate face to the belt.",
        "Include site power, operating hours, the largest likely piece of stray iron, and the space for safe cleaning and maintenance."
      ],
      fieldGroup: "conveyor"
    },
    [slugs.wetDrum]: {
      name: "Wet Drum Magnetic Separator",
      shortName: "Wet drum separator",
      title: "Wet Drum Magnetic Separator for Mineral Processing",
      summary: "Recover strongly magnetic minerals from a slurry stream. Use the feed conditions and required concentrate or recovery stage to select a wet drum configuration.",
      uses: [
        "Review the drum for a magnetite recovery or concentrate-cleaning stage in a wet mineral processing circuit.",
        "A low-intensity magnetic separator (LIMS) may suit strongly magnetic minerals. Tell us the target mineral and required separation before selecting the magnetic circuit."
      ],
      conditions: [
        "Send the mineral, slurry flow, solids content by weight and particle size. State the target concentrate grade or recovery if known.",
        "Include available height for the slurry feed and outlets. For a replacement unit, include its model and existing drum speed if known."
      ],
      fieldGroup: "slurry"
    }
  },
  es: {
    [slugs.permanentOverband]: {
      name: "Separador magnético permanente autolimpiante RCYD",
      shortName: "Separador permanente RCYD",
      title: "Separador magnético permanente sobre cinta RCYD autolimpiante",
      summary: "Retira piezas de hierro y acero de una cinta de reciclaje o de materiales a granel mediante un imán permanente suspendido y una banda de descarga independiente.",
      uses: [
        "En una línea de clasificación de residuos o chatarra, retira los metales ferrosos antes de que lleguen al equipo de clasificación o al separador por corrientes de Foucault.",
        "En cintas de áridos, minerales u otros sólidos a granel, captura el hierro antes de una trituradora, una criba o un punto de transferencia."
      ],
      conditions: [
        "Indique el ancho y la velocidad de la cinta, el espesor de la capa de material y la distancia entre la cara del imán y la cinta. Describa el tamaño y la frecuencia de las piezas de hierro.",
        "Indique el lado de descarga, el espacio para recoger el metal y el acceso de mantenimiento. La banda autolimpiante necesita una zona de descarga segura."
      ],
      fieldGroup: "conveyor"
    },
    [slugs.electromagneticPlate]: {
      name: "Separador electromagnético de placa suspendida RCDB",
      shortName: "Placa electromagnética RCDB",
      title: "Separador electromagnético de placa RCDB para cintas",
      summary: "Captura piezas de hierro y acero por encima de una cinta de materiales a granel mediante una placa electromagnética autorrefrigerada. Prevea acceso para la limpieza manual.",
      uses: [
        "Valore su instalación antes de una trituradora, criba o punto de transferencia si es posible programar paradas para retirar el metal capturado.",
        "Si la línea requiere descarga continua, pida una comparación con un separador autolimpiante. La placa RCDB se limpia manualmente."
      ],
      conditions: [
        "Indique el ancho y la velocidad de la cinta, el espesor de la capa y la distancia desde la cara de la placa hasta la cinta.",
        "Incluya la alimentación eléctrica, las horas de funcionamiento, el tamaño máximo de las piezas de hierro y el espacio para la limpieza y el mantenimiento."
      ],
      fieldGroup: "conveyor"
    },
    [slugs.wetDrum]: {
      name: "Separador magnético de tambor en vía húmeda",
      shortName: "Tambor magnético en vía húmeda",
      title: "Separador magnético de tambor en vía húmeda para minerales",
      summary: "Recupera minerales fuertemente magnéticos de una pulpa. La selección del tambor depende de la alimentación y de la etapa de recuperación o limpieza del concentrado.",
      uses: [
        "Valore el tambor para recuperar magnetita o limpiar un concentrado en un circuito de tratamiento de minerales en vía húmeda.",
        "La separación magnética de baja intensidad (LIMS) puede ser adecuada para minerales fuertemente magnéticos. Indique qué mineral desea separar y el objetivo del proceso."
      ],
      conditions: [
        "Indique el mineral, el caudal de pulpa, el porcentaje de sólidos en masa y la granulometría. Si los conoce, añada la ley del concentrado o la recuperación objetivo.",
        "Indique la altura disponible para la alimentación de pulpa y las salidas. Si se trata de una sustitución, añada el modelo y la velocidad del tambor actual, si los conoce."
      ],
      fieldGroup: "slurry"
    }
  }
};

const fields: Record<MarketLocale, Record<Landing["fieldGroup"], SelectionField[]>> = {
  en: {
    conveyor: [
      { name: "material", label: "Material", placeholder: "Crushed aggregate, mixed recyclables, etc." },
      { name: "beltWidth", label: "Belt width", placeholder: "e.g. 800 mm or 32 in" },
      { name: "beltSpeed", label: "Belt speed", placeholder: "e.g. 1.5 m/s or 300 ft/min" },
      { name: "installationHeight", label: "Suspension height (magnet face to belt)", placeholder: "e.g. 250 mm or 10 in" }
    ],
    slurry: [
      { name: "material", label: "Mineral / slurry", placeholder: "Magnetite, mixed iron ore, etc." },
      { name: "slurryFlow", label: "Slurry flow rate", placeholder: "e.g. 40 m³/h or 175 US gpm" },
      { name: "solidsContent", label: "Solids content by weight", placeholder: "e.g. 30%" },
      { name: "particleSize", label: "Feed particle size", placeholder: "e.g. 0–2 mm" },
      { name: "installationHeight", label: "Available height for feed and outlets", placeholder: "e.g. 1.2 m or 4 ft" },
      { name: "drumSpeed", label: "Current drum speed (for replacement)", placeholder: "e.g. 20 rpm" }
    ]
  },
  es: {
    conveyor: [
      { name: "material", label: "Material", placeholder: "Árido triturado, residuos mezclados, etc." },
      { name: "beltWidth", label: "Ancho de la cinta", placeholder: "p. ej., 800 mm" },
      { name: "beltSpeed", label: "Velocidad de la cinta", placeholder: "p. ej., 1,5 m/s" },
      { name: "installationHeight", label: "Altura de suspensión (cara del imán a la cinta)", placeholder: "p. ej., 250 mm" }
    ],
    slurry: [
      { name: "material", label: "Mineral o tipo de pulpa", placeholder: "Magnetita, mineral de hierro mixto, etc." },
      { name: "slurryFlow", label: "Caudal de pulpa", placeholder: "p. ej., 40 m³/h" },
      { name: "solidsContent", label: "Contenido de sólidos en masa", placeholder: "p. ej., 30 %" },
      { name: "particleSize", label: "Granulometría de la alimentación", placeholder: "p. ej., 0–2 mm" },
      { name: "installationHeight", label: "Altura disponible para la alimentación y las salidas", placeholder: "p. ej., 1,2 m" },
      { name: "drumSpeed", label: "Velocidad del tambor actual (si se sustituye)", placeholder: "p. ej., 20 rpm" }
    ]
  }
};

const labels = {
  en: {
    uses: "Where to use it",
    conditions: "What to send for selection",
    specs: "Published series and project specifications",
    specsNote: "We confirm dimensions and operating limits for the selected model and your site conditions with the quote.",
    quote: "Request a quote for",
    quoteShort: "Request a quote"
  },
  es: {
    uses: "Dónde utilizarlo",
    conditions: "Datos para seleccionar el equipo",
    specs: "Series publicadas y especificaciones del proyecto",
    specsNote: "Confirmamos con el presupuesto las dimensiones y los límites de funcionamiento del modelo según las condiciones de su instalación.",
    quote: "Solicitar presupuesto para",
    quoteShort: "Solicitar presupuesto"
  }
};

export function getProductSearchLanding(slug: string, locale: Locale) {
  if (locale !== "en" && locale !== "es") return undefined;
  const landing = copy[locale][slug];
  return landing && { ...landing, labels: labels[locale], applicationFields: fields[locale][landing.fieldGroup] };
}

const entryProducts: Record<string, string> = {
  "/industries/recycling": slugs.permanentOverband,
  "/blog/electromagnetic-separator-selection-criteria-for-industrial-applications": slugs.electromagneticPlate,
  "/blog/low-intensity-magnetic-separator-selection-and-application-for-industrial-processes": slugs.wetDrum
};

export function getProductSearchEntry(path: string, locale: Locale) {
  const slug = entryProducts[path];
  const landing = slug ? getProductSearchLanding(slug, locale) : undefined;
  return landing && { slug, landing };
}
