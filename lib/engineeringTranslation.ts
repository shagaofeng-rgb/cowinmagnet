import translations from "@/data/engineeringLanguages.json";
import { fieldGuides, glossary } from "@/data/engineering";
import type { Locale } from "@/lib/i18n";

function pairs(list:string[]) {
  return Array.from({length:list.length / 2}, (_,i) => [list[2*i],list[2*i+1]]);
}

export function engineeringTranslation(locale:Locale) {
  if (locale === "en") return {
    ui:["Magnetic equipment selection guide","Compare separator layouts and detector openings. Download a site survey and a trial record for a conveyor, recycling line or mineral circuit.","Home","Compare two equipment types","Equipment","Purpose","Compare","Allow for","Application conditions","Terms used in a test report","Prepare a site review","Site survey","Trial record","The examples describe possible applications. Final specifications require a reviewed drawing and test conditions for your material.","Request a quotation"],
    guides:fieldGuides, terms:glossary, options:undefined
  };
  const t = translations[locale];
  return {ui:t.ui, options:t.options, terms:pairs(t.terms), guides:fieldGuides.map((g,i)=>({
    ...g,name:t.headers[i],link:t.links[i],questions:pairs(t.topics[i])
  }))};
}
