import Link from "next/link";
import { InnerPage } from "@/components/InnerPage";
import { EquipmentComparison } from "@/components/EquipmentComparison";
import { fieldGuides, glossary } from "@/data/engineering";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, breadcrumbSchema } from "@/lib/seo";
import { isLocale, localizedPageAlternates, localizedPageRobots } from "@/lib/i18n";

const title = "Magnetic equipment selection guide";
const description = "Compare separator layouts and detector openings. Download a site survey and a trial record for a conveyor, recycling line or mineral circuit.";
type Props = { params: Promise<{locale:string}> };
export async function generateMetadata({params}:Props){
  const {locale} = await params;
  const current = isLocale(locale) ? locale : "en";
  const images = ["/images/industrial-home/overband-principle.webp"];
  return {title,description,twitter:{title,description,images,card:"summary_large_image" as const},alternates:localizedPageAlternates(current,"/engineering"), robots:localizedPageRobots(current,"/engineering"),openGraph:{title,description,images,url:absoluteUrl("/"+current+"/engineering")}};
}
export default async function EngineeringPage({params}:Props){
  const {locale} = await params;
  const current = isLocale(locale) ? locale : "en";
  const path="/"+current;
  return <InnerPage variant="engineering" title={title} locale={current}>
    <JsonLd data={breadcrumbSchema([{name:"Home",path},{name:title,path:path+"/engineering"}])} />
    <JsonLd data={{"@context":"https://schema.org","@type":"WebPage",name:title,description,url:absoluteUrl(path+"/engineering"),inLanguage:"en"}} />
    <div className="inner-container engineering-book" lang="en" dir="ltr">
      <h1>{title}</h1><p>{description}</p>
      <nav>{fieldGuides.map(g=><a href={"#"+g.id} key={g.id}>{g.name}</a>)}</nav>
      <section id="compare"><h2>Compare two equipment types</h2><EquipmentComparison /></section>
      {fieldGuides.map(g=><section id={g.id} key={g.id}>
        <h2>{g.name}</h2>
        {g.questions.map(([q,a])=><article key={q}><h3>{q}</h3><p>{a}</p></article>)}
        <nav><Link href={path+"/products/"+g.product}>{g.link} →</Link><Link href={path+"/industries/"+g.industry}>Application conditions →</Link></nav>
      </section>)}
      <section id="glossary"><h2>Terms used in a test report</h2>
        <dl>{glossary.map(([word,meaning])=><div key={word}><dt>{word}</dt><dd>{meaning}</dd></div>)}</dl></section>
      <section id="downloads"><h2>Prepare a site review</h2>
        <nav><a download href="/engineering/site-survey.csv">Site survey · CSV</a><a download href="/engineering/trial-record.csv">Trial record · CSV</a></nav>
        <p>These planning notes use the <Link href={path+"/products"}>COWIN MAGNET equipment catalogue</Link>. The examples describe possible applications. Final specifications require a reviewed drawing and test conditions for your material.</p>
        <Link className="btn btn-primary" href={path+"/request-quote"}>Request a quotation</Link></section>
    </div>
  </InnerPage>;
}
