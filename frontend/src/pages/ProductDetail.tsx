import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';
import { addToCart } from '../lib/cart';
import { formatCurrency } from '../lib/format';
import type { Product } from '../lib/types';
import { defaultAvatar, getGameImages, getGameTitle } from '../lib/types';

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [game, setGame] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const loadGame = async () => {
    if (!slug) {
      setLoading(false);
      return;
    }
    const response = await api.get(`/products/slug/${slug}`);
    setGame(response.data as Product);
    setSelectedImage(0);
    setLoading(false);
  };

  useEffect(() => {
    loadGame();
  }, [slug]);

  if (loading) {
    return <div className="steam-panel p-8 text-[#8f98a0]">Se incarca jocul...</div>;
  }

  if (!game) {
    return (
      <div className="steam-panel p-8 text-[#8f98a0]">
        Jocul nu a fost gasit. Revino la <Link to="/catalog" className="text-[#66c0f4]">catalog</Link>.
      </div>
    );
  }

  const images = getGameImages(game);
  const trailer = game.trailers?.[0];
  const displayPrice = game.discountPrice ?? game.price;
  const requirements = [
    ['Sistem de operare', game.minimumOs],
    ['Procesor', game.minimumCpu],
    ['Memorie RAM', game.minimumRam],
    ['Placa video', game.minimumGpu],
    ['Spatiu liber', game.minimumStorage],
  ].filter(([, value]) => value);

  const handleAddToCart = () => {
    addToCart(game, 1, images[selectedImage]);
    setStatusMessage('Jocul a fost adaugat in cos.');
  };

  const handleWishlist = async () => {
    await api.post('/wishlist', { gameId: game.id });
    setStatusMessage('Jocul a fost adaugat in wishlist.');
  };

  const handleReview = async (event: React.FormEvent) => {
    event.preventDefault();
    await api.post(`/reviews/game/${game.id}`, { rating: reviewRating, text: reviewText });
    setReviewText('');
    await loadGame();
  };

  const deleteReview = async () => {
    await api.delete(`/reviews/game/${game.id}`);
    await loadGame();
  };

  return (
    <section className="space-y-6">
      <Link to="/catalog" className="text-sm font-bold uppercase text-[#66c0f4] hover:text-white">Inapoi la magazin</Link>

      <div className="steam-panel overflow-hidden">
        <div className="relative min-h-[260px]">
          <ProductImage src={images[0]} alt={getGameTitle(game)} className="absolute inset-0 h-full w-full opacity-35 blur-sm" decorative />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16202d] via-[#16202d]/80 to-[#0b141f]/40" />
          <div className="relative p-6 lg:p-8">
            <h1 className="text-4xl font-black text-white lg:text-5xl">{getGameTitle(game)}</h1>
            <div className="mt-3 flex flex-wrap gap-2">
              {game.genres?.map((genre) => <span key={genre.id} className="bg-[#0e1722]/90 px-3 py-1 text-xs uppercase text-[#8f98a0]">{genre.name}</span>)}
            </div>
          </div>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <ProductImage src={images[selectedImage]} alt={getGameTitle(game)} className="aspect-video w-full border border-[#66c0f4]/10" loading="eager" />
            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2 md:grid-cols-6">
                {images.map((image, index) => (
                  <button key={image + index} onClick={() => setSelectedImage(index)} className={`border-2 ${selectedImage === index ? 'border-[#66c0f4]' : 'border-transparent'}`}>
                    <ProductImage src={image} alt={`${getGameTitle(game)} ${index + 1}`} className="h-20" />
                  </button>
                ))}
              </div>
            )}
            {trailer && (
              <div className="mt-4 overflow-hidden border border-[#66c0f4]/10 bg-black">
                <iframe title={trailer.title || `${getGameTitle(game)} trailer`} src={`https://www.youtube.com/embed/${trailer.youtubeId}`} className="aspect-video w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <p className="leading-7 text-[#c7d5e0]">{game.shortDescription || game.description}</p>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between border-b border-[#66c0f4]/10 py-2"><span className="text-[#8f98a0]">Recenzii</span><span className="font-bold text-[#66c0f4]">{game.rating.toFixed(1)} / 5</span></div>
              <div className="flex justify-between border-b border-[#66c0f4]/10 py-2"><span className="text-[#8f98a0]">Data lansarii</span><span>{new Date(game.releaseDate).toLocaleDateString('ro-MD')}</span></div>
              <div className="flex justify-between border-b border-[#66c0f4]/10 py-2"><span className="text-[#8f98a0]">Dezvoltator</span><span>{game.developer}</span></div>
              <div className="flex justify-between border-b border-[#66c0f4]/10 py-2"><span className="text-[#8f98a0]">Editor</span><span>{game.publisher}</span></div>
            </div>
          </aside>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#66c0f4]/10 bg-[#0e1722] p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-lg font-bold text-white">Cumpara {getGameTitle(game)}</div>
            {game.promotionExpiresAt && <div className="text-xs text-[#8f98a0]">Promotia expira la {new Date(game.promotionExpiresAt).toLocaleDateString('ro-MD')}</div>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {game.discountPercent > 0 && <span className="bg-[#4c6b22] px-3 py-2 text-xl font-black text-[#a4d007]">-{game.discountPercent}%</span>}
            <div className="bg-black/40 px-4 py-2 text-right">
              {game.discountPrice && <div className="text-xs text-[#8f98a0] line-through">{formatCurrency(game.price)}</div>}
              <div className="font-bold text-white">{formatCurrency(displayPrice)}</div>
            </div>
            <button onClick={handleAddToCart} className="steam-green px-5 py-3 font-black">Adauga in cos</button>
            {user && <button onClick={handleWishlist} className="bg-[#223246] px-5 py-3 font-black text-white">Wishlist</button>}
          </div>
        </div>
        {statusMessage && <div className="px-5 pb-5 text-sm font-semibold text-[#a4d007]">{statusMessage}</div>}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
        <section className="steam-panel p-6">
          <h2 className="text-xl font-black uppercase text-white">Despre joc</h2>
          <p className="mt-4 whitespace-pre-line leading-7 text-[#c7d5e0]">{game.description}</p>
        </section>

        <section className="steam-panel p-6">
          <h2 className="text-xl font-black uppercase text-white">Cerinte de sistem</h2>
          <div className="mt-4 grid gap-2">
            {requirements.length > 0 ? requirements.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[150px_1fr] gap-4 border-b border-[#66c0f4]/10 py-2 text-sm">
                <span className="text-[#8f98a0]">{label}</span>
                <span>{value}</span>
              </div>
            )) : <p className="text-[#8f98a0]">Cerintele nu au fost completate inca.</p>}
          </div>
        </section>
      </div>

      <section className="steam-panel p-6">
        <h2 className="text-xl font-black uppercase text-white">Comentarii si rating</h2>
        {user && (
          <form onSubmit={handleReview} className="mt-4 grid gap-3">
            <div className="flex items-center gap-3">
              <label className="text-sm font-bold uppercase text-[#8f98a0]">Rating</label>
              <select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))} className="steam-input px-3 py-2">
                {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} stele</option>)}
              </select>
            </div>
            <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} className="steam-input px-4 py-3" rows={4} placeholder="Scrie comentariul tau..." required />
            <button className="steam-button w-fit px-5 py-3">Publica review</button>
          </form>
        )}
        <div className="mt-5 grid gap-3">
          {(game.reviews || []).map((review) => (
            <article key={review.id} className="bg-[#0e1722] p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <ProductImage src={review.user?.avatarUrl || defaultAvatar} alt={review.user?.nickname || 'Utilizator'} className="h-11 w-11" />
                  <div className="min-w-0">
                    <div className="truncate font-bold text-white">{review.user?.nickname || review.user?.firstName || 'Utilizator'}</div>
                    <div className="text-xs text-[#8f98a0]">{new Date(review.createdAt).toLocaleString('ro-MD')} · {review.rating}/5 stele</div>
                  </div>
                </div>
                {review.user?.id === user?.id && <button onClick={deleteReview} className="shrink-0 bg-[#223246] px-3 py-2 text-sm">Sterge</button>}
              </div>
              <p className="mt-3 break-words text-[#c7d5e0]">{review.text}</p>
            </article>
          ))}
          {(game.reviews || []).length === 0 && <p className="text-[#8f98a0]">Nu exista recenzii inca.</p>}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {[
          ['Jocuri similare', game.similarGames || []],
          ['Acelasi gen', game.sameGenreGames || []],
          ['Acelasi publisher', game.samePublisherGames || []],
        ].map(([title, items]) => (
          <section key={title as string} className="steam-panel p-6">
            <h2 className="text-lg font-black uppercase text-white">{title as string}</h2>
            <div className="mt-4 grid gap-3">
              {(items as Product[]).slice(0, 4).map((item) => (
                <Link key={item.id} to={`/product/${item.slug}`} className="grid grid-cols-[72px_1fr] gap-3 bg-[#0e1722] p-3">
                  <ProductImage src={getGameImages(item)[0]} alt={getGameTitle(item)} className="h-16" />
                  <div>
                    <div className="font-bold text-white">{getGameTitle(item)}</div>
                    <div className="text-sm text-[#a4d007]">{formatCurrency(item.discountPrice ?? item.price)}</div>
                  </div>
                </Link>
              ))}
              {(items as Product[]).length === 0 && <p className="text-[#8f98a0]">Nu exista recomandari.</p>}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
};

export default ProductDetail;
