import { useEffect, useMemo, useState } from 'react';
import ProductImage from '../components/ProductImage';
import api from '../lib/api';
import { formatCurrency } from '../lib/format';
import type { Category, Genre, Order, OrderStatus, Product } from '../lib/types';
import { getGameImages, getGameTitle } from '../lib/types';

type GameFormState = {
  id: string | null;
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  mainImage: string;
  galleryImages: string;
  trailerYoutubeId: string;
  price: string;
  discountPrice: string;
  discountPercent: string;
  promotionExpiresAt: string;
  publisher: string;
  developer: string;
  releaseDate: string;
  rating: string;
  popularity: string;
  categoryId: string;
  genreIds: string[];
  minimumOs: string;
  minimumCpu: string;
  minimumRam: string;
  minimumGpu: string;
  minimumStorage: string;
  isFeatured: boolean;
  isAvailable: boolean;
};

type CategoryFormState = {
  id: string | null;
  name: string;
  slug: string;
  description: string;
};

type PromoCode = {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED' | 'WALLET';
  value: number;
  expiresAt: string;
  maxUses?: number | null;
  usedCount: number;
  isActive: boolean;
};

type PromoFormState = {
  code: string;
  type: 'PERCENT' | 'FIXED' | 'WALLET';
  value: string;
  expiresAt: string;
  maxUses: string;
};

const emptyGameForm = (): GameFormState => ({
  id: null,
  title: '',
  slug: '',
  description: '',
  shortDescription: '',
  mainImage: '',
  galleryImages: '',
  trailerYoutubeId: '',
  price: '',
  discountPrice: '',
  discountPercent: '0',
  promotionExpiresAt: '',
  publisher: '',
  developer: '',
  releaseDate: '',
  rating: '0',
  popularity: '0',
  categoryId: '',
  genreIds: [],
  minimumOs: '',
  minimumCpu: '',
  minimumRam: '',
  minimumGpu: '',
  minimumStorage: '',
  isFeatured: false,
  isAvailable: true,
});

