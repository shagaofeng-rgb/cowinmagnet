import Link from "next/link";
import Image from "next/image";
import { InnerPage } from "@/components/InnerPage";
import copy from "@/data/readerEditions.json";
import {getDictionary,type Locale} from "@/lib/i18n";

const entries = [
  ["eddy-current-separator-foil-can-recovery","eccentric-eddy-current-separator","recycling","Where did the foil go in an aluminium sorting trial?"],
  ["wet-magnetic-filter-coolant-sampling-time","cyg-wet-pipeline-magnetic-filter","engineering","When should a shop sample coolant for a magnetic filter trial?"],
  ["optimizing-material-purity-with-self-cleaning-magnetic-separators-in-processing-plants","rcyd-type-permanent-magnet-self-dumping-iron-remover","overband","Self-cleaning magnets and the return of captured steel"],
  ["selection-criteria-for-advanced-permanent-magnetic-separators-in-industrial-applications","rcyb-type-permanent-magnet-manual-iron-remover","overband","Choosing a permanent magnet for intermittent tramp iron"],
  ["selection-criteria-for-durable-overband-magnetic-separators-in-harsh-environments","permanent-overband-magnetic-separator","overband","Checking an overband installation for dust, rain and wear"],
  ["eddy-current-trial-collection-route-samples","eccentric-eddy-current-separator","recycling","Did the separator setting change, or did the feed change?"]
];

export function reading(locale:Locale,post:{slug:string;title:string}) {
  if (locale === "en") return null;
  const i = entries.findIndex(([key,,,title])=>post.slug===key && title===post.title);
  if (i<0) return null;
  const [slug,product,guide]=entries[i];
  const [title,excerpt,...paragraphs]=copy[locale][i+1];
  const [original,category,quote,more]=copy[locale][0];
  return {title,excerpt,paragraphs,original,category,quote,more,slug,product,guide,locale};
}

export function ReaderEdition({entry,section,parent,image,date}:{entry:NonNullable<ReturnType<typeof reading>>;section:"news"|"blog";parent:string;image?:string;date:string}) {
  const {title,excerpt,paragraphs,original,category,quote,more,slug,product,guide,locale}=entry;
  const prefix="/"+locale;
  return <InnerPage locale={locale} title={title} parent={{label:parent,href:"/"+section}} variant="blog-detail">
    <section className="blog-hero">
      <div className="blog-hero-copy"><span className="eyebrow">{category}</span><h1>{title}</h1><p>{excerpt}</p><time dateTime={date}>{new Intl.DateTimeFormat(locale,{dateStyle:"long"}).format(new Date(date))}</time></div>
      {image && <div className="blog-hero-image"><Image src={image} alt={title} width={960} height={620} unoptimized={/^https?:/.test(image)} sizes="(max-width:760px) 95vw,45vw" /></div>}
    </section>
    <div className="inner-container inner-article-layout"><aside className="inner-article-rail">
      <Link className="btn btn-primary" href={prefix+"/request-quote?product="+product}>{quote}</Link>
      <Link href={prefix+"/engineering#"+guide}>{more}</Link>
    </aside><article className="blog-article">{paragraphs.map(p=><p key={p}>{p}</p>)}
      <p><Link href={prefix+"/products/"+product}>{getDictionary(locale).nav.products} · COWIN MAGNET →</Link></p>
      <Link href={"/en/"+section+"/"+slug} hrefLang="en">{original} ↗</Link>
    </article></div>
  </InnerPage>;
}
