"use client";

import { useState } from "react";
const englishOptions = [
  ["Suspended permanent magnet","Collect ferrous material","Working gap and buried test piece","Access for manual or belt cleaning"],
  ["Suspended electromagnet","Collect iron with an energised core","Gap, duty cycle and supply","Excitation, cooling and discharge"],
  ["Window detector","Signal metal passing through an aperture","Loaded opening and test pieces","Separate stop or reject interface"],
  ["Eddy current separator","Recover conductive non-ferrous pieces","Size distribution and residue","Upstream ferrous removal"],
  ["Wet drum","Recover a magnetic fraction from slurry","Solids rate, grade and tailings","Water balance and tank layout"]
];

export function EquipmentComparison({options=englishOptions,labels=["Equipment","Purpose","Compare","Allow for"]}:{options?:string[][];labels?:string[]}) {
  const [pair, setPair] = useState([0,1]);
  return <div className="equipment-comparison">
    {pair.map((choice,i) => <div key={i}>
      <label>{labels[0]} {i+1}<select value={choice} onChange={e=>setPair(pair.map((v,k)=>i===k?Number(e.target.value):v))}>
        {options.map(([name],k)=><option key={name} value={k} disabled={pair[1-i]===k}>{name}</option>)}
      </select></label>
      <dl>{labels.slice(1).map((key,j)=><div key={key}><dt>{key}</dt><dd>{options[choice][j+1]}</dd></div>)}</dl>
    </div>)}
  </div>;
}
