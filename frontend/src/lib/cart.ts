import type { Product } from './types';
import { getGameImages, getGameTitle } from './types';

export type CartItem = {
  productId: string;
  gameId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  developer: string;
  slug: string;
};

const CART_KEY = 'gamestore_cart';

const notifyCartChange = () => {
  window.dispatchEvent(new Event('cartchange'));
};

export const getCart = () => {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]') as CartItem[];
  } catch {
    return [];
  }
};

export const saveCart = (cart: CartItem[]) => {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  notifyCartChange();
};

export const clearCart = () => {
  localStorage.removeItem(CART_KEY);
  notifyCartChange();
};

export const getCartTotals = (cart: CartItem[]) => {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return {
    subtotal,
    digitalDelivery: 0,
    total: subtotal,
  };
};

export const addToCart = (game: Product, quantity: number, image?: string) => {
  const cart = getCart();
  const images = getGameImages(game);
  const price = game.discountPrice ?? game.price;
  const existingItem = cart.find((item) => item.gameId === game.id);

  if (existingItem) {
    existingItem.quantity = Math.min(existingItem.quantity + quantity, 99);
  } else {
    cart.push({
      productId: game.id,
      gameId: game.id,
      name: getGameTitle(game),
      price,
      quantity: Math.min(quantity, 99),
      image: image || images[0] || '',
      developer: game.developer,
      slug: game.slug,
    });
  }

  saveCart(cart);
};

export const updateCartItemQuantity = (productId: string, quantity: number) => {
  const cart = getCart()
    .map((item) => (item.productId === productId || item.gameId === productId ? { ...item, quantity } : item))
    .filter((item) => item.quantity > 0);
  saveCart(cart);
};

export const removeCartItem = (productId: string) => {
  const cart = getCart().filter((item) => item.productId !== productId && item.gameId !== productId);
  saveCart(cart);
};
