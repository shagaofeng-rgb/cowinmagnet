import Link from "next/link";
import { InnerPage } from "@/components/InnerPage";
import { EquipmentComparison } from "@/components/EquipmentComparison";
import { engineeringTranslation } from "@/lib/engineeringTranslation";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, breadcrumbSchema } from "@/lib/seo";
import { isLocale, localizedPageAlternates, localizedPageRobots } from "@/lib/i18n";

type Props = { params: Promise<{locale:string}> };
export async function generateMetadata({params}:Props){
  const {locale} = await params;
  const current = isLocale(locale) ? locale : "en";
  const {ui:[title,description]}=engineeringTranslation(current);
  const images = ["/images/industrial-home/overband-principle.webp"];
  return {title,description,twitter:{title,description,images,card:"summary_large_image" as const},alternates:localizedPageAlternates(current,"/engineering"), robots:localizedPageRobots(current,"/engineering"),openGraph:{title,description,images,url:absoluteUrl("/"+current+"/engineering")}};
}
export default async function EngineeringPage({params}:Props){
  const {locale} = await params;
  const current = isLocale(locale) ? locale : "en";
  const {ui,options,guides:fieldGuides,terms:glossary}=engineeringTranslation(current);
  const [title,description]=ui;
  const path="/"+current;
  return <InnerPage variant="engineering" title={title} locale={current}>
    <JsonLd data={breadcrumbSchema([{name:ui[2],path},{name:title,path:path+"/engineering"}])} />
    <JsonLd data={{"@context":"https://schema.org","@type":"WebPage",name:title,description,url:absoluteUrl(path+"/engineering"),inLanguage:current}} />
    <div className="inner-container engineering-book" lang={current} dir={current==="ar"?"rtl":"ltr"}>
      <h1>{title}</h1><p>{description}</p>
      <nav>{fieldGuides.map(g=><a href={"#"+g.id} key={g.id}>{g.name}</a>)}</nav>
      <section id="compare"><h2>{ui[3]}</h2><EquipmentComparison labels={ui.slice(4,8)} options={options} /></section>
      {fieldGuides.map(g=><section id={g.id} key={g.id}>
        <h2>{g.name}</h2>
        {g.questions.map(([q,a])=><article key={q}><h3>{q}</h3><p>{a}</p></article>)}
        <nav><Link href={path+"/products/"+g.product}>{g.link} →</Link><Link href={path+"/industries/"+g.industry}>{ui[8]} →</Link></nav>
      </section>)}
      <section id="glossary"><h2>{ui[9]}</h2>
        <dl>{glossary.map(([word,meaning])=><div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl></section>
      <section id="downloads"><h2>{ui[10]}</h2>
        <nav><a download href="/engineering/site-survey.csv">{ui[11]} · CSV (EN)</a><a download href="/engineering/trial-record.csv">{ui[12]} · CSV (EN)</a></nav>
        <p>{ui[13]} <Link href={path+"/products"}>COWIN MAGNET →</Link></p>
        <Link className="btn btn-primary" href={path+"/request-quote"}>{ui[14]}</Link></section>
    </div>
  </InnerPage>;
}
