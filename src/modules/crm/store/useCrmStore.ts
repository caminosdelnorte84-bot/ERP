import { create } from 'zustand';
import { supabase } from '../../../lib/supabase';
import type { Database } from '../../../shared/types/database.types';
import { useTenantStore } from '../../../store/useTenantStore';

type CustomerInsert = Database['public']['Tables']['customers']['Insert'];
type CustomerUpdate = Database['public']['Tables']['customers']['Update'];
type MovementInsert = Database['public']['Tables']['account_movements']['Insert'];

export interface CustomerBalance {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  email: string | null;
  cuit: string | null;
  notes: string | null;
  balance: number | null;
  created_at: string | null;
  company_id?: string | null;
  loyalty_points: number | null;
  type: string;
  is_supplier?: boolean | null;
}

interface CrmState {
  balances: CustomerBalance[];
  isLoading: boolean;
  fetchBalances: (searchTerm?: string) => Promise<void>;
  addCustomer: (customerData: Omit<CustomerInsert, 'company_id'>) => Promise<boolean>;
  updateCustomer: (id: string, data: CustomerUpdate) => Promise<boolean>;
  deleteCustomer: (id: string) => Promise<boolean>;
  addMovement: (movement: MovementInsert) => Promise<boolean>;
  refreshCustomer: (id: string) => Promise<void>;
  awardLoyaltyPoints: (customerId: string, points: number, reason: string, orderId?: string) => Promise<void>;
  redeemLoyaltyPoints: (customerId: string, points: number, reason: string) => Promise<void>;
}

