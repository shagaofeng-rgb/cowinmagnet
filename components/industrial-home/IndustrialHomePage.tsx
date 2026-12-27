import { ProcessChoice } from "./ProcessChoice";
import { selectionCopy } from "@/lib/selectionCopy";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Crosshair, Cylinder, Layers, Magnet, Mail, Mountain, Phone, Radar, Recycle, Settings, Truck, Wheat } from "lucide-react";
import { HomeVideoShowcase } from "@/components/HomeVideoShowcase";
import { HeroDemonstration, HomeSectionNavigation } from "@/components/industrial-home/HomeInteractions";
import { MagneticFieldVisual } from "@/components/industrial-home/MagneticFieldVisual";
import { JsonLd } from "@/components/JsonLd";
import { QuoteForm } from "@/components/QuoteForm";
import { featuredEquipment as equipment, industrialImageRoot as asset } from "@/lib/industrialEquipment";
import { applications } from "@/data/applications";
import { products } from "@/data/products";
import { site } from "@/data/site";
import { engineeringMaterialIds, engineeringTargetIds } from "@/lib/engineeringPrefill";
import { homeProductFamilies, getHomeProductFamily } from "@/lib/homeProductTaxonomy";
import { getDictionary, localizeHref, type Locale } from "@/lib/i18n";
import { getIndustrialHomeCopy, industrialTechnologyLabels } from "@/lib/industrialHomeLocale";
import { getPublicUi } from "@/lib/publicUi";

const sourceSizes: Record<string,[number,number]> = {
  overband:[1440,644], drum:[620,367], pulley:[540,383], filter:[445,397], detector:[738,504],
  "magnetic-principle":[630,394], eddy:[610,407], recycling:[1536,1024], mining:[1672,941],
  "cement-aggregate":[914,386], food:[914,386]
};
function dimensions(key: string) {
  const size = sourceSizes[key];
  return {width:size[0],height:size[1],style:{position:"absolute" as const,inset:0,width:"100%",height:"100%"}};
}
const technologies = [
  { role: "magnetic-principle", slug: equipment[0].slug, icon: Magnet },
  { role: "drum", slug: equipment[1].slug, icon: Cylinder },
  { role: "detector", slug: equipment[4].slug, icon: Radar },
  { role: "eddy", slug: "eccentric-eddy-current-separator", icon: Recycle }
] as const;
const industryOrder = [
  { slug: "mining", icon: Truck },
  { slug: "recycling", icon: Recycle },
  { slug: "cement-aggregate", icon: Mountain },
  { slug: "food", icon: Wheat }
];

