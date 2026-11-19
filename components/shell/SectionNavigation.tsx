'use client';
import Link from 'next/link';
import type {IaLink} from '@/lib/ia';
import {activeNavigationHref} from '@/lib/section-navigation';
export function NavigationLinks({links,pathname,tab,label,compact=false}:{links:IaLink[];pathname:string;tab:string|null;label:string;compact?:boolean}){
 const current=activeNavigationHref(links,pathname,tab);
 return <nav aria-label={label} className={compact?'border-t border-line bg-muted/50':'border-b border-line bg-card'}><div className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6"><ul className="flex min-w-max items-center gap-1 py-2">{links.map(l=><li key={l.href}><Link href={l.href} aria-current={l.href===current?'page':undefined} title={l.description} className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${l.href===current?'bg-brand/10 font-semibold text-brand':'text-ink-soft hover:bg-muted hover:text-ink'}`}>{l.label}</Link></li>)}</ul></div></nav>;
}