export const useCrmStore = create<CrmState>((set, get) => ({
  balances: [],
  isLoading: false,

  fetchBalances: async (searchTerm = '') => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) {
      console.warn('[CRM Store] fetchBalances abortado: Sin company_id');
      return;
    }

    set({ isLoading: true });
    try {
      let query = supabase
        .from('customers')
        .select('id, name, phone, address, email, cuit, notes, balance, created_at, company_id, loyalty_points, type, is_supplier, account_movements(amount, movement_type)')
        .eq('company_id', companyId);

      if (searchTerm) {
        query = query.or(`name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,cuit.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Guard para evitar carrera entre empresas (switch rápido)
      if (useTenantStore.getState().activeCompanyId !== companyId) return;

      let customers: CustomerBalance[] = (data as any[]) || [];

      // Balance en vivo calculado desde account_movements anidado (una sola consulta,
      // sin la segunda ida y vuelta a v_customer_balances).
      customers = customers.map((c) => {
        const movements = (c as any).account_movements ?? [];
        const totalDebt = movements
          .filter((m: any) => m.movement_type === 'CARGO')
          .reduce((sum: number, m: any) => sum + Number(m.amount ?? 0), 0);
        const totalPaid = movements
          .filter((m: any) => m.movement_type === 'PAGO')
          .reduce((sum: number, m: any) => sum + Number(m.amount ?? 0), 0);
        return { ...c, balance: totalDebt - totalPaid };
      });

      // Ordenar por el balance vivo calculado
      customers.sort((a, b) => (b.balance ?? 0) - (a.balance ?? 0));

      // Aplicar límite en JS (Supabase ya no lo hace)
      customers = customers.slice(0, 50);

      set({ balances: customers });
    } catch (error) {
      console.error('[CRM Store] Error al obtener clientes:', error);
      set({ balances: [] });
    } finally { 
      set({ isLoading: false }); 
    }
  },

  addCustomer: async (customerData) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) throw new Error('Operación rechazada: Falta ID de Compañía Activa.');

    try {
      const payload: CustomerInsert = { 
        ...customerData, 
        company_id: companyId 
      };

      const { error } = await supabase.from('customers').insert([payload]);
      
      if (error) {
        console.error('[CRM Store] Supabase Error insertando cliente:', error);
        throw new Error(error.message);
      }
      
      await get().fetchBalances(); 
      return true;
    } catch (error) { 
      console.error('[CRM Store] Falla general insertando cliente:', error);
      throw error;
    }
  },

  updateCustomer: async (id, data) => {
    try {
      const { error } = await supabase.from('customers').update(data).eq('id', id);
      if (error) {
        console.error('[CRM Store] Error actualizando cliente:', error);
        throw new Error(error.message);
      }
      await get().fetchBalances();
      return true;
    } catch (error) {
      console.error('[CRM Store] Falla general actualizando cliente:', error);
      throw error;
    }
  },

  deleteCustomer: async (id) => {
    try {
      // Limpiar movimientos asociados antes de borrar el cliente (evita registros huérfanos)
      const { error: movementsError } = await supabase
        .from('account_movements')
        .delete()
        .eq('customer_id', id);
      if (movementsError) {
        console.error('[CRM Store] Error eliminando movimientos:', movementsError);
        throw new Error(movementsError.message);
      }

      const { error } = await supabase.from('customers').delete().eq('id', id);
      if (error) {
        console.error('[CRM Store] Error eliminando cliente:', error);
        throw new Error(error.message);
      }
      set((state) => ({
        balances: state.balances.filter((c) => c.id !== id),
      }));
      return true;
    } catch (error) {
      console.error('[CRM Store] Falla general eliminando cliente:', error);
      throw error;
    }
  },

  // Refresco quirúrgico: tras una mutación que cambia solo el balance de UN cliente
  // (movimiento CARGO/PAGO), se lee 1 fila de la vista en vivo y se parchea el
  // array local + re-ordena — sin re-bajar toda la lista de clientes (antes:
  // fetchBalances() completo = 2 consultas + re-ordenamiento por cada movimiento).
  refreshCustomer: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('v_customer_balances')
        .select('customer_id, current_balance')
        .eq('customer_id', id);
      if (error) throw error;

      set((state) => {
        const target = data?.[0];
        const liveBalance = target != null ? Number(target.current_balance ?? 0) : 0;
        return {
          balances: state.balances
            .map((c) => (c.id === id ? { ...c, balance: liveBalance } : c))
            .sort((a, b) => (b.balance ?? 0) - (a.balance ?? 0)),
        };
      });
    } catch (error) {
      console.error('[CRM Store] No se pudo refrescar el balance del cliente:', error);
      // No lanza: la mutación (movimiento/puntos) ya quedó guardada en la base.
    }
  },

  addMovement: async (movement) => {
    try {
      const companyId = useTenantStore.getState().activeCompanyId;
      if (!companyId) throw new Error('No hay company_id activo');

      const { error } = await supabase.from('account_movements').insert([{ ...movement, company_id: companyId }]);
      
      if (error) {
        console.error('[CRM Store] Supabase Error insertando movimiento:', error);
        throw new Error(error.message);
      }

      await get().refreshCustomer(movement.customer_id ?? '');
      return true;
    } catch (error) { 
      console.error('[CRM Store] Falla general en movimiento financiero:', error);
      throw error;
    }
  },

  awardLoyaltyPoints: async (customerId: string, points: number, reason: string, orderId?: string) => {
    const { error } = await supabase.rpc('award_loyalty_points', {
      p_customer_id: customerId,
      p_points: points,
      p_reason: reason,
      p_order_id: orderId,
    });
    if (error) {
      console.error('[CRM Store] Error otorgando puntos:', error.message);
      throw new Error(error.message);
    }
    // Puntos no alteran el balance: se refresca la fila local sin re-bajar la lista
    await get().refreshCustomer(customerId);
  },

  redeemLoyaltyPoints: async (customerId: string, points: number, reason: string) => {
    const { error } = await supabase.rpc('redeem_loyalty_points', {
      p_customer_id: customerId,
      p_points: points,
      p_reason: reason,
    });
    if (error) {
      console.error('[CRM Store] Error canjeando puntos:', error.message);
      throw new Error(error.message);
    }
    // Puntos no alteran el balance: se refresca la fila local sin re-bajar la lista
    await get().refreshCustomer(customerId);
  },
}));

useTenantStore.subscribe((state, prev) => {
  if (state.activeCompanyId !== prev.activeCompanyId) {
    useCrmStore.setState({ balances: [], isLoading: false });
  }
});

