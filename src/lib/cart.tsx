import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type Quantities = Record<string, number>;
interface CartState {
  /** Product id -> quantity. Names and prices always come from the live menu, never from storage. */
  quantities: Quantities;
  count: number;
  add: (id: string, quantity?: number) => void;
  setQuantity: (id: string, quantity: number) => void;
  clear: () => void;
}
const KEY = 'roma-cart';
const MAX = 50;
const CartContext = createContext<CartState | null>(null);

function read(): Quantities {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!saved || typeof saved !== 'object') return {};
    return Object.fromEntries(Object.entries(saved).filter(([, n]) => Number.isInteger(n) && n > 0 && n <= MAX));
  } catch { return {}; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [quantities, setQuantities] = useState<Quantities>(read);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(quantities)); } catch { /* private mode: cart lasts for this visit */ }
  }, [quantities]);

  const value = useMemo<CartState>(() => {
    const change = (id: string, next: (current: number) => number) => setQuantities((all) => {
      const quantity = Math.min(MAX, next(all[id] ?? 0));
      const { [id]: _removed, ...rest } = all;
      return quantity > 0 ? { ...all, [id]: quantity } : rest;
    });
    return {
      quantities,
      count: Object.values(quantities).reduce((sum, n) => sum + n, 0),
      add: (id, quantity = 1) => change(id, (n) => n + quantity),
      setQuantity: (id, quantity) => change(id, () => quantity),
      clear: () => setQuantities({}),
    };
  }, [quantities]);
  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside CartProvider');
  return value;
}
