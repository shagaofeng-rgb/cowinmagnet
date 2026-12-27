
import { technicalRecords } from "@/lib/technicalRecords";
import Image from "next/image";
import { SelectionEvidence } from "@/components/SelectionEvidence";
import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle, Settings2, Workflow, ClipboardList } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { QuoteForm } from "@/components/QuoteForm";
import { MetaProductView } from "@/components/MetaProductView";
import { equipmentCutout } from "@/lib/industrialEquipment";
import { ProductImageViewer } from "@/components/ProductImageViewer";
import { ProductDetailSectionTabs } from "@/components/ProductDetailPanels";
import { products, type Product } from "@/data/products";
import { getProductSearchLanding } from "@/data/productSearchLandings";
import { site } from "@/data/site";
import { getProductDetailProfile, getProductDisplayName, getProductFamily, productSeoDescription, productSeoTitle } from "@/data/productDetailProfiles";
import { cleanProductSpecs, getProductInquiryModel } from "@/lib/productDisplay";
import { productCategoryPages } from "@/lib/productCategories";
import { absoluteUrl, breadcrumbSchema, faqSchema } from "@/lib/seo";
import { localizeHref, type Locale } from "@/lib/i18n";
import { getDictionary } from "@/lib/i18n";
import { getPublicUi } from "@/lib/publicUi";
import { getLocalizedProductSummary } from "@/lib/productLocale";
import { getLocalizedProductTitle } from "@/lib/productLocalizedTitle";
import { getOriginalContentLabels } from "@/lib/contentOriginalLocale";
import { productPageSchema } from "@/lib/productPageSchema";
import type { ProductSection } from "@/lib/productSections";

type ProductDetailExperienceProps = {
  product: Product;
  locale?: Locale;
  initialSection?: ProductSection;
  notes?: {slug:string;title:string}[];
};

const industryLabels: Record<string, string> = {
  mining: "Mining and mineral processing",
  recycling: "Recycling and metal recovery",
  "cement-aggregate": "Cement and aggregate",
  "food-processing": "Food and grain processing"
};

function routeFor(locale: Locale | undefined, path: string) {
  return locale ? localizeHref(path, locale) : path;
}

function industryRoute(slug: string) {
  return `/industries/${slug === "food-processing" ? "food" : slug}`;
}

function relatedProducts(product: Product) {
  const family = getProductFamily(product);
  const sameFamily = products.filter((item) => item.slug !== product.slug && getProductFamily(item) === family);
  const sameCategory = products.filter((item) => item.slug !== product.slug && item.category === product.category && !sameFamily.some((match) => match.slug === item.slug));
  return [...sameFamily, ...sameCategory].slice(0, 3);
}

function ProductProcess({ steps }: { steps: string[] }) {
  return (
    <ol className="product-process-flow" aria-label="Typical process position">
      {steps.map((step, index) => (
        <li key={step}>
          <span>{String(index + 1).padStart(2, "0")}</span>
          <strong>{step}</strong>
        </li>
      ))}
    </ol>
  );
}

function SelectionChecklist({ items }: { items: string[] }) {
  return (
    <ul className="product-checklist">
      {items.map((item) => <li key={item}><CheckCircle2 size={17} aria-hidden />{item}</li>)}
    </ul>
  );
}

type SearchLanding = NonNullable<ReturnType<typeof getProductSearchLanding>>;

function ProductLandingUses({ landing }: { landing: SearchLanding }) {
  return (
    <div className="product-prose product-landing-uses">
      <h3>{landing.labels.uses}</h3>
      {landing.uses.map((use) => <p key={use}>{use}</p>)}
    </div>
  );
}

function ProductLandingSeries({ model, label }: { model: string; label: string }) {
  return model ? (
    <dl className="product-quick-facts">
      <div><dt>{label}</dt><dd>{model}</dd></div>
    </dl>
  ) : null;
}

