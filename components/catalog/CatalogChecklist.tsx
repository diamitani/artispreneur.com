import React from "react";
export default function CatalogChecklist({value,score}:{value:unknown;score:number|null|undefined}){
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const data=value as {method?:unknown;recommendations?:unknown};
 if(data.method!=="metadata-checklist-v1"||!Array.isArray(data.recommendations))return null;
 const recommendations=data.recommendations.filter((v):v is string=>typeof v==="string"&&Boolean(v.trim()));
 if(!recommendations.length)return null;
 return <section aria-label="Catalog checklist" className="rounded-ap border border-line bg-muted/40 p-4">
  <div className="flex flex-wrap items-baseline justify-between gap-2"><h4 className="font-display text-base font-bold text-ink">Next catalog fixes</h4>{typeof score==="number"&&Number.isFinite(score)&&<span className="text-xs text-ink-soft">{Math.round(score)}% metadata completeness</span>}</div>
  <p className="mt-1 text-xs text-ink-soft">Based on your saved track details. This is not a royalty search or rights clearance.</p>
  <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-ink-soft">{recommendations.map((text,i)=><li key={i}>{text}</li>)}</ul>
 </section>;
}
