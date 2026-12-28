import { create } from 'zustand';
import { supabase } from '../../../lib/supabase';
import { useCatalogStore } from '../../../store/useCatalogStore';
import { useCrmStore } from '../../crm/store/useCrmStore';
import { useTenantStore } from '../../../store/useTenantStore';
import type { Database, Json } from '../../../shared/types/database.types';
import {
  applyDeliveriesToItems,
  describeDeliveries,
  deriveStatus,
  normalizeOrderItems,
  serializeOrderItems,
  type DeliveryTarget,
} from '../utils/orderItems';

type OrderDbUpdate = Database['public']['Tables']['orders']['Update'];

export interface OrderVariation {
  sizeId: string;
  colorId: string;
  quantity: number;
  quantityDelivered?: number;
  quantityOrdered?: number;
  variationId?: string;
  variantId?: string;
}

export interface OrderItem {
  id?: string;
  productId?: string;
  variations: OrderVariation[];
}

export type OrderPriority = 'LOW' | 'NORMAL' | 'URGENT';
export type ProductionStage = 'CUTTING' | 'SEWING' | 'FINISHING' | 'QC' | 'PACKING' | 'DELIVERING';

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
  user?: string;
}

export interface OrderNote {
  id: string;
  timestamp: string;
  text: string;
  user?: string;
  pinned?: boolean;
}

export interface OrderPayment {
  id: string;
  date: string;
  amount: number;
  method: string;
  note?: string;
}

export interface OrderPhoto {
  id: string;
  url: string;
  name: string;
  timestamp: string;
}

export interface OrderTemplate {
  id: string;
  name: string;
  customer_name: string;
  businessUnit: string;
  items: OrderItem[];
  total_amount: number;
  advance_payment: number;
  created_at: string;
}

export interface Order {
  id: string;
  company_id?: string;
  customer_id?: string | null;
  paid_amount?: number | null;
  current_balance?: number | null;
  customer_name: string;
  total_amount: number;
  advance_payment: number;
  status: 'PENDING' | 'PARTIAL' | 'DELIVERED' | 'CANCELLED';
  due_date: string;
  businessUnit: string;
  items: OrderItem[];
  created_at?: string;
  priority?: OrderPriority;
  production_stage?: ProductionStage;
  activity_log?: ActivityLogEntry[];
  notes?: OrderNote[];
  payments?: OrderPayment[];
  photos?: OrderPhoto[];
  customer_phone?: string;
  customer_email?: string;
  internal_notes?: string;
  design_id?: string | null;
  design_product?: string | null;
  design_verdict?: 'ok' | 'warn' | 'bad' | null;
  design_client_approved?: boolean | null;
  design_approved_at?: string | null;
  design_quantity?: number | null;
  design_type?: string | null;
}

interface OrderState {
  orders: Order[];
  templates: OrderTemplate[];
  isLoading: boolean;
  isLoadingTemplates: boolean;
  viewMode: 'list' | 'kanban' | 'calendar';
  selectedOrders: Set<string>;
  fetchOrders: () => Promise<void>;
  fetchTemplates: () => Promise<void>;
  registerPartialDelivery: (orderId: string, deliveries: DeliveryTarget[]) => Promise<void>;
  createOrder: (orderData: Omit<Order, 'id'>) => Promise<void>;
  updateOrder: (orderId: string, updates: Partial<Order>) => Promise<void>;
  addNote: (orderId: string, text: string) => Promise<void>;
  addPayment: (orderId: string, amount: number, method: string, note?: string) => Promise<void>;
  addActivityLog: (orderId: string, action: string, detail: string) => Promise<void>;
  setPriority: (orderId: string, priority: OrderPriority) => Promise<void>;
  setProductionStage: (orderId: string, stage: ProductionStage) => Promise<void>;
  setViewMode: (mode: 'list' | 'kanban' | 'calendar') => void;
  toggleOrderSelection: (orderId: string) => void;
  selectAllOrders: (orderIds: string[]) => void;
  clearSelection: () => void;
  bulkChangeStatus: (status: Order['status']) => Promise<void>;
  bulkDelete: (orderIds: string[]) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;
  duplicateOrder: (orderId: string) => void;
  saveTemplate: (name: string, order: Order) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  addPhoto: (orderId: string, url: string, name: string) => Promise<void>;
}

