import { IA_SECTIONS, type IaLink, type SectionId, sectionForPath } from './ia';
export const CATALOG_LINKS: IaLink[] = [
 {href:'/app/catalog',label:'Catalog',description:'Your saved recording records'},
 {href:'/app/catalog/upload',label:'Audio upload',description:'Add a master audio file'},
 {href:'/app/catalog/links',label:'Streaming link',description:'Preview and review public track metadata'},
 {href:'/app/catalog/import',label:'CSV import',description:'Match a distributor export before saving'},
 {href:'/app/onboarding/website',label:'Website & social',description:'Review public source candidates'},
 {href:'/app/catalog/snapshots',label:'Saved snapshots',description:'Dated documents, not a second catalog'},
];
export function navigationSection(path:string,tab:string|null):SectionId|null {
 if(path==='/app/workspace'){
  if(['contacts','submissions'].includes(tab??''))return 'directory';
  if(tab==='record')return 'profile';
  if(tab==='projects')return 'home';
  if(tab==='catalog')return 'catalog';
 }
 return sectionForPath(path);
}

export function activeNavigationHref(links:IaLink[],path:string,tab:string|null):string|null {
 const matching=links.filter(l=>{const [p,q]=l.href.split('?');if(q)return path===p&&new URLSearchParams(q).get('tab')===tab;return path===p||(p!=='/app'&&path.startsWith(p+'/'));});
 return matching.sort((a,b)=>b.href.length-a.href.length)[0]?.href??null;
}
export function sectionLinks(id: SectionId | null): IaLink[] {
  return IA_SECTIONS.find((s) => s.id === id)?.links ?? [];
}

export const SETTINGS_LINKS:IaLink[]=[{href:"/app/settings",label:"Account & preferences",description:"Your account settings"},{href:"/app/settings/keys",label:"AI keys",description:"Manage your own AI keys"},{href:"/app/settings/memory",label:"Artist memory",description:"Review facts Artie remembers"},{href:"/app/connections",label:"Add your tools",description:"Apps and MCP servers your team can use"}];
