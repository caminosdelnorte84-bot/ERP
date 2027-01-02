import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MercadoLibreConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface MercadoLibreOrder {
  id: string;
  buyer: {
    nickname: string;
    email: string;
  };
  total_amount: number;
  currency: string;
  status: MercadoLibreOrderStatus;
  purchase_date: string;
}

export type MercadoLibreOrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export interface MercadoLibreSyncState {
  last_sync: string | null;
  total_orders: number;
  new_orders: number;
  error: string | null;
}

// Type for the store state (without methods, for persist middleware)
type MercadoLibreStoreState = {
  connection: MercadoLibreConnectionStatus;
  orders: {
    list: MercadoLibreOrder[];
    loading: boolean;
    error: string | null;
  };
  sync: MercadoLibreSyncState;
};

export interface MercadoLibreState extends MercadoLibreStoreState {
  // Actions
  setConnection: (status: MercadoLibreConnectionStatus) => void;
  setOrders: (orders: MercadoLibreOrder[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSync: (last_sync: string | null, total_orders: number, new_orders: number, error: string | null) => void;
  reset: () => void;
}

// Initial state shared by both the store type and persist middleware
const initialState: MercadoLibreStoreState = {
  connection: 'disconnected',
  orders: {
    list: [],
    loading: false,
    error: null,
  },
  sync: {
    last_sync: null,
    total_orders: 0,
    new_orders: 0,
    error: null,
  },
};

export const useMercadoLibreStore = create<MercadoLibreState>()(
  persist(
    (set) => ({
      ...initialState,

      setConnection: (status: MercadoLibreConnectionStatus) => set({ connection: status }),
      setOrders: (orders: MercadoLibreOrder[]) =>
        set({ orders: { list: orders, loading: false, error: null } }),
      setLoading: (loading: boolean) => set({ orders: { ...initialState.orders, loading, error: initialState.orders.error } }),
      setError: (error: string | null) => set({ orders: { ...initialState.orders, error, loading: initialState.orders.loading } }),
      setSync: (
        last_sync: string | null,
        total_orders: number,
        new_orders: number,
        error: string | null
      ) =>
        set({
          sync: {
            last_sync,
            total_orders,
            new_orders,
            error,
          },
        }),
      reset: () => set(initialState),
    }),
    {
      name: 'mercado-libre-storage',
    }
  )
);
