import { useApp } from "@/contexts/AppContext";
import { ContentCard } from "@/components/streamtr/ContentCard";
import { useAllTitles } from "@/hooks/useContent";

export default function Listem() {
  const { watchlist, favorites, likedTitles } = useApp();
  const { data: titles = [] } = useAllTitles();
  const list = titles.filter((t) => watchlist.includes(t.id));
  const favs = titles.filter((t) => favorites.includes(t.id));
  const liked = titles.filter((t) => likedTitles.includes(t.id));

  return (
    <div className="pt-24 px-4 md:px-10 pb-20 space-y-12">
      <section>
        <h1 className="text-3xl font-bold mb-2">Listem</h1>
        <p className="mb-6 text-sm text-muted-foreground">Listelerin ve beğenilerin bu cihazda saklanır.</p>
        {list.length === 0 ? (
          <p className="text-muted-foreground">Henüz listenizde içerik yok. + ile içerik ekleyebilirsiniz.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {list.map((t) => <ContentCard key={t.id} item={t} />)}
          </div>
        )}
      </section>
      <section>
        <h2 className="text-2xl font-bold mb-6">Favoriler</h2>
        {favs.length === 0 ? (
          <p className="text-muted-foreground">Henüz favorilediğin içerik yok.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {favs.map((t) => <ContentCard key={t.id} item={t} />)}
          </div>
        )}
      </section>
      <section>
        <h2 className="text-2xl font-bold mb-6">Beğenilenler</h2>
        {liked.length === 0 ? (
          <p className="text-muted-foreground">Henüz beğendiğin içerik yok.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {liked.map((t) => <ContentCard key={t.id} item={t} />)}
          </div>
        )}
      </section>
    </div>
  );
}
