import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartLine = {
  slug: string;
  qty: number;
  name: string;
  code: string;
  image: string | null;
  price: number;
};

type CartState = {
  lines: CartLine[];
  lastAdded: string | null;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  dismissNotice: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      lastAdded: null,
      add: (line, qty = 1) =>
        set((state) => {
          const existing = state.lines.find((item) => item.slug === line.slug);
          const lines = existing
            ? state.lines.map((item) =>
                item.slug === line.slug ? { ...item, ...line, qty: item.qty + qty } : item,
              )
            : [...state.lines, { ...line, qty }];
          return { lines, lastAdded: line.name };
        }),
      setQty: (slug, qty) =>
        set((state) => ({
          lines:
            qty <= 0
              ? state.lines.filter((item) => item.slug !== slug)
              : state.lines.map((item) => (item.slug === slug ? { ...item, qty } : item)),
        })),
      remove: (slug) =>
        set((state) => ({ lines: state.lines.filter((item) => item.slug !== slug) })),
      clear: () => set({ lines: [], lastAdded: null }),
      dismissNotice: () => set({ lastAdded: null }),
    }),
    { name: "damcar-cart", partialize: (state) => ({ lines: state.lines }) },
  ),
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}
