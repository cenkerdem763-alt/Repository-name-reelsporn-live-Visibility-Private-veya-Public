import { Link } from "react-router-dom";
import type { Title } from "@/data/content";
import { rankedTags, hasSection, tagLabelFromSlug, sections } from "@/lib/catalogSeo";

export function CatalogLinks({items}:{items:Title[]}) {
  const tags = rankedTags(items).slice(0,12);
  return <section className="mt-7 border-t border-white/10 py-6 text-sm leading-6 text-zinc-400">
    <h2 className="mb-2 text-base font-semibold text-white">Katalogda keşfet</h2>
    <p className="max-w-2xl">{sections.home[1]}</p>
    <nav aria-label="Kategoriler ve etiketler" className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
      {Object.entries(sections).filter(([k])=>k!=="home"&&hasSection(k,items)).map(([k,[name]])=>
        <Link className="text-zinc-200 hover:underline" key={k} to={"/"+k}>{name.split(/ - | [|] /)[0]}</Link>)}
      {tags.map(([t,count])=><Link className="text-purple-300 hover:underline" key={t} to={"/etiket/"+t}>#{tagLabelFromSlug(t)} <span className="text-xs text-zinc-400">({count})</span></Link>)}
    </nav>
  </section>;
}
