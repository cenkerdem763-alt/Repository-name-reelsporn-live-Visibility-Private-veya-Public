import { useEffect, useState, useRef, type FormEvent } from "react";
import { MessageCircle, Flag, Reply } from "lucide-react";

type Entry = {automated?:boolean;id:string;parent_id:string|null;nickname:string;body:string;created_at:string};
const base="https://reels-liveadmin.xyz/api/comments/";
const field="block w-full min-w-0 rounded-xl border border-white/15 bg-black/25 px-3 py-3 text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-400";

export function Comments({video}:{video:string}){
 const match=/^liveadmin-([1-9]\d*)$/.exec(video);
 return match?<Thread key={video} id={match[1]}/>:null;
}
function Thread({id}:{id:string}){
 const [rows,setRows]=useState<Entry[]>([]);
 const [status,msg]=useState(""),[failure,fail]=useState(false),[pending,wait]=useState(false);
 const [reply,to]=useState<Entry|null>(null),[reported,mark]=useState<string[]>([]);
 const input=useRef<HTMLTextAreaElement>(null);
 const url=base+id;
 async function load(signal?:AbortSignal){
   try{
    const r=await fetch(url,{signal,credentials:"omit",cache:"no-store"});
    if(!r.ok)throw Error();
    const data=await r.json();
    if(!Array.isArray(data))throw Error();
    setRows(data);fail(false);
   }catch{if(!signal?.aborted)fail(true)}
 }
 useEffect(()=>{const c=new AbortController();void load(c.signal);return ()=>c.abort()},[id]);
 async function post(path:string,data:object){
   const r=await fetch(url+path,{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
   if(!r.ok)throw Error((await r.json().catch(()=>null))?.error||"İşlem tamamlanamadı.");
 }
 async function send(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(pending)return;
   const form=e.currentTarget,f=new FormData(form);
   wait(true);msg("");
   try{
    await post("",{nickname:String(f.get("nickname")).trim(),body:String(f.get("body")).trim(),parent:reply?.id||null});
    form.reset();to(null);msg("Yorumun incelemeye alındı. Onaylandığında burada görünecek.");
   }catch(e){msg(e instanceof TypeError?"Bağlantı kurulamadı. Tekrar dene.":(e as Error).message)}finally{wait(false)}
 }
 async function report(c:Entry){
   if(pending||!confirm("Bu yorum yöneticiye bildirilsin mi?"))return;
   wait(true);
   try{await post("/report/"+c.id,{});mark(old=>[...old,c.id]);msg("Yorum inceleme için bildirildi.")}
   catch{msg("Bildirim gönderilemedi. Tekrar dene.")}finally{wait(false)}
 }
 const humanCount=rows.filter(r=>!r.automated).length;
 function row(c:Entry){
   return <article key={c.id} className="mt-3 min-w-0 rounded-xl bg-white/[0.035] px-4 py-3">
    <header className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
      <strong className="break-all text-sm text-zinc-100">{c.automated?c.nickname.split(" · ")[0]:c.nickname}</strong>
      {c.automated&&<span className="rounded-full border border-purple-300/20 bg-purple-300/10 px-2 py-1 text-purple-200">Otomatik · Sohbet başlatıcı</span>}
      <time dateTime={c.created_at}>{new Date(c.created_at).toLocaleDateString("tr-TR")}</time>
      <button onClick={()=>report(c)} disabled={pending||reported.includes(c.id)} className="ml-auto inline-flex items-center gap-1 py-2"><Flag size={13}/>{reported.includes(c.id)?"Bildirildi":"Bildir"}</button>
    </header>
    <p className="break-words text-sm leading-6 text-zinc-200">{c.body}</p>
    {!c.parent_id&&<button className="mt-2 inline-flex items-center gap-1 py-1 text-xs text-purple-300" onClick={()=>{to(c);input.current?.focus()}}><Reply size={14}/>Yanıtla</button>}
   </article>
 }
 return <section aria-label="Yorumlar" className="mt-5 min-w-0 rounded-2xl border border-white/10 bg-[#110f16] p-4 text-white sm:p-5">
   <h2 className="flex items-center gap-2 font-semibold"><MessageCircle size={18}/>Yorumlar {humanCount>0&&<span className="text-xs text-zinc-400">({humanCount})</span>}</h2>
   <p className="mt-2 text-xs leading-5 text-zinc-400">Yorumlar onaydan sonra yayımlanır. Kişisel bilgi, bağlantı veya iletişim adresi paylaşma.</p>
   <form className="mt-4 space-y-3" onSubmit={send}>
    <input className={field} name="nickname" autoComplete="off" required minLength={2} maxLength={24} aria-label="Takma ad" placeholder="Takma ad"/>
    {reply&&<div className="flex justify-between gap-2 text-sm text-purple-200"><span>{reply.nickname} adlı kullanıcıya yanıt</span><button type="button" onClick={()=>to(null)}>Vazgeç</button></div>}
    <textarea ref={input} className={field} rows={3} name="body" required minLength={3} maxLength={500} aria-label="Yorumun" placeholder="Yorumunu yaz…"/>
    <button disabled={pending} className="rounded-xl bg-purple-200 px-5 py-3 text-sm font-bold text-zinc-950 disabled:opacity-50">{pending?"Gönderiliyor…":reply?"Yanıtı gönder":"Yorumu gönder"}</button>
    <p className="text-sm text-purple-200" role="status">{status}</p>
   </form>
   {failure&&<button className="text-sm underline" onClick={()=>load()}>Yorumlar yüklenemedi. Tekrar dene</button>}
   {rows.filter(c=>!c.parent_id).map(c=><div key={c.id}>{row(c)}<div className="ml-4 border-l border-white/10 pl-3">{rows.filter(r=>r.parent_id===c.id).map(row)}</div></div>)}
 </section>
}
