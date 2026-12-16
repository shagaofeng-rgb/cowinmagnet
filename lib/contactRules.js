export const inquiryLabels = {
  en: ["Enter an email address or a WhatsApp number.", "Drawing or Photo Link (Optional)", "Processing capacity", "Project stage", "Enter a valid WhatsApp number.", "Enter an HTTPS link."],
  es: ["Indica un correo o un número de WhatsApp.", "Enlace a un plano o una foto (opcional)", "Capacidad de proceso", "Fase del proyecto", "Verifica el número de WhatsApp.", "Indica un enlace HTTPS."],
  fr: ["Indiquez votre e-mail ou votre numéro WhatsApp.", "Lien vers un plan ou une photo (facultatif)", "Débit", "Phase du projet", "Vérifiez le numéro WhatsApp.", "Utilisez un lien HTTPS."],
  pt: ["Informe o e-mail ou o número do WhatsApp.", "Link para desenho ou foto (opcional)", "Capacidade de processamento", "Fase do projeto", "Confira o número do WhatsApp.", "Informe um link HTTPS."],
  ru: ["Укажите электронную почту или номер WhatsApp.", "Ссылка на чертёж или фото (необязательно)", "Производительность", "Стадия проекта", "Проверьте номер WhatsApp.", "Укажите ссылку HTTPS."],
  ar: ["أدخل البريد الإلكتروني أو رقم واتساب.", "رابط الرسم أو الصورة (اختياري)", "الطاقة الإنتاجية", "مرحلة المشروع", "تحقق من رقم واتساب.", "أدخل رابط HTTPS."]
};
export function validPhone(value) {
  return /^\+?[\d ().-]{7,30}$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g,""));
}
export function validDrawingLink(value) {
  if (!/^https:\/\/[^\s\\]+$/i.test(value) || value.length > 1500) return false;
  try {
    const url = new URL(value);
    return !!url.host && !url.username && !url.password;
  } catch { return false; }
}
