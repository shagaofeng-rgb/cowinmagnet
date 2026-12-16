import type { Locale } from "./i18n";
export const intents = ["ferrous","detect","recover","minerals","review"];
export const guideIds = ["overband","detection","recycling","minerals","engineering"];
export const selectionCopy: Record<Locale,string[]> = {
  en:["Process goal","Remove ferrous metal","Detect metal contamination","Recover non-ferrous metals","Separate magnetic minerals","Help me choose","Material depth (mm)","Throughput (t/h)","Feed condition","Dry","Wet","Selection guide","Compare equipment","Download site survey","What to check first"],
  es:["Objetivo","Retirar metales ferrosos","Detectar contaminación metálica","Recuperar metales no ferrosos","Separar minerales magnéticos","Necesito orientación","Espesor de capa (mm)","Caudal (t/h)","Estado del material","Seco","Húmedo","Guía de selección","Comparar equipos","Descargar ficha de planta","Qué verificar primero"],
  fr:["Objectif","Retirer les métaux ferreux","Détecter les métaux","Récupérer les non-ferreux","Séparer les minéraux magnétiques","Aidez-moi à choisir","Épaisseur du lit (mm)","Débit (t/h)","État du matériau","Sec","Humide","Guide de sélection","Comparer les équipements","Télécharger la fiche","Premiers points à vérifier"],
  ar:["الهدف","إزالة المعادن الحديدية","كشف التلوث المعدني","استرداد المعادن غير الحديدية","فصل المعادن المغناطيسية","أحتاج إلى مساعدة","عمق الطبقة (مم)","الإنتاجية (طن/ساعة)","حالة المادة","جافة","رطبة","دليل الاختيار","مقارنة المعدات","تنزيل نموذج الموقع","ما الذي يجب التحقق منه أولاً"],
  ru:["Задача","Удалить чёрные металлы","Обнаружить металл","Извлечь цветные металлы","Разделить магнитные минералы","Помогите выбрать","Толщина слоя (мм)","Подача (т/ч)","Состояние сырья","Сухое","Влажное","Подбор оборудования","Сравнить оборудование","Скачать опросный лист","Что проверить сначала"],
  pt:["Objetivo","Remover metais ferrosos","Detectar contaminação metálica","Recuperar metais não ferrosos","Separar minerais magnéticos","Preciso de orientação","Altura da camada (mm)","Vazão (t/h)","Estado do material","Seco","Úmido","Guia de seleção","Comparar equipamentos","Baixar ficha técnica do local","O que verificar primeiro"]
};
