import type { Title } from "@/data/content";
import { addedDate } from "@/lib/catalogueMetadata";
export function AddedDate({item,label=false,className=""}:{item:Title;label?:boolean;className?:string}){
 const date=addedDate(item);if(!date)return null;
 return <time className={`tabular-nums ${className}`} dateTime={date.toISOString()} title="Kataloğa eklenme tarihi">{label?"Eklenme: ":""}{new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"short",year:"numeric",timeZone:"Europe/Istanbul"}).format(date)}</time>;
}
