export type MercadoLibreConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type MercadoLibreOrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export type MercadoLibrePaymentMethod = 'credit_card' | 'debit_card' | 'bank_transfer' | 'cash' | 'other';

export interface MercadoLibreOrder {
  id: string;
  seller: {
    id: number;
    nickname: string;
  };
  buyer: {
    id: number;
    nickname: string;
    email: string;
  };
  status: MercadoLibreOrderStatus;
  purchase_date: string;
  last_updated: string;
  total_amount: number;
  currency: string;
  items: MercadoLibreOrderItem[];
  payment_method: MercadoLibrePaymentMethod;
  shipments: MercadoLibreShipment[];
}

export interface MercadoLibreOrderItem {
  id: string;
  title: string;
  quantity: number;
  unit_price: number;
  currency: string;
  variation?: {
    code: string;
    name: string;
  };
}

export interface MercadoLibreShipment {
  id: string;
  status: string;
  shipping_mode: string;
  tracking_number?: string;
  date_estimated_arrival?: string;
}

export interface MercadoLibreSyncStatus {
  last_sync: string | null;
  total_orders: number;
  new_orders: number;
  error: string | null;
}