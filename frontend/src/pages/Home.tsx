import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import api from '../lib/api';
import { formatCurrency } from '../lib/format';
import type { Category, Product } from '../lib/types';
import { getGameImages, getGameTitle } from '../lib/types';

const Home = () => {
  const [games, setGames] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [gamesResponse, categoriesResponse] = await Promise.all([api.get('/products'), api.get('/categories')]);
        setGames(Array.isArray(gamesResponse.data) ? gamesResponse.data : []);
        setCategories(Array.isArray(categoriesResponse.data) ? categoriesResponse.data : []);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const hero = games.find((game) => game.isFeatured) || games[0];
  const deals = games.filter((game) => game.discountPercent > 0).slice(0, 6);
  const popular = [...games].sort((a, b) => b.popularity - a.popularity).slice(0, 8);

  if (loading) {
    return <div className="steam-panel p-8 text-[#8f98a0]">Se încarcă magazinul...</div>;
  }

  return (
    <section className="space-y-8">
      <section className="steam-panel overflow-hidden">
        <div className="relative min-h-[360px]">
          <img src="/playstore-banner.svg" alt="PlayStore" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050913]/85 via-[#050913]/35 to-transparent" />
          <div className="relative flex min-h-[360px] max-w-2xl flex-col justify-end p-7 lg:p-10">
            <img src="/playstore-logo.svg" alt="PlayStore" className="h-16 w-72 object-contain object-left" />
            <h1 className="mt-3 text-4xl font-black text-white lg:text-6xl">Jocuri digitale, comunitate si reduceri active.</h1>
            <p className="mt-4 text-base leading-7 text-[#c7d5e0]">Cumpara, adauga in wishlist, discuta cu prietenii si tine toata biblioteca intr-un singur loc.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/catalog" className="steam-button px-5 py-3">Exploreaza catalogul</Link>
              <Link to="/catalog?discounted=true" className="bg-[#223246] px-5 py-3 font-black text-white">Vezi reducerile</Link>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        {hero ? (
          <Link to={`/product/${hero.slug}`} className="steam-panel group overflow-hidden">
            <div className="relative min-h-[420px]">
              <ProductImage src={getGameImages(hero)[0]} alt={getGameTitle(hero)} className="absolute inset-0 h-full w-full" imageClassName="transition duration-500 group-hover:scale-105" loading="eager" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0b141f] via-[#0b141f]/55 to-transparent" />
              <div className="absolute bottom-0 left-0 max-w-2xl p-7 lg:p-10">
                <div className="mb-3 inline-flex bg-[#66c0f4] px-3 py-1 text-xs font-black uppercase tracking-wider text-[#07111d]">Recomandat</div>
                <h1 className="text-4xl font-black text-white lg:text-6xl">{getGameTitle(hero)}</h1>
                <p className="mt-4 line-clamp-3 text-base leading-7 text-[#c7d5e0]">{hero.shortDescription || hero.description}</p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {hero.discountPercent > 0 && <span className="bg-[#4c6b22] px-3 py-2 text-xl font-black text-[#a4d007]">-{hero.discountPercent}%</span>}
                  <span className="bg-[#0e1722]/90 px-4 py-2 text-xl font-bold text-white">{formatCurrency(hero.discountPrice ?? hero.price)}</span>
                  <span className="text-sm uppercase tracking-widest text-[#8f98a0]">{hero.genres?.map((genre) => genre.name).join(' / ')}</span>
                </div>
              </div>
            </div>
          </Link>
        ) : (
          <div className="steam-panel p-10 text-[#8f98a0]">Adaugă jocuri din panoul admin pentru a popula vitrina.</div>
        )}

        <aside className="steam-panel p-5">
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#66c0f4]">Categorii</h2>
          <div className="mt-4 grid gap-2">
            {categories.slice(0, 8).map((category) => (
              <Link key={category.id} to={`/catalog?category=${category.slug}`} className="bg-[#0e1722] px-4 py-3 font-semibold text-[#c7d5e0] transition hover:bg-[#223246] hover:text-white">
                {category.name}
              </Link>
            ))}
          </div>
        </aside>
      </div>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Oferte speciale</p>
            <h2 className="mt-1 text-2xl font-black text-white">Reduceri active</h2>
          </div>
          <Link to="/catalog?discounted=true" className="text-sm font-bold uppercase text-[#66c0f4] hover:text-white">Vezi reducerile</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(deals.length ? deals : games.slice(0, 6)).map((game) => (
            <Link key={game.id} to={`/product/${game.slug}`} className="steam-card group grid grid-cols-[150px_1fr] overflow-hidden transition hover:bg-[#223246]">
              <ProductImage src={getGameImages(game)[0]} alt={getGameTitle(game)} className="h-28" />
              <div className="p-4">
                <h3 className="line-clamp-1 font-bold text-white">{getGameTitle(game)}</h3>
                <p className="mt-1 text-xs text-[#8f98a0]">{game.developer}</p>
                <div className="mt-4 flex items-center gap-2">
                  {game.discountPercent > 0 && <span className="bg-[#4c6b22] px-2 py-1 font-black text-[#a4d007]">-{game.discountPercent}%</span>}
                  <span className="font-bold text-[#c7d5e0]">{formatCurrency(game.discountPrice ?? game.price)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Top comunitate</p>
          <h2 className="mt-1 text-2xl font-black text-white">Cele mai populare jocuri</h2>
        </div>
        <div className="grid gap-3">
          {popular.map((game, index) => (
            <Link key={game.id} to={`/product/${game.slug}`} className="steam-card grid grid-cols-[44px_84px_minmax(0,1fr)] items-center gap-3 p-3 transition hover:bg-[#223246] sm:grid-cols-[56px_96px_minmax(0,1fr)_auto] sm:gap-4">
              <span className="text-center text-lg font-black text-[#66c0f4]">#{index + 1}</span>
              <ProductImage src={getGameImages(game)[0]} alt={getGameTitle(game)} className="h-14" />
              <div className="min-w-0">
                <h3 className="truncate font-bold text-white">{getGameTitle(game)}</h3>
                <p className="truncate text-sm text-[#8f98a0]">{game.genres?.map((genre) => genre.name).join(', ')}</p>
              </div>
              <div className="col-span-3 text-right sm:col-span-1 sm:block">
                <div className="font-bold text-white">{formatCurrency(game.discountPrice ?? game.price)}</div>
                <div className="text-xs text-[#8f98a0]">{game.rating.toFixed(1)} stele</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </section>
  );
};

export default Home;
