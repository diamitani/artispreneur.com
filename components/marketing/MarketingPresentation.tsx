"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { hasMusicMarketingTheme } from "@/lib/marketing-theme";
import "@/app/(marketing)/music-marketing.css";
export function MarketingPresentation({children}:{children:ReactNode}){
 const path=usePathname();
 return <div className="marketing-presentation" data-music-theme={hasMusicMarketingTheme(path)}>{children}</div>;
}
