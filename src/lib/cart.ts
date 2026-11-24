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
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, qty = 1) =>
        set((state) => {
          const existing = state.lines.find((item) => item.slug === line.slug);
          if (existing) {
            return {
              lines: state.lines.map((item) =>
                item.slug === line.slug
                  ? { ...item, ...line, qty: item.qty + qty }
                  : item,
              ),
            };
          }
          return { lines: [...state.lines, { ...line, qty }] };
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
      clear: () => set({ lines: [] }),
    }),
    { name: "damcar-cart" },
  ),
);

export function cartCount(lines: CartLine[]) {
  return lines.reduce((sum, line) => sum + line.qty, 0);
}