const META_COLUMNS = 'priority, production_stage, activity_log, notes, payments, photos, customer_phone, customer_email, internal_notes, design_id, design_product, design_verdict, design_client_approved, design_approved_at, design_quantity, design_type';

const toJson = (value: object): NonNullable<Json> => {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new TypeError('El valor no se puede serializar como JSON.');
  return JSON.parse(serialized) as NonNullable<Json>;
};

async function fetchTemplatesFromDB(): Promise<OrderTemplate[]> {
  const companyId = useTenantStore.getState().activeCompanyId;
  if (!companyId) return [];
  const { data, error } = await supabase
    .from('order_templates')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching templates:', error.message);
    return [];
  }
  return (data || []).map((t: any) => ({
    ...t,
    businessUnit: t.business_unit || t.businessUnit || 'GENERAL',
  })) as OrderTemplate[];
}

function loadTemplatesFallback(): OrderTemplate[] {
  try {
    const raw = JSON.parse(localStorage.getItem('epr_order_templates') || '[]');
    return raw.map((t: any) => ({
      ...t,
      businessUnit: t.businessUnit || t.business_unit || 'GENERAL',
    }));
  } catch {
    return [];
  }
}

const Swal = {
  fire: async (...args: [options?: import('sweetalert2').SweetAlertOptions]) => {
    const m = (await import('sweetalert2')).default as unknown as { fire: (...a: [options?: import('sweetalert2').SweetAlertOptions]) => Promise<unknown> };
    return m.fire(...args);
  },
};

async function persistMeta(orderId: string, patch: Record<string, unknown>) {
  const { error } = await supabase.from('orders').update(patch as OrderDbUpdate).eq('id', orderId);
  if (error) {
    console.error('Error persisting order meta:', error.message);
    void Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'No se pudo sincronizar el pedido', showConfirmButton: false, timer: 3000 });
    throw error;
  }
}