export function IndustrialHomePage({ locale }: { locale: Locale }) {
  const copy = getIndustrialHomeCopy(locale);
  const { common, home, nav } = getDictionary(locale);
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
  const labels = selectionCopy[locale];
  const industryItems = industryOrder.flatMap(({ slug, icon }, order) => {
    const index = applications.findIndex((item) => item.industrySlug === slug);
    const application = applications[index];
    return application ? [{
      id: slug, icon, image: application.image, name: copy.industryNames[order],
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
          <source media="(max-width: 767px)" srcSet={`${asset}/conveyor-hall-mobile.webp`} />
          {/* The responsive background variants are pre-compressed and art-directed as a picture. */}
          <img src={`${asset}/conveyor-hall.webp`} width={1730} height={666} alt="" aria-hidden="true" fetchPriority="high" />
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
              <a className="cowin-home-button cowin-home-button-solid" href="#home-engineering" data-home-event="hero_cta_click" data-home-value="selection">
                {copy.explore} <ArrowRight size={18} aria-hidden="true" />
              </a>
              <Link className="cowin-home-button cowin-home-button-glow" href={selectionPath} data-home-event="hero_cta_click" data-home-value="quote">
                {locale === "en" ? "Request a Quote" : common.getQuote} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <HeroDemonstration illustration={copy.illustration} pause={copy.pauseDemo} resume={copy.resumeDemo}>
            <div className="cowin-home-device-frame">
              <MagneticFieldVisual />
              <Link className="cowin-home-hero-machine" href={featuredPath} data-home-event="product_click" data-home-value={featured.slug}>
                <Image src={`${asset}/${featured.role}.webp`} alt={copy.equipmentNames[0]} {...dimensions(featured.role)} preload sizes="(max-width: 767px) 94vw, (max-width: 1440px) 57vw, 840px" />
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
                    <Image src={`${asset}/${role}.webp`} alt={copy.techNames[index]} {...dimensions(role)} sizes="(max-width: 900px) 45vw, (max-width: 1199px) 22vw, 17vw" loading="lazy" />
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
                    <Image src={`${asset}/${role}.webp`} alt={copy.equipmentNames[index]} {...dimensions(role)} sizes={index === 0 ? "(max-width: 767px) 91vw, (max-width: 1199px) 42vw, 29vw" : "(max-width: 767px) 45vw, 23vw"} loading="lazy" />
                  </div>
                  <span>{copy.equipmentNames[index]}{"\u00a0"}<ArrowUpRight size={17} aria-hidden="true" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <nav className="cowin-home-container cowin-home-families" aria-label={ui.categories}>
          {categories.map((family, index) => (
            <Link key={family} href={`${path("/products")}?family=${family}`} data-home-event="product_click" data-home-value={family}>
              <span>{ui.homeCategories[index + 1]}</span><small>{familyCounts.get(family)}</small>
            </Link>
          ))}
        </nav>
        <nav className="cowin-home-container equipment-shortcuts" aria-label={ui.catalog}>
          {[
            ["RCYD", "rcyd-type-permanent-magnet-self-dumping-iron-remover"],
            ["RCDB", "rcdb-type-self-cooling-plate-electromagnetic-iron-remover"],
            ["RCDD", "rcdd-type-self-cooling-self-dumping-electromagnetic-iron-remover"],
            [({en:"Wet drum",es:"Tambor húmedo",fr:"Tambour humide",ru:"Мокрый барабан",pt:"Tambor a úmido",ar:"الأسطوانة الرطبة"})[locale],"wet-drum-magnetic-separator"]
          ].map(([label, slug]) => <Link key={slug} prefetch={false} href={path("/products/"+slug)}>{label} <ArrowUpRight size={15} aria-hidden /></Link>)}
        </nav>
      </section>

      <section id="home-industries" className="cowin-home-industries" aria-labelledby="cowin-home-industry-title" data-home-section>
        <div className="cowin-home-container">
          <div className="cowin-home-industry-heading">
            <h2 id="cowin-home-industry-title" className="cowin-home-heading">{copy.industries}</h2>
            <Link className="cowin-home-text-link" href={path("/industries")}>{ui.industries} <ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          <figure className="cowin-home-industry-scenes">
            <ul>
              {industryItems.map(({ id, name, description, href, image, icon: Icon }) => (
                <li key={id}>
                  <Link href={href} className="cowin-home-industry" data-home-event="industry_select" data-home-value={id}>
                    {/* The wide originals fill tall scenes. Size them for the covered height as well. */}
                    <Image src={image} alt={name} {...dimensions(id)} sizes="(max-width: 580px) 94vw, (max-width: 1024px) 48vw, 25vw" loading="lazy" />
                    <div className="cowin-home-industry-info">
                      <Icon size={32} strokeWidth={1.5} aria-hidden="true" />
                      <h3>{name}</h3>
                      <p>{description}</p>
                      <span>{copy.industryAction} <ArrowRight size={17} aria-hidden="true" /></span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <figcaption>{copy.illustration}</figcaption>
          </figure>
        </div>
      </section>

      <section id="home-engineering" className="cowin-home-engineering" aria-labelledby="cowin-home-engineering-title" data-home-section>
        <div className="cowin-home-container cowin-home-engineering-layout">
          <div className="cowin-home-section-copy">
            <h2 id="cowin-home-engineering-title" className="cowin-home-heading">{copy.engineering[0]}</h2>
            <p>{copy.engineering[1]}</p>
            <Link className="cowin-home-button cowin-home-button-glow" href={path("/factory")}>{locale==="en" ? "Review OEM options" : copy.engineering[2]} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <figure className="cowin-home-blueprint">
            <Image src={`${asset}/${featured.role}-principle.webp`} alt={copy.equipmentNames[0]} width={820} height={367} style={{position:"absolute",inset:0,width:"100%",height:"100%"}} sizes="(max-width: 767px) 92vw, (max-width: 1199px) 44vw, 35vw" loading="lazy" />
            <figcaption>{copy.illustration}</figcaption>
          </figure>
          <form className="cowin-home-selector" method="get" action={selectionPath} aria-labelledby="cowin-home-selector-title"
            data-home-event="selector_submit" data-home-value="engineering-selector">
            <h3 id="cowin-home-selector-title"><Settings size={23} strokeWidth={1.55} aria-hidden="true" />{copy.selector}</h3>
            <ProcessChoice locale={locale} choices={[copy.equipmentNames[0],copy.techNames[2],copy.techNames[3],copy.techNames[1],labels[12]]} />
            <label>{ui.industry}<select name="sector" defaultValue=""><option value="">{copy.unknown}</option>{copy.industryNames.map((v,i)=><option value={i} key={v}>{v}</option>)}</select></label>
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
            <label>{labels[6]}<input name="depthMm" type="number" min="0.1" max="10000" step="any" inputMode="decimal" placeholder={copy.unknown}/></label>
            <label>{labels[7]}<input name="rate" type="number" min="0.01" max="999999" step="any" inputMode="decimal" placeholder={copy.unknown}/></label>
            <label>{labels[8]}<select name="feed" defaultValue=""><option value="">{copy.unknown}</option><option value="dry">{labels[9]}</option><option value="wet">{labels[10]}</option></select></label>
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

      <section className="cowin-home-container engineering-links" aria-label={labels[11]}>
        <h2 className="cowin-home-heading">{labels[11]}{locale !== "en" && " (EN)"}</h2>
        <nav>
          <Link href="/en/engineering#compare" hrefLang="en">{labels[12]} ↗</Link>
          <Link href="/en/engineering#overband" hrefLang="en">{copy.equipmentNames[0]} ↗</Link>
          <Link href="/en/engineering#detection" hrefLang="en">{copy.techNames[2]} ↗</Link>
          <Link href={path("/blog")}>{nav.blog} ↗</Link>
          <a href="/engineering/site-survey.csv" download>{labels[13]} ↓</a>
        </nav>
      </section>
      <section id="home-contact" className="cowin-home-contact" aria-labelledby="cowin-home-contact-title" data-home-section>
        <div className="cowin-home-contact-banner">
          <div className="cowin-home-container cowin-home-contact-layout">
            <div><h2 id="cowin-home-contact-title" className="cowin-home-heading">{copy.contact[0]}</h2><p>{copy.contact[1]}</p></div>
            <Link href={selectionPath} className="cowin-home-button cowin-home-button-solid">{common.getQuote} <ArrowRight size={20} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="cowin-home-container cowin-home-expanded-actions">
          <div className="cowin-home-media">
            <HomeVideoShowcase title={copy.video} locale={locale} />
            <div className="cowin-home-direct">
              <a href={`mailto:${site.email}`}><Mail size={19} aria-hidden="true" /><bdi>{site.email}</bdi></a>
              <a href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noopener noreferrer nofollow" data-whatsapp-placement="home-video" data-whatsapp-component="home-contact">
                <Phone size={18} aria-hidden="true" />WhatsApp <bdi dir="ltr">{site.phone}</bdi>
              </a>
            </div>
          </div>
          <div className="cowin-home-inline-quote">
            <h2 className="cowin-home-heading">{copy.inlineQuote}</h2>
            <p>{home.quoteText}</p>
            <QuoteForm compact variant="home" />

          </div>
        </div>
      </section>
    </div>
  );
}
