import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Crosshair, Cylinder, Layers, Magnet, Play, Radar, Recycle, Settings } from "lucide-react";
import { HomeVideoShowcase } from "@/components/HomeVideoShowcase";
import { HeroDemonstration, HomeSectionNavigation, IndustrySwitcher } from "@/components/industrial-home/HomeInteractions";
import { MagneticFieldVisual } from "@/components/industrial-home/MagneticFieldVisual";
import { JsonLd } from "@/components/JsonLd";
import { QuoteForm } from "@/components/QuoteForm";
import { applications } from "@/data/applications";
import { products } from "@/data/products";
import { site } from "@/data/site";
import { engineeringMaterialIds, engineeringTargetIds } from "@/lib/engineeringPrefill";
import { homeProductFamilies, getHomeProductFamily } from "@/lib/homeProductTaxonomy";
import { getDictionary, localizeHref, type Locale } from "@/lib/i18n";
import { getIndustrialHomeCopy, industrialTechnologyLabels } from "@/lib/industrialHomeLocale";
import { getPublicUi } from "@/lib/publicUi";

const asset = "/images/industrial-home";
const equipment = [
  { role: "overband", slug: "permanent-overband-magnetic-separator" },
  { role: "drum", slug: "dry-drum-magnetic-separator" },
  { role: "pulley", slug: "magnetic-head-pulley" },
  { role: "filter", slug: "magnetic-trap" },
  { role: "detector", slug: "dls-type-window-metal-detector" }
] as const;
const technologies = [
  { role: "magnetic-principle", slug: equipment[0].slug, icon: Magnet },
  { role: "drum", slug: equipment[1].slug, icon: Cylinder },
  { role: "detector", slug: equipment[4].slug, icon: Radar },
  { role: "eddy", slug: "eccentric-eddy-current-separator", icon: Recycle }
] as const;
const industryOrder = ["mining", "recycling", "cement-aggregate", "food"];