/** PostgREST: la función RPC todavía no existe (falta aplicar sql/031). */
function isMissingFunctionError(err: { code?: string; message?: string }): boolean {
  return err.code === 'PGRST202' || err.code === '404' || err.code === '42883' || /could not find the function/i.test(err.message || '');
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: [],
  templates: loadTemplatesFallback(),
  isLoading: false,
  isLoadingTemplates: false,
  viewMode: 'list',
  selectedOrders: new Set<string>(),

  fetchOrders: async () => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) return;

    set({ isLoading: true });

    const { data, error } = await supabase
      .from('orders')
      .select(`id, company_id, customer_id, customer_name, total_amount, advance_payment, status, due_date, business_unit, items, created_at, ${META_COLUMNS}`)
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (!error) {
      const mapped = (data || []).map((o: any) => ({
        ...o,
        businessUnit: o.business_unit || 'GENERAL',
      }));
      set({ orders: mapped as unknown as Order[], isLoading: false });
    } else {
      console.error("Error fetching 'orders':", error.message);
      set({ isLoading: false });
    }
  },

  fetchTemplates: async () => {
    const templates = await fetchTemplatesFromDB();
    if (templates.length > 0) {
      set({ templates, isLoadingTemplates: false });
    } else {
      const localTemplates = loadTemplatesFallback();
      set({ templates: localTemplates, isLoadingTemplates: false });
    }
  },

  createOrder: async (orderData) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) throw new Error("No hay una empresa activa seleccionada para crear el pedido.");

    const { businessUnit, ...rest } = orderData;
    const payloadWithTenant = { ...rest, business_unit: businessUnit, company_id: companyId };

    const { data: rpcData, error: rpcError } = await supabase.rpc('create_order_atomic', {
      order_payload: toJson(payloadWithTenant),
    });

    if (rpcError) {
      console.error("Error en create_order_atomic:", rpcError.message);
      throw new Error(`Error creando pedido: ${rpcError.message}`);
    }

    // 2. CARGO en cuenta corriente por la parte impaga del pedido, para que los
    // PAGOs posteriores (addPayment) descuenten la deuda y el saldo no quede "A FAVOR".
    try {
      const customerId = rest.customer_id as string | undefined;
      const debt = Number(rest.total_amount ?? 0) - Number(rest.advance_payment ?? 0);
      if (customerId && debt > 0) {
        const newOrderId = (rpcData as { order_id?: string } | null)?.order_id ?? 'pedido';
        await supabase.from('account_movements').insert([{
          company_id: companyId,
          customer_id: customerId,
          amount: debt,
          movement_type: 'CARGO',
          description: `Pedido ${newOrderId} - deuda inicial`,
        }]);
        try { await useCrmStore.getState().refreshCustomer(customerId); } catch { /* noop */ }
      }
    } catch (accErr) {
      // No bloquear el pedido si el CARGO falla; se puede agregar manual en Cuentas Corrientes.
      console.error('[OrderStore] No se pudo registrar el CARGO de cuenta corriente:', accErr);
    }

    await get().fetchOrders();
    await useCatalogStore.getState().fetchAllCatalogs();
  },

  updateOrder: async (orderId, updates) => {
    const dbUpdates: Record<string, unknown> = {};
    if (updates.status !== undefined) dbUpdates.status = updates.status;
    if (updates.total_amount !== undefined) dbUpdates.total_amount = updates.total_amount;
    if (updates.advance_payment !== undefined) dbUpdates.advance_payment = updates.advance_payment;
    if (updates.due_date !== undefined) dbUpdates.due_date = updates.due_date;
    if (updates.customer_name !== undefined) dbUpdates.customer_name = updates.customer_name;
    if (updates.items !== undefined) dbUpdates.items = updates.items;
    if (updates.businessUnit !== undefined) dbUpdates.business_unit = updates.businessUnit;
    if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
    if (updates.production_stage !== undefined) dbUpdates.production_stage = updates.production_stage;
    if (updates.activity_log !== undefined) dbUpdates.activity_log = updates.activity_log;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.payments !== undefined) dbUpdates.payments = updates.payments;
    if (updates.photos !== undefined) dbUpdates.photos = updates.photos;
    if (updates.customer_phone !== undefined) dbUpdates.customer_phone = updates.customer_phone;
    if (updates.customer_email !== undefined) dbUpdates.customer_email = updates.customer_email;
    if (updates.internal_notes !== undefined) dbUpdates.internal_notes = updates.internal_notes;
    if (updates.design_id !== undefined) dbUpdates.design_id = updates.design_id;
    if (updates.design_product !== undefined) dbUpdates.design_product = updates.design_product;
    if (updates.design_verdict !== undefined) dbUpdates.design_verdict = updates.design_verdict;
    if (updates.design_client_approved !== undefined) dbUpdates.design_client_approved = updates.design_client_approved;
    if (updates.design_approved_at !== undefined) dbUpdates.design_approved_at = updates.design_approved_at;
    if (updates.design_quantity !== undefined) dbUpdates.design_quantity = updates.design_quantity;
    if (updates.design_type !== undefined) dbUpdates.design_type = updates.design_type;

    if (Object.keys(dbUpdates).length > 0) {
      const { error } = await supabase.from('orders').update(dbUpdates as OrderDbUpdate).eq('id', orderId);
      if (error) throw error;
    }

    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, ...updates } : o,
      ),
    }));

  },

  registerPartialDelivery: async (orderId, deliveries) => {
    const current = get().orders.find((o) => o.id === orderId);
    if (!current) throw new Error('Pedido no encontrado');
    if (current.status === 'CANCELLED') throw new Error('El pedido está cancelado');

    const normalized = normalizeOrderItems(current.items);
    const logEntry: ActivityLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action: 'DELIVERY',
      detail: describeDeliveries(normalized, deliveries),
      user: 'Usuario',
    };

    const { error: rpcError } = await supabase.rpc('register_delivery_v2', {
      p_order_id: orderId,
      p_deliveries: toJson(deliveries),
      p_log_entry: toJson(logEntry),
    });
    if (!rpcError) {
      await get().fetchOrders();
      return;
    }
    if (!isMissingFunctionError(rpcError)) {
      throw new Error(`Error registrando entrega: ${rpcError.message}`);
    }

    const { data, error: fetchError } = await supabase
      .from('orders')
      .select('items, status, activity_log')
      .eq('id', orderId)
      .single();
    if (fetchError) throw fetchError;
    const row = (data ?? {}) as { items?: unknown; status?: string | null; activity_log?: unknown };
    if ((row.status || '').toUpperCase() === 'CANCELLED') throw new Error('El pedido está cancelado');

    const applied = applyDeliveriesToItems(normalizeOrderItems(row.items), deliveries);
    const prevLog = Array.isArray(row.activity_log) ? row.activity_log : [];
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        items: toJson(serializeOrderItems(applied.items)),
        status: deriveStatus(applied.orderedTotal, applied.deliveredTotal),
        activity_log: toJson([...prevLog, logEntry]),
      })
      .eq('id', orderId);
    if (updateError) throw updateError;
    await get().fetchOrders();
  },

  addNote: async (orderId, text) => {
    const note: OrderNote = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      text,
      user: 'Usuario',
    };
    const prev = get().orders;
    const current = prev.find((o) => o.id === orderId);
    if (!current) return;
    const newNotes = [...(current.notes || []), note];
    set({
      orders: prev.map((o) =>
        o.id === orderId ? { ...o, notes: newNotes } : o,
      ),
    });
    try { await persistMeta(orderId, { notes: newNotes }); } catch { set({ orders: prev }); }
  },

  addPayment: async (orderId, amount, method, note) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    const prev = get().orders;
    const current = prev.find((o) => o.id === orderId);
    if (!current) return;

    const payment: OrderPayment = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      amount,
      method,
      note,
    };
    const newPayments = [...(current.payments || []), payment];
    const newAdvance = (current.advance_payment || 0) + amount;
    const newPaid = (current.paid_amount || 0) + amount;
    const total = current.total_amount || 0;
    const newBalance = Math.max(0, total - newPaid);

    // 1. Optimistic local update
    set({
      orders: prev.map((o) =>
        o.id === orderId
          ? { ...o, payments: newPayments, advance_payment: newAdvance, paid_amount: newPaid, current_balance: newBalance }
          : o,
      ),
    });

    try {
      // 2. Persist order payment state
      await persistMeta(orderId, {
        payments: newPayments,
        advance_payment: newAdvance,
        paid_amount: newPaid,
        current_balance: newBalance,
      });

      // 3. Cash application: insert INCOME into treasury (with customer_id for traceability)
      if (companyId) {
        const treasuryInsert: Database['public']['Tables']['treasury']['Insert'][] = [{
          company_id: companyId,
          type: 'INCOME',
          amount,
          date: payment.date,
          description: `Pago pedido ${current.customer_name || orderId} - ${method}${note ? ' - ' + note : ''}`,
          category: 'VENTA',
          payment_method: method,
          status: 'COMPLETED',
          customer_id: current.customer_id || null,
        }];
        await supabase.from('treasury').insert(treasuryInsert);

        // 4. If customer exists, register PAGO movement to reduce account balance
        if (current.customer_id) {
          await supabase.from('account_movements').insert([{
            company_id: companyId,
            customer_id: current.customer_id,
            amount,
            movement_type: 'PAGO',
            description: `Pago pedido ${orderId}`,
          }]);
          // refresh CRM balance
          try { await useCrmStore.getState().refreshCustomer(current.customer_id); } catch { /* noop */ }
        }
      }
    } catch (err) {
      console.error('Error en cash application:', err);
      set({ orders: prev });
      throw err;
    }
  },

  addActivityLog: async (orderId, action, detail) => {
    const entry: ActivityLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action,
      detail,
      user: 'Usuario',
    };
    const prev = get().orders;
    const current = prev.find((o) => o.id === orderId);
    if (!current) return;
    const newLog = [...(current.activity_log || []), entry];
    set({
      orders: prev.map((o) =>
        o.id === orderId ? { ...o, activity_log: newLog } : o,
      ),
    });
    try { await persistMeta(orderId, { activity_log: newLog }); } catch { set({ orders: prev }); }
  },

  setPriority: async (orderId, priority) => {
    const prev = get().orders;
    if (!prev.some((o) => o.id === orderId)) return;
    set({
      orders: prev.map((o) =>
        o.id === orderId ? { ...o, priority } : o,
      ),
    });
    try { await persistMeta(orderId, { priority }); } catch { set({ orders: prev }); }
  },

  setProductionStage: async (orderId, stage) => {
    const entry: ActivityLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      action: 'STAGE_CHANGE',
      detail: `Etapa: ${stage}`,
      user: 'Usuario',
    };
    const prev = get().orders;
    const current = prev.find((o) => o.id === orderId);
    if (!current) return;
    const newLog = [...(current.activity_log || []), entry];
    set({
      orders: prev.map((o) =>
        o.id === orderId
          ? { ...o, production_stage: stage, activity_log: newLog }
          : o,
      ),
    });
    try {
      await persistMeta(orderId, { production_stage: stage, activity_log: newLog });
    } catch {
      set({ orders: prev });
    }
  },

  setViewMode: (mode) => set({ viewMode: mode }),

  toggleOrderSelection: (orderId) => {
    set((state) => {
      const next = new Set(state.selectedOrders);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return { selectedOrders: next };
    });
  },

  selectAllOrders: (orderIds) => {
    set({ selectedOrders: new Set(orderIds) });
  },

  clearSelection: () => set({ selectedOrders: new Set() }),

  bulkChangeStatus: async (status) => {
    const { selectedOrders } = get();
    set({ selectedOrders: new Set() });
    for (const id of selectedOrders) {
      await get().updateOrder(id, { status });
    }
  },

  bulkDelete: async (orderIds) => {
    // Confirm deletion via Swal
    const Swal = {
      fire: async (...args: [options?: import('sweetalert2').SweetAlertOptions]) => {
        const m = (await import('sweetalert2')).default as unknown as { fire: (...a: [options?: import('sweetalert2').SweetAlertOptions]) => Promise<unknown> };
        return m.fire(...args);
      },
    };
    const result = await Swal.fire({
      title: 'Eliminar pedidos',
      text: `¿Seguro que deseas eliminar ${orderIds.length} pedidos? Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    const isConfirmed = (result as { isConfirmed: boolean }).isConfirmed;
    if (!isConfirmed) {
      set({ selectedOrders: new Set() });
      return;
    }
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) return;
    // Bulk delete from Supabase
    const { error } = await supabase.from('orders').delete().in('id', orderIds).eq('company_id', companyId);
    if (error) {
      console.error('Error deleting orders:', error.message);
      void Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'No se pudo eliminar los pedidos', showConfirmButton: false, timer: 3000 });
      set({ selectedOrders: new Set() });
      return;
    }
    // Clear selection and filter from local state
    set({ selectedOrders: new Set() });
    set((state) => ({
      orders: state.orders.filter((o) => !orderIds.includes(o.id)),
    }));
  },

  deleteOrder: async (orderId) => {
    // Confirm deletion via Swal
    const Swal = {
      fire: async (...args: [options?: import('sweetalert2').SweetAlertOptions]) => {
        const m = (await import('sweetalert2')).default as unknown as { fire: (...a: [options?: import('sweetalert2').SweetAlertOptions]) => Promise<unknown> };
        return m.fire(...args);
      },
    };
    const result = await Swal.fire({
      title: 'Eliminar hoja de ruta',
      text: 'Esta acción eliminará la orden y todos sus items asociados. ¿Estás seguro?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });
    const isConfirmed = (result as { isConfirmed: boolean }).isConfirmed;
    if (!isConfirmed) return;
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) return;
    // Single delete from Supabase
    const { error } = await supabase.from('orders').delete().eq('id', orderId).eq('company_id', companyId);
    if (error) {
      console.error('Error deleting order:', error.message);
      void Swal.fire({ toast: true, position: 'top-end', icon: 'error', title: 'No se pudo eliminar el pedido', showConfirmButton: false, timer: 3000 });
      return;
    }
    // Filter from local state
    set((state) => ({
      orders: state.orders.filter((o) => o.id !== orderId),
    }));
  },

  duplicateOrder: (orderId) => {
    const order = get().orders.find((o) => o.id === orderId);
    if (!order) return;
    const duplicate: Order = {
      ...order,
      id: crypto.randomUUID(),
      status: 'PENDING',
      advance_payment: 0,
      created_at: new Date().toISOString(),
      priority: 'NORMAL',
      production_stage: 'CUTTING',
      activity_log: [],
      notes: [],
      payments: [],
      photos: [],
    };
    set((state) => ({ orders: [duplicate, ...state.orders] }));
  },

  saveTemplate: async (name, order) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    const templateData = {
      name,
      customer_name: order.customer_name,
      business_unit: order.businessUnit,
      items: toJson(order.items),
      total_amount: order.total_amount,
      advance_payment: order.advance_payment,
      company_id: companyId,
    };

    try {
      const { data, error } = await supabase
        .from('order_templates')
        .insert([templateData])
        .select()
        .single();

      if (!error && data) {
        const template: OrderTemplate = {
          id: data.id,
          name,
          customer_name: order.customer_name,
          businessUnit: data.business_unit || order.businessUnit,
          items: order.items,
          total_amount: order.total_amount,
          advance_payment: order.advance_payment,
          created_at: data.created_at,
        };
        const templates = [template, ...get().templates];
        set({ templates });
        return;
      }
    } catch (err) {
      console.error('Error saving template to DB:', err);
    }

    const template: OrderTemplate = {
      id: crypto.randomUUID(),
      name,
      customer_name: order.customer_name,
      businessUnit: order.businessUnit,
      items: order.items,
      total_amount: order.total_amount,
      advance_payment: order.advance_payment,
      created_at: new Date().toISOString(),
    };
    const templates = [template, ...get().templates];
    localStorage.setItem('epr_order_templates', JSON.stringify(templates));
    set({ templates });
  },

  deleteTemplate: async (id) => {
    const companyId = useTenantStore.getState().activeCompanyId;

    try {
      const { error } = await supabase
        .from('order_templates')
        .delete()
        .eq('id', id)
        .eq('company_id', companyId);

      if (!error) {
        const templates = get().templates.filter((t) => t.id !== id);
        set({ templates });
        return;
      }
    } catch (err) {
      console.error('Error deleting template from DB:', err);
    }

    const templates = get().templates.filter((t) => t.id !== id);
    localStorage.setItem('epr_order_templates', JSON.stringify(templates));
    set({ templates });
  },

  addPhoto: async (orderId, url, name) => {
    const photo: OrderPhoto = {
      id: crypto.randomUUID(),
      url,
      name,
      timestamp: new Date().toISOString(),
    };
    const prev = get().orders;
    const current = prev.find((o) => o.id === orderId);
    if (!current) return;
    const newPhotos = [...(current.photos || []), photo];
    set({
      orders: prev.map((o) =>
        o.id === orderId ? { ...o, photos: newPhotos } : o,
      ),
    });
    try { await persistMeta(orderId, { photos: newPhotos }); } catch { set({ orders: prev }); }
  },
}));

useTenantStore.subscribe((state, prev) => {
  if (state.activeCompanyId !== prev.activeCompanyId) {
    useOrderStore.setState({ orders: [], selectedOrders: new Set<string>(), isLoading: false });
  }
});
