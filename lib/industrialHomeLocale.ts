import type { Locale } from "@/lib/i18n";

type HomeCopy = {
  eyebrow: string;
  headline: [string, string, string];
  intro: string;
  explore: string;
  callouts: [string, string, string];
  technology: [string, string];
  techNames: [string, string, string, string];
  techDescriptions: [string, string, string, string];
  equipment: [string, string, string];
  equipmentNames: [string, string, string, string, string];
  industries: string;
  industryNames: [string, string, string, string];
  industryAction: string;
  engineering: [string, string, string];
  illustration: string;
  pauseDemo: string;
  resumeDemo: string;
  selector: string;
  material: string;
  beltWidth: string;
  height: string;
  target: string;
  unknown: string;
  materialOptions: [string, string, string, string, string];
  targetOptions: [string, string, string];
  selectorAction: string;
  selectorNote: string;
  contact: [string, string];
  inlineQuote: string;
  video: string;
};

const copy: Record<Locale, HomeCopy> = {
  en: {
    eyebrow: "Industrial magnetic solutions",
    headline: ["Magnetic separators", "& metal detectors", "for bulk handling"],
    intro: "What moves on your conveyor? Tell us the material, bed depth and target metal. We’ll review the space and belt width with you.",
    explore: "Find the Right Equipment",
    callouts: ["Permanent magnet core", "Self-cleaning belt", "Ferrous removal"],
    technology: ["The science of separation", "Magnetic separation and metal detection help remove unwanted metals and recover valuable materials."],
    techNames: ["Magnetic separation", "Magnetic drum separation", "Metal detection", "Eddy current separation"],
    techDescriptions: ["A magnetic field captures iron and steel from the moving stream.", "A rotating drum separates magnetic material into its own discharge stream.", "A detector identifies metal. Any rejection system is selected separately.", "A rotating magnetic field separates conductive non-ferrous metals such as aluminum."],
    equipment: ["Equipment built for your application", "Magnetic separation and metal detection equipment for different materials, belt widths and installation conditions.", "View All Products"],
    equipmentNames: ["Permanent Overband Magnetic Separator", "Dry Drum Magnetic Separator", "Magnetic Head Pulley", "Magnetic Trap Filter", "DLS Metal Detector"],
    industries: "Solutions for real industries",
    industryNames: ["Mining & Minerals", "Recycling", "Cement & Aggregates", "Food & Grain"],
    industryAction: "View industry application",
    engineering: ["Engineering & OEM/ODM", "We help review equipment selection and OEM/ODM requirements, coordinate suppliers, and follow up on inspection, shipping and installation support.", "Learn More"],
    illustration: "Principle illustration",
    pauseDemo: "Pause the separation animation",
    resumeDemo: "Resume the separation animation",
    selector: "Equipment selection",
    material: "Material",
    beltWidth: "Belt width (mm)",
    height: "Installation height (mm)",
    target: "Target metal",
    unknown: "Not sure",
    materialOptions: ["Ore or aggregate", "Mixed recyclables", "Cement or clinker", "Food or grain", "Other bulk material"],
    targetOptions: ["Ferrous metal (iron or steel)", "Non-ferrous metal (e.g. aluminum)", "Mixed metal"],
    selectorAction: "Request Selection Support",
    selectorNote: "Share what you know. We’ll review the application with you.",
    contact: ["Let’s find the right solution.", "Tell us about your material, process and requirements. Our team will help you review the right configuration."],
    inlineQuote: "Send a project inquiry",
    video: "Watch equipment in operation"
  },
  es: {
    eyebrow: "Soluciones magnéticas industriales",
    headline: ["Separadores magnéticos", "y detectores de metales", "para graneles"],
    intro: "Indique el material, el espesor de la capa y el metal que quiere retirar. Revisaremos el ancho de banda y el espacio disponible.",
    explore: "Elegir equipo",
    callouts: ["Núcleo de imán permanente", "Banda autolimpiante", "Retirada de metales ferrosos"],
    technology: ["La ciencia de la separación", "La separación magnética y la detección de metales ayudan a retirar metales no deseados y recuperar materiales de valor."],
    techNames: ["Separación magnética", "Separación por tambor magnético", "Detección de metales", "Separación por corrientes de Foucault"],
    techDescriptions: ["Un campo magnético captura hierro y acero del flujo de material.", "Un tambor giratorio dirige el material magnético a una salida separada.", "El detector identifica el metal. El sistema de rechazo se selecciona aparte.", "Un campo magnético giratorio separa metales no ferrosos conductores, como el aluminio."],
    equipment: ["Equipos para su aplicación", "Equipos de separación magnética y detección de metales para distintos materiales, anchos de cinta y condiciones de instalación.", "Ver todos los productos"],
    equipmentNames: ["Separador magnético permanente sobre cinta", "Separador magnético de tambor en seco", "Polea magnética de cabeza", "Filtro con trampa magnética", "Detector de metales DLS"],
    industries: "Soluciones para industrias reales",
    industryNames: ["Minería y minerales", "Reciclaje", "Cemento y áridos", "Alimentos y cereales"],
    industryAction: "Ver la aplicación industrial",
    engineering: ["Ingeniería y OEM/ODM", "Ayudamos a seleccionar equipos y revisar requisitos OEM/ODM, coordinamos proveedores y damos seguimiento a la inspección, el envío y la asistencia para la instalación.", "Más información"],
    illustration: "Esquema de funcionamiento",
    pauseDemo: "Pausar la animación de separación",
    resumeDemo: "Reanudar la animación de separación",
    selector: "Selección de equipos",
    material: "Material",
    beltWidth: "Ancho de cinta (mm)",
    height: "Altura de instalación (mm)",
    target: "Metal objetivo",
    unknown: "Por determinar",
    materialOptions: ["Mineral o árido", "Reciclables mezclados", "Cemento o clínker", "Alimentos o cereales", "Otro material a granel"],
    targetOptions: ["Metal ferroso (hierro o acero)", "Metal no ferroso (p. ej., aluminio)", "Mezcla de metales"],
    selectorAction: "Solicitar ayuda para la selección",
    selectorNote: "Indique los datos que conozca. Revisaremos su aplicación con usted.",
    contact: ["Encontremos la solución adecuada.", "Cuéntenos qué materiales y procesos utiliza y qué necesita. Nuestro equipo le ayudará a revisar la configuración."],
    inlineQuote: "Enviar una consulta de proyecto",
    video: "Ver los equipos en funcionamiento"
  },
  ru: {
    eyebrow: "Промышленные магнитные решения",
    headline: ["Магнитные сепараторы", "и металлодетекторы", "для сыпучих материалов"],
    intro: "Укажите материал, толщину слоя и вид металла. Мы проверим ширину ленты и доступное место для монтажа.",
    explore: "Подобрать оборудование",
    callouts: ["Сердечник из постоянных магнитов", "Самоочищающаяся лента", "Удаление ферромагнитных примесей"],
    technology: ["Наука разделения", "Магнитная сепарация и обнаружение металлов помогают удалять нежелательные включения и извлекать ценные материалы."],
    techNames: ["Магнитная сепарация", "Барабанная магнитная сепарация", "Обнаружение металлов", "Вихретоковая сепарация"],
    techDescriptions: ["Магнитное поле улавливает железо и сталь из потока материала.", "Вращающийся барабан направляет магнитный материал к отдельному выходу.", "Детектор обнаруживает металл. Систему удаления подбирают отдельно.", "Вращающееся магнитное поле отделяет проводящие цветные металлы, например алюминий."],
    equipment: ["Оборудование под вашу задачу", "Оборудование для магнитной сепарации и обнаружения металлов под разные материалы, ширины лент и условия монтажа.", "Все продукты"],
    equipmentNames: ["Подвесной железоотделитель на постоянных магнитах", "Сухой барабанный сепаратор", "Головной магнитный шкив", "Магнитный фильтр-ловушка", "Металлодетектор DLS"],
    industries: "Решения для промышленности",
    industryNames: ["Добыча и обогащение", "Переработка отходов", "Цемент и заполнители", "Пища и зерно"],
    industryAction: "Подробнее о применении",
    engineering: ["Инжиниринг и OEM/ODM", "Помогаем подобрать оборудование и согласовать требования OEM/ODM, координируем поставщиков, инспекцию, отгрузку и поддержку при монтаже.", "Подробнее"],
    illustration: "Схема принципа работы",
    pauseDemo: "Приостановить анимацию сепарации",
    resumeDemo: "Продолжить анимацию сепарации",
    selector: "Подбор оборудования",
    material: "Материал",
    beltWidth: "Ширина ленты (мм)",
    height: "Высота монтажа (мм)",
    target: "Целевой металл",
    unknown: "Пока неизвестно",
    materialOptions: ["Руда или заполнитель", "Смешанное вторсырьё", "Цемент или клинкер", "Пищевые продукты или зерно", "Другой сыпучий материал"],
    targetOptions: ["Чёрный металл (железо или сталь)", "Цветной металл (например алюминий)", "Смесь металлов"],
    selectorAction: "Запросить помощь в подборе",
    selectorNote: "Укажите известные данные. Мы обсудим вашу задачу.",
    contact: ["Подберём подходящее решение.", "Расскажите о материале, процессе и требованиях. Мы поможем оценить конфигурацию."],
    inlineQuote: "Отправить запрос по проекту",
    video: "Посмотреть оборудование в работе"
  },
  ar: {
    eyebrow: "حلول مغناطيسية صناعية",
    headline: ["فواصل مغناطيسية", "وكاشفات معادن", "للمواد السائبة"],
    intro: "أخبرنا بنوع المادة وعمق الطبقة والمعدن المستهدف. سنراجع معك عرض الحزام ومساحة التركيب.",
    explore: "اختر المعدات",
    callouts: ["قلب مغناطيسي دائم", "حزام ذاتي التنظيف", "إزالة المعادن الحديدية"],
    technology: ["علم الفصل المغناطيسي", "يساعد الفصل المغناطيسي وكشف المعادن في إزالة المعادن غير المرغوب فيها واسترجاع المواد ذات القيمة."],
    techNames: ["الفصل المغناطيسي", "الفصل بأسطوانة مغناطيسية", "كشف المعادن", "الفصل بالتيارات الدوامية"],
    techDescriptions: ["يجذب المجال المغناطيسي الحديد والفولاذ من تدفق المواد.", "توجّه الأسطوانة الدوارة المواد المغناطيسية إلى مخرج منفصل.", "يرصد الكاشف وجود المعدن، ويُختار نظام الاستبعاد بصورة مستقلة.", "يفصل المجال المغناطيسي الدوار المعادن غير الحديدية الموصلة مثل الألومنيوم."],
    equipment: ["معدات تناسب تطبيقك", "معدات فصل مغناطيسي وكشف معادن تناسب مختلف المواد وعروض السيور وظروف التركيب.", "عرض جميع المنتجات"],
    equipmentNames: ["فاصل مغناطيسي دائم معلّق فوق السير الناقل", "فاصل مغناطيسي بأسطوانة جافة", "بكرة رأسية مغناطيسية للناقل", "مرشح بمصيدة مغناطيسية", "كاشف معادن DLS"],
    industries: "حلول لقطاعات صناعية",
    industryNames: ["التعدين والمعادن", "إعادة التدوير", "الأسمنت والركام", "الأغذية والحبوب"],
    industryAction: "عرض التطبيق الصناعي",
    engineering: ["الهندسة وخدمات OEM/ODM", "نساعد في اختيار المعدات ومراجعة متطلبات OEM/ODM وتنسيق الموردين ومتابعة الفحص والشحن ودعم التركيب.", "اعرف المزيد"],
    illustration: "رسم توضيحي لمبدأ العمل",
    pauseDemo: "إيقاف حركة عرض الفصل مؤقتًا",
    resumeDemo: "استئناف حركة عرض الفصل",
    selector: "اختيار المعدات",
    material: "المادة",
    beltWidth: "عرض السير (مم)",
    height: "ارتفاع التركيب (مم)",
    target: "المعدن المستهدف",
    unknown: "غير محدد",
    materialOptions: ["خام أو ركام", "مواد مختلطة قابلة لإعادة التدوير", "أسمنت أو كلنكر", "أغذية أو حبوب", "مواد سائبة أخرى"],
    targetOptions: ["معدن حديدي (حديد أو فولاذ)", "معدن غير حديدي (مثل الألومنيوم)", "معادن مختلطة"],
    selectorAction: "اطلب المساعدة في الاختيار",
    selectorNote: "أرسل البيانات المتوفرة لديك لمراجعة التطبيق معك.",
    contact: ["لنجد الحل المناسب.", "أخبرنا عن المادة والعملية والمتطلبات. سنساعدك في مراجعة التهيئة المناسبة."],
    inlineQuote: "إرسال استفسار عن مشروع",
    video: "شاهد المعدات أثناء التشغيل"
  },
  fr: {
    eyebrow: "Solutions magnétiques industrielles",
    headline: ["Séparateurs magnétiques", "et détecteurs de métaux", "pour le vrac"],
    intro: "Indiquez la matière, l’épaisseur du lit et le métal recherché. Nous examinerons la largeur de bande et l’espace disponible.",
    explore: "Choisir un équipement",
    callouts: ["Noyau à aimants permanents", "Bande autonettoyante", "Retrait des métaux ferreux"],
    technology: ["La science de la séparation", "La séparation magnétique et la détection des métaux aident à retirer les métaux indésirables et à récupérer les matières valorisables."],
    techNames: ["Séparation magnétique", "Séparation par tambour magnétique", "Détection des métaux", "Séparation par courants de Foucault"],
    techDescriptions: ["Un champ magnétique capte le fer et l’acier dans le flux de matières.", "Un tambour rotatif dirige les matières magnétiques vers une sortie séparée.", "Un détecteur repère le métal. Le système de rejet est choisi séparément.", "Un champ magnétique tournant sépare les métaux non ferreux conducteurs, comme l’aluminium."],
    equipment: ["Des équipements pour votre application", "Des équipements de séparation magnétique et de détection des métaux adaptés à différents matériaux, largeurs de bande et sites.", "Voir tous les produits"],
    equipmentNames: ["Séparateur magnétique overband à aimant permanent", "Séparateur magnétique à tambour à sec", "Poulie magnétique de tête", "Filtre à piège magnétique", "Détecteur de métaux DLS"],
    industries: "Des solutions pour les industries",
    industryNames: ["Mines et minerais", "Recyclage", "Ciment et granulats", "Agroalimentaire et céréales"],
    industryAction: "Voir l’application industrielle",
    engineering: ["Ingénierie et OEM/ODM", "Nous aidons à choisir les équipements, à définir les besoins OEM/ODM et à coordonner les fournisseurs, les inspections, l’expédition et l’assistance à l’installation.", "En savoir plus"],
    illustration: "Schéma de principe",
    pauseDemo: "Mettre en pause l’animation de séparation",
    resumeDemo: "Reprendre l’animation de séparation",
    selector: "Sélection des équipements",
    material: "Matériau",
    beltWidth: "Largeur de bande (mm)",
    height: "Hauteur d’installation (mm)",
    target: "Métal recherché",
    unknown: "À déterminer",
    materialOptions: ["Minerai ou granulats", "Matières recyclables mélangées", "Ciment ou clinker", "Aliments ou céréales", "Autre matière en vrac"],
    targetOptions: ["Métal ferreux (fer ou acier)", "Métal non ferreux (p. ex. aluminium)", "Mélange de métaux"],
    selectorAction: "Demander une aide à la sélection",
    selectorNote: "Indiquez les données disponibles. Nous examinerons l’application avec vous.",
    contact: ["Trouvons la solution adaptée.", "Décrivez vos matériaux, votre procédé et vos exigences. Notre équipe vous aidera à étudier la configuration."],
    inlineQuote: "Envoyer une demande de projet",
    video: "Voir les équipements en fonctionnement"
  },
  pt: {
    eyebrow: "Soluções magnéticas industriais",
    headline: ["Separadores magnéticos", "e detectores de metais", "para granéis"],
    intro: "Informe o material, a altura da camada e o metal desejado. Vamos verificar a largura da correia e o espaço de instalação.",
    explore: "Escolher equipamento",
    callouts: ["Núcleo de ímã permanente", "Correia autolimpante", "Remoção de ferrosos"],
    technology: ["A ciência da separação", "A separação magnética e a detecção de metais ajudam a retirar metais indesejados e a recuperar materiais de valor."],
    techNames: ["Separação magnética", "Separação por tambor magnético", "Detecção de metais", "Separação por correntes de Foucault"],
    techDescriptions: ["Um campo magnético captura ferro e aço no fluxo de material.", "Um tambor rotativo direciona o material magnético a uma saída separada.", "O detector identifica metais. O sistema de rejeição é selecionado separadamente.", "Um campo magnético rotativo separa metais não ferrosos condutores, como o alumínio."],
    equipment: ["Equipamentos para sua aplicação", "Equipamentos de separação magnética e detecção de metais para diferentes materiais, larguras de correia e condições de instalação.", "Ver todos os produtos"],
    equipmentNames: ["Separador magnético suspenso de ímã permanente", "Separador magnético de tambor a seco", "Polia magnética de cabeça", "Filtro com armadilha magnética", "Detector de metais DLS"],
    industries: "Soluções para indústrias reais",
    industryNames: ["Mineração e minerais", "Reciclagem", "Cimento e agregados", "Alimentos e grãos"],
    industryAction: "Ver aplicação industrial",
    engineering: ["Engenharia e OEM/ODM", "Ajudamos a escolher equipamentos, revisar requisitos OEM/ODM, coordenar fornecedores e acompanhar inspeção, expedição e suporte à instalação.", "Saiba mais"],
    illustration: "Esquema de funcionamento",
    pauseDemo: "Pausar a animação de separação",
    resumeDemo: "Retomar a animação de separação",
    selector: "Seleção de equipamentos",
    material: "Material",
    beltWidth: "Largura da correia (mm)",
    height: "Altura de instalação (mm)",
    target: "Metal de interesse",
    unknown: "A definir",
    materialOptions: ["Minério ou agregado", "Recicláveis misturados", "Cimento ou clínquer", "Alimentos ou grãos", "Outro material a granel"],
    targetOptions: ["Metal ferroso (ferro ou aço)", "Metal não ferroso (ex. alumínio)", "Metais misturados"],
    selectorAction: "Solicitar ajuda na seleção",
    selectorNote: "Informe os dados disponíveis. Avaliaremos a aplicação com você.",
    contact: ["Vamos encontrar a solução certa.", "Conte sobre seu material, processo e requisitos. Nossa equipe ajudará a avaliar a configuração."],
    inlineQuote: "Enviar uma consulta de projeto",
    video: "Veja os equipamentos em operação"
  }
};

export function getIndustrialHomeCopy(locale: Locale) {
  return copy[locale];
}

export const industrialTechnologyLabels: Record<Locale, string> = {
  en: "Technology", es: "Tecnología", ru: "Технологии", ar: "التقنيات", fr: "Technologies", pt: "Tecnologia"
};