export function IndustrialHomePage({ locale }: { locale: Locale }) {
  const copy = getIndustrialHomeCopy(locale);
  const { common, home, nav, footer } = getDictionary(locale);
  const ui = getPublicUi(locale);
  const path = (value: string) => localizeHref(value, locale);
  const categories = homeProductFamilies.filter((family) => family !== "other");
  const familyCounts = new Map(categories.map((family) => [
    family, products.filter((product) => getHomeProductFamily(product) === family).length
  ]));
  const catalogue = new Set(products.map(({ slug }) => slug));
  const featured = equipment[0];
  const featuredPath = path(`/products/${featured.slug}`);
  const selectionPath = path("/request-quote");
  const featuredQuotePath = `${selectionPath}?product=${encodeURIComponent(featured.slug)}`;
  const industryItems = industryOrder.flatMap((slug, order) => {
    const index = applications.findIndex((item) => item.industrySlug === slug);
    const application = applications[index];
    return application ? [{
      id: slug, image: application.image, name: copy.industryNames[order],
      description: ui.industryMenu[index][1], href: path(`/industries/${slug}`)
    }] : [];
  });
  const sections = [
    { id: "home", label: ui.home },
    { id: "home-technology", label: industrialTechnologyLabels[locale] },
    { id: "home-equipment", label: nav.products },
    { id: "home-industries", label: ui.industries },
    { id: "home-engineering", label: "OEM/ODM" },
    { id: "home-contact", label: nav.contact }
  ];
  const annotations = [Magnet, Layers, Crosshair];

  return (
    <div className="cowin-home" lang={locale}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, inLanguage: locale }} />
      <HomeSectionNavigation sections={sections} label={ui.navigation} />

      <section id="home" className="cowin-home-hero" aria-labelledby="cowin-home-hero-title" data-home-section>
        <picture className="cowin-home-hall">
          <source media="(max-width: 720px)" srcSet={`${asset}/conveyor-hall-mobile.webp`} />
          {/* The responsive background variants are pre-compressed and art-directed as a picture. */}
          <img src={`${asset}/conveyor-hall.webp`} width={1730} height={666} alt="" fetchPriority="high" />
        </picture>
        <div className="cowin-home-container cowin-home-hero-layout">
          <div className="cowin-home-hero-copy">
            <span className="cowin-home-kicker">{copy.eyebrow}</span>
            <h1 id="cowin-home-hero-title" className="cowin-home-heading">
              {copy.headline.map((line, index) => <span key={line} className={index === 2 ? "is-cyan" : undefined}>{line}{" "}</span>)}
            </h1>
            <p>
              <Link className="cowin-home-featured-name" href={featuredPath} data-home-event="product_click" data-home-value={featured.slug}>
                {copy.equipmentNames[0]}{"\u00a0"}<ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <span>{copy.intro}</span>
            </p>
            <div className="cowin-home-actions">
              <a className="cowin-home-button cowin-home-button-glow" href="#home-technology" data-home-event="hero_cta_click" data-home-value="technology">
                {copy.explore} <ArrowRight size={18} aria-hidden="true" />
              </a>
              <Link className="cowin-home-button cowin-home-button-outline" href={featuredQuotePath} aria-label={`${common.getQuote} — ${copy.equipmentNames[0]}`} data-home-event="hero_cta_click" data-home-value={featured.slug}>
                {common.getQuote} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <HeroDemonstration illustration={copy.illustration} pause={copy.pauseDemo} resume={copy.resumeDemo}>
            <div className="cowin-home-device-frame">
              <MagneticFieldVisual />
              <Link className="cowin-home-hero-machine" href={featuredPath} data-home-event="product_click" data-home-value={featured.slug}>
                <Image src={`${asset}/${featured.role}.webp`} alt={copy.equipmentNames[0]} fill preload sizes="(max-width: 720px) 94vw, (max-width: 1440px) 55vw, 815px" />
                <svg className="cowin-home-suspension" viewBox="0 0 1440 644" fill="none" aria-hidden="true" focusable="false">
                  <path id="cowin-home-lift-lines" d="M492 -350L343 96 M748 -350L855 26 M689 -350L476 293 M949 -350L1142 178" />
                  <use href="#cowin-home-lift-lines" stroke="#263f4e" strokeWidth="6" />
                  <use href="#cowin-home-lift-lines" stroke="#9ab7c5" strokeWidth="4" strokeDasharray="9 5" />
                  <use href="#cowin-home-lift-lines" stroke="#def2fa" strokeWidth="1.4" strokeDasharray="7 7" />
                </svg>
              </Link>
              <svg className="cowin-home-part-guides" viewBox="0 0 1440 644" fill="none" aria-hidden="true" focusable="false">
                <path d="M44 -5H194L500 387 M1432 -5H1278L1040 186 M1432 593H1242L920 652" />
                <circle cx="500" cy="387" r="5" /><circle cx="1040" cy="186" r="5" /><circle cx="920" cy="652" r="5" />
              </svg>
              <ul className="cowin-home-annotations">
                {copy.callouts.map((item, index) => {
                  const Icon = annotations[index];
                  return <li key={item}><Icon size={26} strokeWidth={1.55} aria-hidden="true" /><span>{item}</span></li>;
                })}
              </ul>
            </div>
          </HeroDemonstration>
        </div>
        <svg className="cowin-home-hero-horizon" viewBox="0 0 1400 30" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 11 C 408 -11 493 47 809 23 C 1027 6 1174 2 1400 1" />
        </svg>
      </section>

      <section id="home-technology" className="cowin-home-technology" aria-labelledby="cowin-home-technology-title" data-home-section>
        <div className="cowin-home-container cowin-home-showcase-layout">
          <div className="cowin-home-section-copy">
            <h2 id="cowin-home-technology-title" className="cowin-home-heading">{copy.technology[0]}</h2>
            <p>{copy.technology[1]}</p>
            <Link className="cowin-home-button cowin-home-button-glow" href={path("/products")} data-home-event="technology_select" data-home-value="catalogue">
              {common.viewProducts} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="cowin-home-tech-stage">
            <svg className="cowin-home-light-track" viewBox="0 0 960 120" preserveAspectRatio="none" fill="none" aria-hidden="true">
              <ellipse cx="480" cy="58" rx="450" ry="47" />
              <ellipse cx="480" cy="58" rx="397" ry="37" />
              <ellipse cx="480" cy="58" rx="298" ry="23" />
              <path d="M75 62 Q480 149 885 62 M214 73 Q480 121 746 73" />
            </svg>
            <div className="cowin-home-tech-deck">
              {technologies.map(({ role, slug, icon: Icon }, index) => catalogue.has(slug) && (
                <Link className="cowin-home-tech-panel" key={role} href={path(`/products/${slug}`)} data-home-event="technology_select" data-home-value={role}>
                  <div className={`cowin-home-tech-image cowin-home-tech-image-${role}`}>
                    <Image src={`${asset}/${role}.webp`} alt="" fill sizes="(max-width: 720px) 49vw, 16vw" loading="lazy" />
                  </div>
                  <div className="cowin-home-tech-caption">
                    <Icon size={26} strokeWidth={1.55} aria-hidden="true" />
                    <h3>{copy.techNames[index]}</h3>
                  </div>
                  <p>{copy.techDescriptions[index]}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="home-equipment" className="cowin-home-equipment" aria-labelledby="cowin-home-equipment-title" data-home-section>
        <div className="cowin-home-container cowin-home-showcase-layout">
          <div className="cowin-home-section-copy">
            <h2 id="cowin-home-equipment-title" className="cowin-home-heading">{copy.equipment[0]}</h2>
            <p>{copy.equipment[1]}</p>
            <Link className="cowin-home-button cowin-home-button-glow" href={path("/products")} data-home-event="product_click" data-home-value="catalogue">
              {copy.equipment[2]} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="cowin-home-product-stage">
            {equipment.map(({ slug, role }, index) => catalogue.has(slug) && (
              <li className={`cowin-home-stage-item cowin-home-stage-${role}`} key={slug}>
                <Link href={path(`/products/${slug}`)} data-home-event="product_click" data-home-value={slug}>
                  <div className="cowin-home-stage-image">
                    <Image src={`${asset}/${role}.webp`} alt="" fill sizes="(max-width: 720px) 48vw, 25vw" loading="lazy" />
                  </div>
                  <span>{copy.equipmentNames[index]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <nav className="cowin-home-container cowin-home-families" aria-label={ui.categories}>
          {categories.map((family, index) => (
            <Link key={family} href={`${path("/products")}?family=${family}`} data-home-event="product_click" data-home-value={family}>
              {ui.homeCategories[index + 1]} <small>{familyCounts.get(family)}</small>
            </Link>
          ))}
        </nav>
      </section>

      <section id="home-industries" className="cowin-home-industries" aria-labelledby="cowin-home-industry-title" data-home-section>
        <IndustrySwitcher industries={industryItems} title={copy.industries} action={copy.industryAction} illustration={copy.illustration} />
      </section>

      <section id="home-engineering" className="cowin-home-engineering" aria-labelledby="cowin-home-engineering-title" data-home-section>
        <div className="cowin-home-container cowin-home-engineering-layout">
          <div className="cowin-home-section-copy">
            <h2 id="cowin-home-engineering-title" className="cowin-home-heading">{copy.engineering[0]}</h2>
            <p>{copy.engineering[1]}</p>
            <Link className="cowin-home-button cowin-home-button-glow" href={path("/factory")}>{copy.engineering[2]} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <figure className="cowin-home-blueprint">
            <Image src={`${asset}/${featured.role}-principle.webp`} alt={copy.equipmentNames[0]} fill sizes="(max-width: 720px) 92vw, 35vw" loading="lazy" />
            <figcaption>{copy.illustration}</figcaption>
          </figure>
          <form className="cowin-home-selector" method="get" action={selectionPath} aria-labelledby="cowin-home-selector-title"
            data-home-event="selector_submit" data-home-value="engineering-selector">
            <h3 id="cowin-home-selector-title"><Settings size={23} strokeWidth={1.55} aria-hidden="true" />{copy.selector}</h3>
            <label>{copy.material}
              <select name="selectionMaterial" defaultValue="">
                <option value="">{copy.unknown}</option>
                {engineeringMaterialIds.map((id, index) => <option key={id} value={id}>{copy.materialOptions[index]}</option>)}
              </select>
            </label>
            <label>{copy.beltWidth}
              <input name="beltWidthMm" type="number" min="1" max="10000" step="1" placeholder={copy.unknown} inputMode="numeric" />
            </label>
            <label>{copy.height}
              <input name="heightMm" type="number" min="1" max="10000" step="1" placeholder={copy.unknown} inputMode="numeric" />
            </label>
            <label>{copy.target}
              <select name="selectionTarget" defaultValue="">
                <option value="">{copy.unknown}</option>
                {engineeringTargetIds.map((id, index) => <option key={id} value={id}>{copy.targetOptions[index]}</option>)}
              </select>
            </label>
            <button className="cowin-home-button cowin-home-button-solid" type="submit">{copy.selectorAction} <ArrowRight size={17} aria-hidden="true" /></button>
            <p>{copy.selectorNote}</p>
          </form>
        </div>
      </section>

      <section id="home-contact" className="cowin-home-contact" aria-labelledby="cowin-home-contact-title" data-home-section>
        <div className="cowin-home-contact-banner">
          <div className="cowin-home-container cowin-home-contact-layout">
            <div><h2 id="cowin-home-contact-title" className="cowin-home-heading">{copy.contact[0]}</h2><p>{copy.contact[1]}</p></div>
            <Link href={selectionPath} className="cowin-home-button cowin-home-button-solid">{common.getQuote} <ArrowRight size={20} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="cowin-home-container cowin-home-expanded-actions">
          <details className="cowin-home-disclosure">
            <summary><Play size={20} aria-hidden="true" />{copy.video}</summary>
            <HomeVideoShowcase eyebrow={home.videoEyebrow} title={home.videoTitle} locale={locale} />
          </details>
          <details className="cowin-home-disclosure">
            <summary>{copy.inlineQuote}</summary>
            <div className="cowin-home-inline-quote">
              <p>{footer.quoteText}</p>
              <QuoteForm compact variant="home" />
              <Link className="cowin-home-text-link" href={path("/privacy-policy")}>{ui.privacy}</Link>
            </div>
          </details>
        </div>
      </section>
    </div>
  );
}
