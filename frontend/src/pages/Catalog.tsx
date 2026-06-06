import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProductImage from '../components/ProductImage';
import api from '../lib/api';
import { formatCurrency } from '../lib/format';
import type { Category, Genre, Product } from '../lib/types';
import { getGameImages, getGameTitle } from '../lib/types';

const PRODUCTS_PER_PAGE = 12;

const Catalog = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [games, setGames] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'all');
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get('genre') || 'all');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest');
  const [discountOnly, setDiscountOnly] = useState(searchParams.get('discounted') === 'true');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [gamesResponse, categoriesResponse, genresResponse] = await Promise.all([
          api.get('/products'),
          api.get('/categories'),
          api.get('/genres'),
        ]);
        setGames(Array.isArray(gamesResponse.data) ? gamesResponse.data : []);
        setCategories(Array.isArray(categoriesResponse.data) ? categoriesResponse.data : []);
        setGenres(Array.isArray(genresResponse.data) ? genresResponse.data : []);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedGenre, sortBy, discountOnly]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedGenre !== 'all') params.set('genre', selectedGenre);
    if (sortBy !== 'newest') params.set('sort', sortBy);
    if (discountOnly) params.set('discounted', 'true');
    setSearchParams(params);
  }, [discountOnly, searchQuery, selectedCategory, selectedGenre, setSearchParams, sortBy]);

  const filteredGames = useMemo(() => {
    return [...games]
      .filter((game) => {
        const query = searchQuery.trim().toLowerCase();
        const searchable = [getGameTitle(game), game.developer, game.publisher, game.description, ...(game.genres || []).map((genre) => genre.name)]
          .join(' ')
          .toLowerCase();
        return (
          (!query || searchable.includes(query)) &&
          (selectedCategory === 'all' || game.category?.slug === selectedCategory) &&
          (selectedGenre === 'all' || game.genres?.some((genre) => genre.slug === selectedGenre)) &&
          (!discountOnly || game.discountPercent > 0)
        );
      })
      .sort((left, right) => {
        if (sortBy === 'price-asc') return (left.discountPrice ?? left.price) - (right.discountPrice ?? right.price);
        if (sortBy === 'price-desc') return (right.discountPrice ?? right.price) - (left.discountPrice ?? left.price);
        if (sortBy === 'popular') return right.popularity - left.popularity;
        if (sortBy === 'release') return new Date(right.releaseDate).getTime() - new Date(left.releaseDate).getTime();
        if (sortBy === 'rating') return right.rating - left.rating;
        if (sortBy === 'discount') return right.discountPercent - left.discountPercent;
        return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
      });
  }, [discountOnly, games, searchQuery, selectedCategory, selectedGenre, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredGames.length / PRODUCTS_PER_PAGE));
  const paginatedGames = filteredGames.slice((currentPage - 1) * PRODUCTS_PER_PAGE, currentPage * PRODUCTS_PER_PAGE);

  if (loading) {
    return <div className="steam-panel p-8 text-[#8f98a0]">Se încarcă catalogul...</div>;
  }

  return (
    <section className="space-y-5">
      <div className="steam-panel p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#66c0f4]">Magazin</p>
            <h1 className="mt-1 text-3xl font-black text-white">Catalog jocuri</h1>
          </div>
          <div className="text-sm text-[#8f98a0]">{filteredGames.length} rezultate</div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
          <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Caută după joc, gen, dezvoltator..." className="steam-input px-4 py-3" />
          <select value={selectedGenre} onChange={(event) => setSelectedGenre(event.target.value)} className="steam-input px-4 py-3">
            <option value="all">Toate genurile</option>
            {genres.map((genre) => <option key={genre.id} value={genre.slug}>{genre.name}</option>)}
          </select>
          <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="steam-input px-4 py-3">
            <option value="all">Toate categoriile</option>
            {categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </select>
          <select value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="steam-input px-4 py-3">
            <option value="newest">Cele mai noi</option>
            <option value="popular">Popularitate</option>
            <option value="release">Data lansării</option>
            <option value="rating">Rating</option>
            <option value="discount">Reducere</option>
            <option value="price-asc">Preț crescător</option>
            <option value="price-desc">Preț descrescător</option>
          </select>
          <label className="flex items-center justify-center gap-2 bg-[#0e1722] px-4 py-3 text-sm font-bold text-[#c7d5e0]">
            <input type="checkbox" checked={discountOnly} onChange={(event) => setDiscountOnly(event.target.checked)} />
            Reduceri
          </label>
        </div>
      </div>

      <div className="grid gap-3">
        {paginatedGames.map((game) => (
          <Link key={game.id} to={`/product/${game.slug}`} className="steam-card grid grid-cols-[120px_1fr] overflow-hidden transition hover:bg-[#223246] md:grid-cols-[210px_1fr_170px]">
            <ProductImage src={getGameImages(game)[0]} alt={getGameTitle(game)} className="h-32 md:h-28" />
            <div className="min-w-0 p-4">
              <h2 className="truncate text-xl font-bold text-white">{getGameTitle(game)}</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {game.genres?.slice(0, 4).map((genre) => (
                  <span key={genre.id} className="bg-[#0e1722] px-2 py-1 text-xs uppercase text-[#8f98a0]">{genre.name}</span>
                ))}
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-[#8f98a0]">{game.shortDescription || game.description}</p>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[#66c0f4]/10 p-4 md:flex-col md:items-end md:justify-center md:border-l md:border-t-0">
              {game.discountPercent > 0 && <span className="bg-[#4c6b22] px-3 py-2 text-lg font-black text-[#a4d007]">-{game.discountPercent}%</span>}
              <div className="text-right">
                {game.discountPrice && <div className="text-xs text-[#8f98a0] line-through">{formatCurrency(game.price)}</div>}
                <div className="text-lg font-bold text-white">{formatCurrency(game.discountPrice ?? game.price)}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {paginatedGames.length === 0 && <div className="steam-panel p-10 text-center text-[#8f98a0]">Nu există jocuri pentru filtrele selectate.</div>}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <button key={pageNumber} onClick={() => setCurrentPage(pageNumber)} className={`px-4 py-2 font-bold ${currentPage === pageNumber ? 'steam-button' : 'bg-[#16202d] text-[#c7d5e0]'}`}>
              {pageNumber}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default Catalog;
