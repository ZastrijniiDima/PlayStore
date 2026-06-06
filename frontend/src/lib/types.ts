export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type Genre = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
};

export type GameImage = {
  id?: string;
  url: string;
  alt?: string | null;
  sortOrder?: number;
};

export type Trailer = {
  id?: string;
  youtubeId: string;
  title?: string | null;
};

export type Review = {
  id: string;
  rating: number;
  text: string;
  createdAt: string;
  updatedAt?: string;
  user?: {
    id?: string;
    nickname?: string;
    avatarUrl?: string | null;
    firstName?: string;
    lastName?: string;
  };
};

export type Achievement = {
  id: string;
  name: string;
  description: string;
  iconUrl?: string | null;
};

export type PriceHistory = {
  id: string;
  price: number;
  changedAt: string;
};

export type Product = {
  id: string;
  title: string;
  name?: string;
  slug: string;
  description: string;
  shortDescription?: string | null;
  mainImage: string;
  price: number;
  discountPrice?: number | null;
  discountPercent: number;
  promotionExpiresAt?: string | null;
  publisher: string;
  developer: string;
  releaseDate: string;
  rating: number;
  popularity: number;
  categoryId?: string;
  category: Category;
  genres: Genre[];
  images: GameImage[];
  trailers: Trailer[];
  reviews?: Review[];
  achievements?: Achievement[];
  priceHistory?: PriceHistory[];
  similarGames?: Product[];
  sameGenreGames?: Product[];
  samePublisherGames?: Product[];
  minimumOs?: string | null;
  minimumCpu?: string | null;
  minimumRam?: string | null;
  minimumGpu?: string | null;
  minimumStorage?: string | null;
  isFeatured: boolean;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WalletTransaction = {
  id: string;
  type: 'TOP_UP' | 'PURCHASE' | 'PROMO_CREDIT' | 'REFUND' | 'ADJUSTMENT';
  amount: number;
  balanceAfter: number;
  description: string;
  reference?: string | null;
  createdAt: string;
};

export type Wallet = {
  id: string;
  balance: number;
  transactions: WalletTransaction[];
};

export type PublicUser = {
  id: string;
  nickname: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  profileDescription?: string | null;
  accountLevel: number;
  experience?: number;
  createdAt?: string;
  ownedGamesCount?: number;
  friends?: PublicUser[];
  relationship?: {
    id?: string;
    status: string;
    requesterId?: string;
    addresseeId?: string;
  } | null;
};

export type OrderStatus = 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';

export type Order = {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: number;
  discountAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  orderItems: Array<{
    id: string;
    quantity: number;
    price: number;
    game: Product;
    product?: Product;
  }>;
};

export type LibraryItem = {
  id: string;
  purchasedAt: string;
  playTime: number;
  game: Product;
};

export type WishlistItem = {
  id: string;
  createdAt: string;
  game: Product;
};

export type User = {
  id: string;
  email: string;
  nickname: string;
  role: 'ADMIN' | 'USER';
  firstName: string;
  lastName: string;
  birthDate?: string | null;
  phone: string;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
  profileDescription?: string | null;
  accountLevel: number;
  experience: number;
  libraryItems?: LibraryItem[];
  wishlistItems?: WishlistItem[];
  orders?: Order[];
  reviews?: Review[];
  wallet?: Wallet | null;
  friends?: PublicUser[];
  achievements?: Array<{
    id: string;
    progress: number;
    completedAt?: string | null;
    achievement: Achievement;
  }>;
  createdAt: string;
  updatedAt: string;
};

export type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  link?: string | null;
  readAt?: string | null;
  createdAt: string;
};

export const defaultAvatar = '/incognito-avatar.svg';

export const getGameTitle = (game: Product) => game.title || game.name || 'Joc fără titlu';

export const getGameImages = (game: Product) => {
  const urls = [game.mainImage, ...(game.images || []).map((image) => image.url)].filter(Boolean);
  return [...new Set(urls)];
};
