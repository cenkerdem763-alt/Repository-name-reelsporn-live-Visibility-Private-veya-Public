import type { Title } from "@/data/content";
export function normalizeCatalogueText(value:string){return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");}
export function riskyDiscoveryLabel(value:string){return /\b(ifsa|ifsalar|leak|leaked|leaks|gizli cekim|izinsiz|sizdirilmis)\b/.test(normalizeCatalogueText(value));}
export function isCatalogueDiscoverable(item: Title){return ![item.title,...item.genres].some(riskyDiscoveryLabel);}
export function addedDate(item: Pick<Title,"createdAt">){if(!item.createdAt)return null;const value=new Date(item.createdAt);return Number.isFinite(value.getTime())?value:null;}
export function compareNewest(a:Title,b:Title){return (addedDate(b)?.getTime()||0)-(addedDate(a)?.getTime()||0);}
