"use client";
import { useState } from "react";
import { intents, guideIds, selectionCopy } from "@/lib/selectionCopy";
import type { Locale } from "@/lib/i18n";

export function ProcessChoice({locale, choices}:{locale:Locale;choices:string[]}) {
  const [goal,setGoal]=useState("");
  const labels=selectionCopy[locale];
  const index=intents.indexOf(goal);
  return <>
    <label>{labels[0]}
      <select name="goal" value={goal} onChange={event=>setGoal(event.target.value)}>
        <option value="">—</option>
        {intents.map((v,i)=><option value={v} key={v}>{labels[i+1]}</option>)}
      </select>
    </label>
    <div aria-live="polite">{index>=0 && <a className="cowin-home-text-link" href={"/en/engineering#"+guideIds[index]} hrefLang="en">{choices[index]} {locale!=="en"?"(EN)":""} ↗</a>}</div>
  </>;
}