export function ProductDetailExperience({ product, locale, notes = [], initialSection = "overview" }: ProductDetailExperienceProps) {
  const profile = getProductDetailProfile(product);
  const defaultCopy = getDictionary(locale || "en");
  const landing = getProductSearchLanding(product.slug, locale || "en");
  const productUi = getPublicUi(locale || "en");
  const displayName = getLocalizedProductTitle(product, locale || "en");
  const pagePath = routeFor(locale, `/products/${product.slug}`);
  const quotePath = `${routeFor(locale, "/request-quote")}?product=${encodeURIComponent(product.slug)}&family=${encodeURIComponent(profile.family)}`;
  const inquiryModel = getProductInquiryModel(product);
  const { rows, table, pending }: { rows: {label:string;value:string}[]; table: {columns:string[];rows:string[][]}|null; pending:string[] } =
    technicalRecords(product, inquiryModel, cleanProductSpecs(product.specs), profile.technicalFields);
  const quoteLabel = landing ? `${landing.labels.quote} ${displayName}` : defaultCopy.common.getQuote;
  const inquiryContext = { name: displayName, slug: product.slug, model: inquiryModel, category: product.category, family: profile.family, applicationFields: landing?.applicationFields };
  const mobileQuote = <Link className={landing ? "product-mobile-rfq" : undefined} aria-label={landing ? quoteLabel : undefined} href={quotePath}>
    {landing ? <><span>{landing.labels.quoteShort}</span><small>{landing.shortName}</small></> : quoteLabel}
  </Link>;
  // Legacy gallery imports may contain a third-party logo, QR code or unrelated visual.
  // Only the primary product image is published until each extra image is editorially verified.
  const gallery = [product.image];
  const cutout = equipmentCutout(product.image);
  const related = relatedProducts(product);
  const guide = ({"mineral-processing":"minerals","metal-detection":"detection","recycling-sorting":"recycling",suspended:"overband"} as Record<string,string>)[profile.family] || "engineering";
  const productCategories = productCategoryPages.map((category) => ({
    ...category,
    count: products.filter((item) => item.category === category.category).length
  }));
  const shareMessage = encodeURIComponent(`Hello COWIN MAGNET, I am reviewing ${displayName}. Product page: ${absoluteUrl(pagePath)}. Please help with configuration.`);
  const pageSchema = productPageSchema({
    name: displayName,
    description: landing?.summary || productSeoDescription(product),
    imageUrls: gallery.map((image) => absoluteUrl(image)),
    url: absoluteUrl(pagePath)
  });
  const breadcrumbs = [
    { name: "Home", path: locale ? `/${locale}` : "/" },
    { name: "Products", path: routeFor(locale, "/products") },
    { name: displayName, path: pagePath }
  ];

  // The English editorial profiles are extensive, but are not translations.
  // Other locales use a concise, fact-bounded page until each detailed
  // technical profile has a reviewed translation. Never present English prose
  // under a non-English document language.
  if (locale && locale !== "en") {
    const t = getDictionary(locale);
    const ui = getPublicUi(locale);
    const categoryIndex = productCategories.findIndex((category) => category.category === product.category);
    const localizedCategory = ui.productCategories[categoryIndex] || product.category;
    const summary = landing?.summary || getLocalizedProductSummary(product, locale);
    const original = getOriginalContentLabels(locale);
    const localizedBreadcrumbs = [
      { name: ui.home, path: `/${locale}` },
      { name: t.nav.products, path: routeFor(locale, "/products") },
      { name: displayName, path: pagePath }
    ];
    const localizedShareMessage = encodeURIComponent(`${displayName} — ${ui.productInstruction} ${absoluteUrl(pagePath)}`);
    const industrySlugs = ["recycling", "mining", "cement-aggregate", "food-processing"];

    return <>
      <JsonLd data={productPageSchema({ name: displayName, description: summary, imageUrls: gallery.map((image) => absoluteUrl(image)), url: absoluteUrl(pagePath) })} />
      <JsonLd data={breadcrumbSchema(localizedBreadcrumbs)} />
      <MetaProductView name={displayName} category={product.category} slug={product.slug} />
      <div className="inner-page product-detail-experience">
        <nav className="product-breadcrumb" aria-label={t.nav.products}>
          {localizedBreadcrumbs.map((item, index) => <span key={item.path}>{index === localizedBreadcrumbs.length - 1 ? <span aria-current="page">{item.name}</span> : <Link href={item.path}>{item.name}</Link>}{index < localizedBreadcrumbs.length - 1 ? <i aria-hidden>/</i> : null}</span>)}
        </nav>
        <section className="product-detail-hero">
          <ProductImageViewer src={product.image} cutout={cutout} title={displayName} openLabel={ui.openImage} closeLabel={ui.closeMenu} />
          <div className="product-hero-copy">
            <div className="product-hero-meta"><span>{localizedCategory}</span>{inquiryModel ? <span>{ui.productModel}: {inquiryModel}</span> : null}</div>
            <h1>{displayName}</h1>
            <p>{summary}</p>
            <a className="text-link product-spec-link" href={`${pagePath}?section=technical#product-sections`}>{ui.productTabs[3]} <ArrowRight size={16} aria-hidden /></a>
            <div className="product-hero-actions">
              <Link className="btn btn-primary" href={quotePath}>{quoteLabel} <ArrowRight size={17} aria-hidden /></Link>
              <a className="btn btn-secondary" href={`https://wa.me/${site.whatsapp}?text=${localizedShareMessage}`} target="_blank" rel="noopener noreferrer nofollow" data-whatsapp-placement="product-hero" data-whatsapp-component="product-detail" data-whatsapp-product-slug={product.slug} data-whatsapp-product-name={displayName}><MessageCircle size={17} aria-hidden /> WhatsApp</a>
            </div>
          </div>
        </section>
        <div className="product-detail-workspace">

          <div className="product-detail-content">
            <ProductDetailSectionTabs initialSection={initialSection} />
            <section data-product-panel="overview" hidden={initialSection !== "overview" && initialSection !== "support"} className="product-detail-section product-overview-section">
              <div className="product-detail-section-heading"><h2>{t.productDetail.overview}</h2></div>
              {landing ? <ProductLandingUses landing={landing} /> : <div className="product-prose"><p>{summary}</p><p>{original.product} <Link href={`/en/products/${product.slug}`} hrefLang="en">{original.link}</Link></p></div>}
            </section>
            <section data-product-panel="selection" hidden={initialSection !== "selection"} className="product-detail-section product-selection-section">
              <div className="product-selection-copy">
                <span className="eyebrow">{ui.productTabs[1]}</span>
                <h2>{landing?.labels.conditions || t.productDetail.ctaTitle}</h2>
                {landing ? <SelectionChecklist items={landing.conditions} /> : <p>{ui.productInstruction}</p>}
              </div>
              <div className="product-selection-cta"><p>{t.productDetail.ctaText}</p><Link className="btn btn-primary" href={quotePath}>{quoteLabel} <ArrowRight size={17} aria-hidden /></Link></div>
            </section>
            <section data-product-panel="applications" hidden={initialSection !== "applications"} className="product-detail-section product-materials-section"><div className="product-detail-section-heading"><span className="eyebrow">{ui.productTabs[2]}</span><h2>{t.productDetail.industries}</h2></div><div className="product-industry-links">{profile.industrySlugs.map((slug) => { const index = industrySlugs.indexOf(slug); return <Link href={routeFor(locale, industryRoute(slug))} key={slug}><span>{index >= 0 ? ui.industryMenu[index][0] : slug}</span><ArrowRight size={16} aria-hidden /></Link>; })}</div></section>
            <section data-product-panel="technical" hidden={initialSection !== "technical"} className="product-detail-section product-specification-section">
              <div className="product-detail-section-heading">
                <span className="eyebrow">{ui.productTabs[3]}</span>
                <h2>{landing?.labels.specs || t.productDetail.specifications}</h2>
                <p>{landing?.labels.specsNote || ui.technicalNotice}</p>
              </div>
              <ProductLandingSeries model={inquiryModel} label={ui.productModel} />
              <Link className="text-link" href={"/en/products/" + product.slug + "?section=technical"} hrefLang="en">{original.link} (EN)</Link>
            </section>
          </div>
        </div>
        <section id="product-inquiry" className="product-final-cta" aria-labelledby="product-final-cta-title">
          <div className="product-final-intro">
            <span className="eyebrow">{t.productDetail.quoteTitle}</span>
            <h2 id="product-final-cta-title">{t.productDetail.ctaTitle}</h2>
            <p>{t.productDetail.ctaText}</p>
            <div className="product-final-media" data-cutout={cutout ? "" : undefined}>
              <Image src={cutout || product.image} alt={displayName} width={660} height={440} sizes="(max-width: 760px) 40vw, 36vw" />
            </div>
          </div>
          <div className="product-final-form">
            <QuoteForm compact productContext={inquiryContext} />
          </div>
        </section>
      </div>
      <div className="product-mobile-actions" aria-label={t.common.contactSales}>{mobileQuote}</div>
    </>;
  }

  return (
    <>
      <JsonLd data={pageSchema} />
      <JsonLd data={breadcrumbSchema(breadcrumbs)} />
      <JsonLd data={faqSchema(profile.faqs)} />
      <MetaProductView name={displayName} category={product.category} slug={product.slug} />

      <div className="inner-page product-detail-experience">
        <nav className="product-breadcrumb" aria-label="Breadcrumb">
          {breadcrumbs.map((item, index) => (
            <span key={item.path}>
              {index === breadcrumbs.length - 1 ? <span aria-current="page">{item.name}</span> : <Link href={item.path}>{item.name}</Link>}
              {index < breadcrumbs.length - 1 ? <i aria-hidden>/</i> : null}
            </span>
          ))}
        </nav>

        <section className="product-detail-hero">
          <ProductImageViewer src={product.image} cutout={cutout} title={displayName} openLabel={productUi.openImage} closeLabel={productUi.closeMenu} />
          <div className="product-hero-copy">
            <div className="product-hero-meta">
              <Link href={routeFor(locale, `/products/${productCategories.find((category) => category.category === product.category)?.slug || ""}`)}>{product.category}</Link>
              {inquiryModel ? <span>Model: {inquiryModel}</span> : null}
            </div>
            <h1>{displayName}</h1>
            <p>{landing?.summary || profile.overview[0].split(/(?<=\.)\s+/)[0]}</p>
            <a className="text-link product-spec-link" href={`${pagePath}?section=technical#product-sections`}>{productUi.productTabs[3]} <ArrowRight size={16} aria-hidden /></a>
            <dl className="product-quick-facts">
              {profile.quickFacts.slice(0, 3).map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
            </dl>
            <div className="product-hero-actions">
              <Link className="btn btn-primary" href={quotePath}>{landing ? quoteLabel : "Request a Quote"} <ArrowRight size={17} aria-hidden /></Link>
              <a className="btn btn-secondary" href={`https://wa.me/${site.whatsapp}?text=${shareMessage}`} target="_blank" rel="noopener noreferrer nofollow" data-whatsapp-placement="product-hero" data-whatsapp-component="product-detail" data-whatsapp-product-slug={product.slug} data-whatsapp-product-name={displayName}><MessageCircle size={17} aria-hidden /> WhatsApp</a>
            </div>

          </div>
        </section>

        <div className="product-detail-workspace">


          <div className="product-detail-content">
            <ProductDetailSectionTabs initialSection={initialSection} />

        <section id="overview" data-product-panel="overview" hidden={initialSection !== "overview"} className="product-detail-section product-overview-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Product role</span>
            <h2>Overview</h2>
          </div>
          <div className="inner-product-overview">
            {landing ? <ProductLandingUses landing={landing} /> : <div className="product-prose">{profile.overview.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>}
            <div className="inner-process-band"><h3><Workflow size={19} aria-hidden /> How it fits your process</h3><ProductProcess steps={profile.processSteps} /></div>
          </div>
          <div className="inner-guide-grid inner-product-guides"><article><div className="inner-icon"><Settings2 size={22} aria-hidden /></div><div><h3>Configuration review</h3><p>{profile.configurationOptions[0]}</p><a className="text-link" href={`${pagePath}?section=selection`}>Selection and installation</a></div></article><article><div className="inner-icon"><ClipboardList size={22} aria-hidden /></div><div><h3>Technical information</h3><p>{productUi.technicalNotice}</p><a className="text-link" href={`${pagePath}?section=technical`}>Review technical data</a></div></article></div>
        </section>

        <section id="selection" data-product-panel="selection" hidden={initialSection !== "selection"} className="product-detail-section product-configuration-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Selection logic</span>
            <h2>Why this configuration needs site information</h2>
          </div>
          <div className="product-value-grid">
            {profile.whyPoints.map((point, index) => (
              <article key={point.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{point.title}</h3>
                <p>{point.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section data-product-panel="applications" hidden={initialSection !== "applications"} className="product-detail-section product-process-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Process position</span>
            <h2>Where it fits in a typical material flow</h2>
            <p>The diagram is a planning aid. Final positioning is confirmed from the line layout and the material duty.</p>
          </div>
          <ProductProcess steps={profile.processSteps} />
        </section>

        {product.engineeringDiagrams?.length ? (
          <section data-product-panel="selection" hidden={initialSection !== "selection"} className="product-detail-section product-engineering-diagrams">
            <div className="product-detail-section-heading">
              <span className="eyebrow">Engineering reference</span>
              <h2>Installation and dimensional reference</h2>
              <p>These diagrams support preliminary discussion. Final dimensions and installation details are confirmed for the selected configuration.</p>
            </div>
            <div className="product-engineering-diagram-grid">
              {product.engineeringDiagrams.map((diagram) => (
                <figure key={diagram.src}>
                  <Image src={diagram.src} alt={diagram.alt} width={960} height={640} sizes="(max-width: 760px) 100vw, 48vw" />
                  <figcaption>{diagram.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ) : null}

        <section id="applications" data-product-panel="applications" hidden={initialSection !== "applications"} className="product-detail-section product-materials-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Applications</span>
            <h2>Typical materials and industry contexts</h2>
          </div>
          <div className="product-materials-layout">
            <div className="product-tag-list" aria-label="Typical materials">
              {profile.materials.map((material) => <span key={material}>{material}</span>)}
            </div>
            <div className="product-industry-links">
              {profile.industrySlugs.map((slug) => (
                <Link href={routeFor(locale, industryRoute(slug))} key={slug}>
                  <span>{industryLabels[slug] || slug}</span><ArrowRight size={16} aria-hidden />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="technical-data" data-product-panel="technical" hidden={initialSection !== "technical"} className="product-detail-section product-specification-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Technical information</span>
            <h2>{landing?.labels.specs || "Technical specifications and confirmation basis"}</h2>
            <p>{landing?.labels.specsNote || "Published model references are shown where available. Final technical details are confirmed from current product records, material and site conditions."}</p>
          </div>
          <SelectionEvidence slug={product.slug} category={product.category} />
          {rows.length > 0 && <dl className="product-quick-facts">
            {rows.map(({ label, value }) => <div key={label+value}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>}
          {table && <div className="product-model-table-scroll">
            <table className="product-model-specification-table">
              <caption>Catalogue reference for {displayName}. Confirm the exact variant and installation drawing before ordering. A dash indicates an unspecified value.</caption>
              <thead><tr>{table.columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead>
              <tbody>{table.rows.map((row,i) => <tr key={row[0]+i}>{row.map((value,j) =>
                <td data-label={table.columns[j]} key={table.columns[j]}>{value}</td>)}</tr>)}</tbody>
            </table>
          </div>}
          {pending.length > 0 && <div className="engineering-review">
            <h3>Confirm before ordering</h3>
            <p>{profile.selectionNotes[0]}</p>
            <ul>{pending.map(field => <li key={field}>{field}</li>)}</ul>
            <a href="#product-inquiry" className="text-link">Send operating conditions for {displayName}<ArrowRight size={16} aria-hidden /></a>
          </div>}
        </section>

        <section data-product-panel="selection" hidden={initialSection !== "selection"} className="product-detail-section product-options-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Configuration</span>
            <h2>Configuration points to review</h2>
          </div>
          <div className="product-options-grid">
            {profile.configurationOptions.map((option) => <div key={option}><CheckCircle2 size={17} aria-hidden /><span>{option}</span></div>)}
          </div>
        </section>

        <section data-product-panel="selection" hidden={initialSection !== "selection"} className="product-detail-section product-selection-section">
          <div className="product-selection-copy">
            <span className="eyebrow">Selection checklist</span>
            <h2>{landing?.labels.conditions || "What to send for an initial configuration review"}</h2>
            <SelectionChecklist items={landing?.conditions || profile.selectionNotes} />
            <h3>Important boundary</h3>
            <ul className="product-limitations">
              {profile.limitations.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <div className="product-selection-cta">
            <p>Send the process details with the product pre-selected in the inquiry form.</p>
            <Link className="btn btn-primary" href={quotePath}>{landing ? quoteLabel : "Start product inquiry"} <ArrowRight size={17} aria-hidden /></Link>
          </div>
        </section>

        <section data-product-panel="support" hidden={initialSection !== "support"} className="product-detail-section product-faq-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Product FAQ</span>
            <h2>Questions to resolve before ordering</h2>
          </div>
          <nav className="product-reading">
            <a href="/engineering/site-survey.csv" download>Download site survey · CSV</a>
            <a href="/engineering/trial-record.csv" download>Download test record · CSV</a>
            <Link href={"/en/engineering#"+guide}>Equipment selection guide</Link>
            <Link href="/en/engineering#compare">Compare separation methods</Link>
          </nav>
          <h3>Service planning</h3>
          <p>Ask for the maintenance manual and parts list for the exact configuration. Confirm the space needed for inspection and component removal against the installation drawing.</p>
          <div className="product-faq-list">
            {profile.faqs.map((faq, index) => <details key={faq.question} open={index === 0}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
          </div>
        </section>
          </div>
        </div>

        <section id="product-inquiry" className="product-final-cta" aria-labelledby="product-final-cta-title">
          <div className="product-final-intro">
            <span className="eyebrow">Request a quote</span>
            <h2 id="product-final-cta-title">Share the operating conditions for {displayName}</h2>
            <p>Share your material, throughput and installation details so we can review the right configuration.</p>
            <div className="product-final-media" data-cutout={cutout ? "" : undefined}>
              <Image src={cutout || product.image} alt={displayName} width={660} height={440} sizes="(max-width: 760px) 40vw, 36vw" />
            </div>
          </div>
          <div className="product-final-form">
            <QuoteForm compact productContext={{ ...inquiryContext, name: displayName, selectionFields: profile.selectionFields }} />
          </div>
        </section>

        <section className="product-detail-section product-related-section">
          <div className="product-detail-section-heading">
            <span className="eyebrow">Process equipment</span>
            <h2>Related products for the same process line</h2>
          </div>
          <nav className="product-reading" aria-label="Application notes">
            {notes.map(({slug,title})=><Link key={slug} href={"/en/blog/"+slug}>{title} →</Link>)}
            <Link href={"/en/engineering#"+guide}>Selection questions for this process →</Link>
          </nav>
          <div className="product-related-grid">
            {related.map((item) => (
              <Link href={routeFor(locale, `/products/${item.slug}`)} key={item.slug}>
                <Image src={item.image} alt={getProductDisplayName(item)} width={320} height={220} sizes="(max-width: 700px) 86vw, 20vw" />
                <span>{item.category}</span>
                <h3>{getProductDisplayName(item)}</h3>
                <strong>View product <ArrowRight size={15} aria-hidden /></strong>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <div className="product-mobile-actions" aria-label="Product contact actions">
        {landing ? mobileQuote : <Link href={quotePath}>Request a Quote</Link>}

      </div>
    </>
  );
}

export { productSeoDescription, productSeoTitle };
