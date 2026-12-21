"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Locale } from "@/lib/types";

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  nameEn: string;
  nameAm: string;
  size: string;
  color: string;
  priceEtb: string;
  imageUrl: string;
  quantity: number;
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  demoMode: boolean;
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateCartQty: (variantId: string, qty: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  cartCount: number;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  demoMode,
}: {
  children: React.ReactNode;
  demoMode: boolean;
}) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedLoc = localStorage.getItem("ub_locale");
      if (savedLoc === "en" || savedLoc === "am") setLocaleState(savedLoc);
      const savedCart = localStorage.getItem("ub_cart");
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedWish = localStorage.getItem("ub_wishlist");
      if (savedWish) setWishlist(JSON.parse(savedWish));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("ub_locale", locale);
    } catch {}
  }, [locale, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("ub_cart", JSON.stringify(cart));
    } catch {}
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("ub_wishlist", JSON.stringify(wishlist));
    } catch {}
  }, [wishlist, hydrated]);

  const setLocale = (loc: Locale) => setLocaleState(loc);

  const addToCart = (item: Omit<CartItem, "quantity">, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.variantId === item.variantId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { ...item, quantity: qty }];
    });
  };

  const updateCartQty = (variantId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((x) => x.variantId !== variantId));
      return;
    }
    setCart((prev) =>
      prev.map((x) => (x.variantId === variantId ? { ...x, quantity: qty } : x))
    );
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((x) => x.variantId !== variantId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const isWishlisted = (productId: string) => wishlist.includes(productId);
  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        locale,
        setLocale,
        demoMode,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        wishlist,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
