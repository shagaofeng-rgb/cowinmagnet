"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Send } from "lucide-react";
import { getClientTrackingIdentity } from "@/lib/clientTrackingIdentity";
import { getLocaleFromPath, localizeHref } from "@/lib/i18n";
import { getPublicUi } from "@/lib/publicUi";

import { catalogLabels } from "@/lib/interiorLocale";

export type ProductInquiryContext = {
  name: string;
  slug?: string;
  model?: string;
  family?: string;
  selectionFields?: { name: string; label: string; placeholder: string }[];
  applicationFields?: { name: string; label: string; placeholder: string }[];
};

export type EngineeringInquiryPrefill = {
  material: string;
  beltWidth: string;
  installationHeight: string;
  targetMetal: string;
  heightLabel: string;
  targetLabel: string;
};

type QuoteFormProps = {
  compact?: boolean;
  defaultProduct?: string;
  productContext?: ProductInquiryContext;
  prefill?: EngineeringInquiryPrefill;
  variant?: "default" | "home" | "project" | "contact";
};

export function QuoteForm({ compact = false, defaultProduct = "", productContext, prefill, variant = "default" }: QuoteFormProps) {
  const locale = getLocaleFromPath(usePathname());
  const ui = getPublicUi(locale);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "recorded" | "error">("idle");
  const inFlight = useRef(false);
  const previousAttempt = useRef<{ fields: string; key: string } | null>(null);
  const isHomeForm = variant === "home";
  const isProject = variant === "project";
  const isContact = variant === "contact";
  const isInterior = isProject || isContact;
  const labels = catalogLabels[locale];
  const applicationFields = productContext?.applicationFields;
  const applicationInputs = applicationFields?.map(({ name, label, placeholder }) => (
    <label key={name}>{label}<input name={name} placeholder={placeholder} defaultValue={prefill?.[name as keyof EngineeringInquiryPrefill]} maxLength={160} /></label>
  ));
  const selectedProduct = productContext ? (
    <span className="selected-product">
      {productContext.name}
      {productContext.model ? <small>{ui.productModel} <bdi>{productContext.model}</bdi></small> : null}
    </span>
  ) : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    const form = event.currentTarget;
    setStatus("submitting");
    try {
      const payload: Record<string, unknown> = Object.fromEntries(new FormData(form));
      const fields = JSON.stringify(payload);
      if (previousAttempt.current?.fields !== fields) {
        previousAttempt.current = { fields, key: window.crypto.randomUUID() };
      }
      payload.submissionKey = previousAttempt.current.key;
      payload.phone = payload.phone || payload.whatsapp || "";
      payload.productRequirement = payload.productRequirement || payload.requiredProduct || payload.productName || "";
      payload.materialType = payload.material || "";
      payload.applicationIndustry = payload.applicationIndustry || payload.industry || "";
      payload.installationPosition = payload.installationPosition || payload.installation || "";
      payload.selectionDetails = Object.entries(payload)
        .filter(([key, value]) => key.startsWith("selection") && value)
        .map(([key, value]) => `${key.replace(/^selection/, "")}: ${value}`)
        .join(" | ");
      payload.consent = isInterior ? payload.consent : "true";
      payload.sourcePath = window.location.pathname;
      payload.pageUrl = window.location.href;
      payload.sourceLanguage = document.documentElement.lang || window.location.pathname.split("/").filter(Boolean)[0] || "en";
      payload.utm = window.location.search;
      payload.attribution = (window as typeof window & { __cowinAttribution?: unknown }).__cowinAttribution || null;
      const trackingIdentity = getClientTrackingIdentity();
      payload.visitorId = trackingIdentity.visitorId;
      payload.sessionId = trackingIdentity.sessionId;
      const metaEventId = window.__cowinMetaCreateEventId?.("lead") || `lead-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      payload.metaEventId = metaEventId;
      const metaBrowserIds = window.__cowinMetaBrowserIds?.() || { fbp: "", fbc: "" };
      payload.metaFbp = metaBrowserIds.fbp || "";
      payload.metaFbc = metaBrowserIds.fbc || "";

      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => null);

      const tracker = (window as typeof window & { __cowinTrackEvent?: (type: string, extra?: Record<string, unknown>) => void }).__cowinTrackEvent;
      if (response.ok && !result?.duplicate && tracker) {
        tracker("submit_inquiry", { page: window.location.pathname, attribution: payload.attribution });
      }
      if (response.ok) {
        if (!result?.duplicate) {
          window.__cowinMetaTrack?.("Lead", {
            content_name: String(payload.productRequirement || "Website inquiry"),
            content_category: "B2B inquiry"
          }, { eventId: metaEventId, sendServer: false });
        }
        form.reset();
        previousAttempt.current = null;
      }
      setStatus(response.ok ? (result?.deliveryStatus === "sent" ? "success" : "recorded") : "error");
    } catch {
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <form method="post" onSubmit={submit} className={`quote-form ${compact ? "quote-form-compact" : ""} ${isHomeForm ? "quote-form-home" : ""} ${isInterior ? "inner-quote-form" : ""}`}>
      {productContext ? (
        <>
          <input type="hidden" name="productName" value={productContext.name} />
          {productContext.slug ? <input type="hidden" name="productSlug" value={productContext.slug} /> : null}
          <input type="hidden" name="productModel" value={productContext.model || ""} />
          <input type="hidden" name="productFamily" value={productContext.family || ""} />
          <input type="hidden" name="requiredProduct" value={productContext.name} />
        </>
      ) : null}
      <div className="field-grid">
        <label className="form-honeypot" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        {isHomeForm ? (
          <>
            <input type="hidden" name="country" value="Not provided" readOnly />
            <label className="field-wide">
              <span>{ui.name} <span aria-hidden="true">*</span></span>
              <input name="name" autoComplete="name" required placeholder={ui.yourName} />
            </label>
            <label className="field-wide">
              <span>{ui.company} <span aria-hidden="true">*</span></span>
              <input name="company" autoComplete="organization" required placeholder={ui.yourCompany} />
            </label>
            <label>
              <span>{ui.email} <span aria-hidden="true">*</span></span>
              <input name="email" type="email" autoComplete="email" required placeholder="name@company.com" />
            </label>
            <label>
              <span>{ui.phone} <span aria-hidden="true">*</span></span>
              <input name="phone" type="tel" autoComplete="tel" required placeholder="+1 555 000 0000" />
            </label>
            <label className="field-wide">
              <span>{ui.selectProduct} <span aria-hidden="true">*</span></span>
              <select name="requiredProduct" defaultValue={defaultProduct} required>
                <option value="" disabled>{ui.selectProductHint}</option>
                <option value="Suspended Magnets">{ui.suspendedMagnets}</option>
                <option value="Magnetic Pulleys">{ui.magneticPulleys}</option>
                <option value="Drum Magnetic Separators">{ui.drumSeparators}</option>
                <option value="Magnetic Bars & Grates">{ui.barsGrates}</option>
                <option value="Customized Solution">{ui.customizedSolution}</option>
              </select>
            </label>
            <label className="field-wide">
              <span>{ui.project} <span aria-hidden="true">*</span></span>
              <textarea name="message" required placeholder={ui.projectHint} rows={4} />
            </label>
          </>
        ) : isInterior ? (
          <>
            <fieldset><legend>{isProject ? <span className="inner-step-number" aria-hidden>1</span> : null}{labels.contact}</legend><div className="inner-field-grid">
              <label>{ui.name} *<input name="name" required autoComplete="name" placeholder={ui.yourName} /></label>
              <label>{ui.company}<input name="company" autoComplete="organization" placeholder={ui.yourCompany} /></label>
              <label>{ui.email} *<input name="email" type="email" autoComplete="email" required placeholder="name@company.com" /></label>
              <label>{ui.phone} *<input name="phone" type="tel" autoComplete="tel" required placeholder="+1 555 000 0000" /></label>
              {isProject ? <label>{ui.country} *<input name="country" required autoComplete="country-name" placeholder={ui.countryHint} /></label> : null}
            </div></fieldset>
            <fieldset><legend>{isProject ? <span className="inner-step-number" aria-hidden>2</span> : null}{isProject ? labels.application : labels.message}</legend><div className="inner-field-grid">
              {isProject ? <label>{ui.industry}<input name="industry" placeholder={ui.industry} /></label> : null}
              {isProject && !applicationFields ? <label>{ui.material}<input name="material" placeholder={ui.material} defaultValue={prefill?.material} /></label> : null}
              {selectedProduct ? <div className="field-wide selected-product-field">{ui.selectedProduct}{selectedProduct}</div> : (
                <label className="field-wide">{ui.productInterest}
                  <input name="requiredProduct" defaultValue={defaultProduct} placeholder={ui.productInterestHint} />
                </label>
              )}
              {!isProject ? <label className="field-wide">{ui.requirements} *<textarea name="message" required maxLength={3000} rows={4} placeholder={ui.requirementsHint} /></label> : null}
            </div></fieldset>
            {isProject ? <fieldset><legend><span className="inner-step-number" aria-hidden>3</span>{labels.operation}</legend><div className="inner-field-grid">
              {applicationInputs || <>
                <label>{ui.beltWidth}<input name="beltWidth" placeholder="800 mm" defaultValue={prefill?.beltWidth} /></label>
                <label>{ui.installation}<input name="installation" placeholder={ui.installation} /></label>
                {prefill ? <label>{prefill.heightLabel}<input name="installationHeight" defaultValue={prefill.installationHeight} maxLength={160} /></label> : null}
              </>}
              {prefill ? <label>{prefill.targetLabel}<input name="selectionTargetMetal" defaultValue={prefill.targetMetal} maxLength={160} /></label> : null}
              <label className="field-wide">{ui.requirements} *<textarea name="message" required maxLength={3000} rows={4} placeholder={ui.requirementsHint} /></label>
              <label className="field-wide">{ui.attachment}<input name="attachmentNote" placeholder={ui.attachmentHint} /></label>
            </div></fieldset> : null}
            <div className="inner-form-consent"><label><input type="checkbox" name="consent" value="true" required /> <span>{labels.consent} *</span></label><Link href={localizeHref("/privacy-policy", locale)} target="_blank" rel="noopener noreferrer">{ui.privacy}</Link></div>
          </>
        ) : (
          <>
            <label>
              {ui.name}
              <input name="name" required placeholder={ui.yourName} />
            </label>
            <label>
              {ui.email}
              <input name="email" type="email" required placeholder="name@company.com" />
            </label>
            <label>
              {ui.country}
              <input name="country" required placeholder={ui.countryHint} />
            </label>
            <label>
              {ui.phone}
              <input name="phone" required placeholder="+1 555 000 0000" />
            </label>
            {!compact && !productContext && (
              <>
                <label>
                  {ui.industry}
                  <input name="industry" placeholder={ui.industry} />
                </label>
                <label>
                  {ui.material}
                  <input name="material" placeholder={ui.material} />
                </label>
                <label>
                  {ui.beltWidth}
                  <input name="beltWidth" placeholder="800 mm" />
                </label>
                <label>
                  {ui.installation}
                  <input name="installation" placeholder={ui.installation} />
                </label>
              </>
            )}
            {productContext ? (
              <div className="field-wide selected-product-field">
                {ui.selectedProduct}
                {selectedProduct}
              </div>
            ) : (
              <label className="field-wide">
                {ui.productInterest}
                <input name="requiredProduct" defaultValue={defaultProduct} placeholder={ui.productInterestHint} />
              </label>
            )}
            {applicationInputs || productContext?.selectionFields?.map((field) => (
              <label key={field.name}>
                {field.label}
                <input name={field.name} placeholder={field.placeholder} />
              </label>
            ))}
            <label className="field-wide">
              {ui.requirements}
              <textarea name="message" required placeholder={ui.requirementsHint} rows={compact ? 4 : 6} />
            </label>
            {!compact && (
              <label className="field-wide">
                {ui.attachment}
                <input name="attachmentNote" placeholder={ui.attachmentHint} />
              </label>
            )}
          </>
        )}
      </div>
      <button className="btn btn-primary" type="submit" disabled={status === "submitting"}>
        <Send size={17} aria-hidden />
        {status === "submitting" ? ui.sending : ui.submit}
      </button>
      {status === "success" && (
        <p className="form-success" role="status" aria-live="polite">{ui.success}</p>
      )}
      {status === "recorded" && (
        <p className="form-success" role="status" aria-live="polite">{ui.recorded}</p>
      )}
      {status === "error" && (
        <p className="form-error" role="alert">{ui.error}</p>
      )}
    </form>
  );
}