const emptyCategoryForm = (): CategoryFormState => ({ id: null, name: '', slug: '', description: '' });
const emptyPromoForm = (): PromoFormState => ({ code: '', type: 'PERCENT', value: '', expiresAt: '', maxUses: '' });
const statusOptions: OrderStatus[] = ['PENDING', 'PAID', 'COMPLETED', 'CANCELLED', 'REFUNDED'];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<'games' | 'categories' | 'orders' | 'promos'>('games');
  const [games, setGames] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [gameForm, setGameForm] = useState<GameFormState>(emptyGameForm());
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(emptyCategoryForm());
  const [promoForm, setPromoForm] = useState<PromoFormState>(emptyPromoForm());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    const [gamesResponse, categoriesResponse, genresResponse, ordersResponse, promosResponse] = await Promise.all([
      api.get('/products'),
      api.get('/categories'),
      api.get('/genres'),
      api.get('/orders'),
      api.get('/promos'),
    ]);
    setGames(Array.isArray(gamesResponse.data) ? gamesResponse.data : []);
    setCategories(Array.isArray(categoriesResponse.data) ? categoriesResponse.data : []);
    setGenres(Array.isArray(genresResponse.data) ? genresResponse.data : []);
    setOrders(Array.isArray(ordersResponse.data) ? ordersResponse.data : []);
    setPromos(Array.isArray(promosResponse.data) ? promosResponse.data : []);
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await loadData();
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  const stats = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    const sold = orders.reduce((sum, order) => sum + order.orderItems.reduce((inner, item) => inner + item.quantity, 0), 0);
    return [
      ['Jocuri', games.length],
      ['Utilizatori activi', '-'],
      ['Jocuri vândute', sold],
      ['Venit total', formatCurrency(revenue)],
    ];
  }, [games.length, orders]);

  const beginEditGame = (game: Product) => {
    const images = getGameImages(game).filter((image) => image !== game.mainImage);
    setActiveTab('games');
    setGameForm({
      id: game.id,
      title: getGameTitle(game),
      slug: game.slug,
      description: game.description,
      shortDescription: game.shortDescription || '',
      mainImage: game.mainImage,
      galleryImages: images.join('\n'),
      trailerYoutubeId: game.trailers?.[0]?.youtubeId || '',
      price: String(game.price),
      discountPrice: game.discountPrice ? String(game.discountPrice) : '',
      discountPercent: String(game.discountPercent || 0),
      promotionExpiresAt: game.promotionExpiresAt ? game.promotionExpiresAt.slice(0, 10) : '',
      publisher: game.publisher,
      developer: game.developer,
      releaseDate: game.releaseDate.slice(0, 10),
      rating: String(game.rating || 0),
      popularity: String(game.popularity || 0),
      categoryId: game.categoryId || game.category?.id || '',
      genreIds: game.genres?.map((genre) => genre.id) || [],
      minimumOs: game.minimumOs || '',
      minimumCpu: game.minimumCpu || '',
      minimumRam: game.minimumRam || '',
      minimumGpu: game.minimumGpu || '',
      minimumStorage: game.minimumStorage || '',
      isFeatured: game.isFeatured,
      isAvailable: game.isAvailable,
    });
  };

  const handleSubmitGame = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');

    const galleryImages = gameForm.galleryImages.split('\n').map((value) => value.trim()).filter(Boolean);
    const payload = {
      title: gameForm.title.trim(),
      slug: gameForm.slug.trim(),
      description: gameForm.description.trim(),
      shortDescription: gameForm.shortDescription.trim() || undefined,
      mainImage: gameForm.mainImage.trim(),
      galleryImages,
      trailerYoutubeId: gameForm.trailerYoutubeId.trim() || undefined,
      price: Number(gameForm.price),
      discountPrice: gameForm.discountPrice ? Number(gameForm.discountPrice) : null,
      discountPercent: Number(gameForm.discountPercent || 0),
      promotionExpiresAt: gameForm.promotionExpiresAt || null,
      publisher: gameForm.publisher.trim(),
      developer: gameForm.developer.trim(),
      releaseDate: gameForm.releaseDate,
      rating: Number(gameForm.rating || 0),
      popularity: Number(gameForm.popularity || 0),
      categoryId: gameForm.categoryId,
      genreIds: gameForm.genreIds,
      minimumOs: gameForm.minimumOs || undefined,
      minimumCpu: gameForm.minimumCpu || undefined,
      minimumRam: gameForm.minimumRam || undefined,
      minimumGpu: gameForm.minimumGpu || undefined,
      minimumStorage: gameForm.minimumStorage || undefined,
      isFeatured: gameForm.isFeatured,
      isAvailable: gameForm.isAvailable,
    };

    try {
      if (gameForm.id) {
        await api.patch(`/products/${gameForm.id}`, payload);
        setMessage('Jocul a fost actualizat.');
      } else {
        await api.post('/products', payload);
        setMessage('Jocul a fost creat.');
      }
      setGameForm(emptyGameForm());
      await loadData();
    } catch {
      setMessage('Jocul nu a putut fi salvat. Verifică valorile formularului.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = { name: categoryForm.name.trim(), slug: categoryForm.slug.trim(), description: categoryForm.description.trim() || null };
      if (categoryForm.id) await api.patch(`/categories/${categoryForm.id}`, payload);
      else await api.post('/categories', payload);
      setCategoryForm(emptyCategoryForm());
      await loadData();
      setMessage('Categoria a fost salvată.');
    } catch {
      setMessage('Categoria nu a putut fi salvată.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    if (!window.confirm('Ștergi acest joc?')) return;
    await api.delete(`/products/${gameId}`);
    await loadData();
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    await api.patch(`/orders/${orderId}/status`, { status });
    await loadData();
  };

  const handleSubmitPromo = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post('/promos', {
        code: promoForm.code,
        type: promoForm.type,
        value: Number(promoForm.value),
        expiresAt: promoForm.expiresAt,
        maxUses: promoForm.maxUses ? Number(promoForm.maxUses) : undefined,
      });
      setPromoForm(emptyPromoForm());
      setMessage('Codul promo a fost creat.');
      await loadData();
    } catch {
      setMessage('Codul promo nu a putut fi creat.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="surface rounded-[30px] p-6">Se încarcă dashboard-ul...</div>;
  }

  return (
    <section className="space-y-6 lg:space-y-8">
      <div className="surface rounded-[32px] p-6 lg:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-700">Administrare</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950 lg:text-4xl">Dashboard magazin jocuri</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-slate-50 p-4 text-center">
              <div className="text-2xl font-bold text-slate-950">{value}</div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
            </div>
          ))}
        </div>
        {message && <p className="mt-5 rounded-2xl bg-cyan-50 px-4 py-3 text-sm font-semibold text-cyan-800">{message}</p>}
      </div>

      <div className="flex flex-wrap gap-3">
        {[
          ['games', 'Jocuri'],
          ['categories', 'Categorii'],
          ['orders', 'Comenzi'],
          ['promos', 'Promo codes'],
        ].map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab as 'games' | 'categories' | 'orders' | 'promos')} className={`rounded-full px-5 py-3 text-sm font-semibold transition ${activeTab === tab ? 'bg-slate-950 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400'}`}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'games' && (
        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <form onSubmit={handleSubmitGame} className="surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-2xl font-semibold text-slate-950">{gameForm.id ? 'Editează joc' : 'Adaugă joc'}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <input value={gameForm.title} onChange={(event) => setGameForm({ ...gameForm, title: event.target.value })} placeholder="Titlu joc" className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" required />
              <input value={gameForm.slug} onChange={(event) => setGameForm({ ...gameForm, slug: event.target.value })} placeholder="slug-joc" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input value={gameForm.mainImage} onChange={(event) => setGameForm({ ...gameForm, mainImage: event.target.value })} placeholder="Imagine principală URL" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input value={gameForm.publisher} onChange={(event) => setGameForm({ ...gameForm, publisher: event.target.value })} placeholder="Editor" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input value={gameForm.developer} onChange={(event) => setGameForm({ ...gameForm, developer: event.target.value })} placeholder="Dezvoltator" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input type="number" min="0" value={gameForm.price} onChange={(event) => setGameForm({ ...gameForm, price: event.target.value })} placeholder="Preț MDL" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input type="number" min="0" value={gameForm.discountPrice} onChange={(event) => setGameForm({ ...gameForm, discountPrice: event.target.value })} placeholder="Preț redus MDL" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input type="number" min="0" max="100" value={gameForm.discountPercent} onChange={(event) => setGameForm({ ...gameForm, discountPercent: event.target.value })} placeholder="Reducere %" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input type="date" value={gameForm.promotionExpiresAt} onChange={(event) => setGameForm({ ...gameForm, promotionExpiresAt: event.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" />
              <input type="date" value={gameForm.releaseDate} onChange={(event) => setGameForm({ ...gameForm, releaseDate: event.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <select value={gameForm.categoryId} onChange={(event) => setGameForm({ ...gameForm, categoryId: event.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" required>
                <option value="">Selectează categoria</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
              <select multiple value={gameForm.genreIds} onChange={(event) => setGameForm({ ...gameForm, genreIds: Array.from(event.target.selectedOptions).map((option) => option.value) })} className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2">
                {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
              </select>
              <textarea value={gameForm.shortDescription} onChange={(event) => setGameForm({ ...gameForm, shortDescription: event.target.value })} placeholder="Descriere scurtă" rows={2} className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" />
              <textarea value={gameForm.description} onChange={(event) => setGameForm({ ...gameForm, description: event.target.value })} placeholder="Descriere completă" rows={5} className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" required />
              <textarea value={gameForm.galleryImages} onChange={(event) => setGameForm({ ...gameForm, galleryImages: event.target.value })} placeholder="Screenshot-uri, câte un URL pe linie" rows={4} className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" />
              <input value={gameForm.trailerYoutubeId} onChange={(event) => setGameForm({ ...gameForm, trailerYoutubeId: event.target.value })} placeholder="YouTube video ID trailer" className="rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2" />
              {[
                ['minimumOs', 'Sistem de operare'],
                ['minimumCpu', 'Procesor'],
                ['minimumRam', 'Memorie RAM'],
                ['minimumGpu', 'Placă video'],
                ['minimumStorage', 'Spațiu liber'],
              ].map(([key, placeholder]) => (
                <input key={key} value={gameForm[key as keyof GameFormState] as string} onChange={(event) => setGameForm({ ...gameForm, [key]: event.target.value })} placeholder={placeholder} className="rounded-2xl border border-slate-200 px-4 py-3" />
              ))}
              <label className="flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={gameForm.isFeatured} onChange={(event) => setGameForm({ ...gameForm, isFeatured: event.target.checked })} />
                Recomandat
              </label>
              <label className="flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={gameForm.isAvailable} onChange={(event) => setGameForm({ ...gameForm, isAvailable: event.target.checked })} />
                Disponibil
              </label>
            </div>
            <button type="submit" disabled={busy} className="mt-6 w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:opacity-50">
              {busy ? 'Se salvează...' : gameForm.id ? 'Actualizează jocul' : 'Creează jocul'}
            </button>
          </form>

          <div className="surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-2xl font-semibold text-slate-950">Jocuri</h2>
            <div className="mt-5 space-y-4">
              {games.map((game) => {
                const image = getGameImages(game)[0];
                return (
                  <article key={game.id} className="rounded-[24px] border border-slate-200 bg-white p-4">
                    <div className="flex gap-4">
                      <ProductImage src={image} alt={getGameTitle(game)} className="h-24 w-24 shrink-0 rounded-2xl" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-semibold text-slate-950">{getGameTitle(game)}</h3>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{game.description}</p>
                        <div className="mt-2 text-sm font-semibold text-slate-950">{formatCurrency(game.discountPrice ?? game.price)}</div>
                      </div>
                      <div className="flex shrink-0 flex-col gap-2">
                        <button type="button" onClick={() => beginEditGame(game)} className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold">Editează</button>
                        <button type="button" onClick={() => handleDeleteGame(game.id)} className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Șterge</button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <form onSubmit={handleSubmitCategory} className="surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-2xl font-semibold text-slate-950">Categorie</h2>
            <div className="mt-6 space-y-4">
              <input value={categoryForm.name} onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })} placeholder="Nume categorie" className="w-full rounded-2xl border border-slate-200 px-4 py-3" required />
              <input value={categoryForm.slug} onChange={(event) => setCategoryForm({ ...categoryForm, slug: event.target.value })} placeholder="categorie-slug" className="w-full rounded-2xl border border-slate-200 px-4 py-3" required />
              <textarea value={categoryForm.description} onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })} placeholder="Descriere" rows={4} className="w-full rounded-2xl border border-slate-200 px-4 py-3" />
              <button type="submit" disabled={busy} className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white">Salvează categoria</button>
            </div>
          </form>
          <div className="surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-2xl font-semibold text-slate-950">Categorii</h2>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {categories.map((category) => (
                <button key={category.id} type="button" onClick={() => setCategoryForm({ id: category.id, name: category.name, slug: category.slug, description: category.description || '' })} className="rounded-2xl border border-slate-200 bg-white p-4 text-left">
                  <div className="font-semibold text-slate-950">{category.name}</div>
                  <div className="text-sm text-slate-500">{category.slug}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="surface rounded-[30px] p-6 lg:p-8">
          <h2 className="text-2xl font-semibold text-slate-950">Comenzi</h2>
          <div className="mt-6 space-y-4">
            {orders.map((order) => (
              <article key={order.id} className="rounded-[24px] border border-slate-200 bg-white p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{order.status}</div>
                    <h3 className="mt-1 text-lg font-semibold text-slate-950">{order.customerName}</h3>
                    <div className="text-sm text-slate-500">{order.customerEmail}</div>
                    <div className="mt-2 text-2xl font-bold text-slate-950">{formatCurrency(order.totalAmount)}</div>
                  </div>
                  <select value={order.status} onChange={(event) => handleOrderStatus(order.id, event.target.value as OrderStatus)} className="rounded-2xl border border-slate-200 px-4 py-3 text-sm">
                    {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </div>
                <div className="mt-4 grid gap-3">
                  {order.orderItems.map((item) => {
                    const game = item.game || item.product;
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                        <div className="font-semibold text-slate-950">{game ? getGameTitle(game) : 'Joc'}</div>
                        <div>{item.quantity} x {formatCurrency(item.price)}</div>
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'promos' && (
        <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <form onSubmit={handleSubmitPromo} className="surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-2xl font-semibold text-slate-950">Cod promo</h2>
            <div className="mt-6 grid gap-4">
              <input value={promoForm.code} onChange={(event) => setPromoForm({ ...promoForm, code: event.target.value.toUpperCase() })} placeholder="SUMMER2026 / TEST1000" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <select value={promoForm.type} onChange={(event) => setPromoForm({ ...promoForm, type: event.target.value as PromoFormState['type'] })} className="rounded-2xl border border-slate-200 px-4 py-3">
                <option value="PERCENT">Reducere procentuala</option>
                <option value="FIXED">Reducere suma fixa</option>
                <option value="WALLET">Adaugare bani in portofel</option>
              </select>
              <input type="number" min="0" value={promoForm.value} onChange={(event) => setPromoForm({ ...promoForm, value: event.target.value })} placeholder="Valoare, ex. 50 sau 1000" className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input type="date" value={promoForm.expiresAt} onChange={(event) => setPromoForm({ ...promoForm, expiresAt: event.target.value })} className="rounded-2xl border border-slate-200 px-4 py-3" required />
              <input type="number" min="1" value={promoForm.maxUses} onChange={(event) => setPromoForm({ ...promoForm, maxUses: event.target.value })} placeholder="Numar maxim utilizari" className="rounded-2xl border border-slate-200 px-4 py-3" />
              <button disabled={busy} className="rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:opacity-50">Creeaza cod</button>
            </div>
          </form>
          <div className="surface rounded-[30px] p-6 lg:p-8">
            <h2 className="text-2xl font-semibold text-slate-950">Coduri existente</h2>
            <div className="mt-5 grid gap-3">
              {promos.map((promo) => (
                <div key={promo.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-950">{promo.code}</div>
                      <div className="text-sm text-slate-500">{promo.type} · {promo.value} · expira {new Date(promo.expiresAt).toLocaleDateString('ro-MD')}</div>
                    </div>
                    <div className="text-sm font-semibold text-slate-700">{promo.usedCount}/{promo.maxUses || 'nelimitat'} utilizari</div>
                  </div>
                </div>
              ))}
              {promos.length === 0 && <p className="text-slate-500">Nu exista coduri promo.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminDashboard;
