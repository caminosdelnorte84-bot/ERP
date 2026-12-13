import { useState, useEffect, useMemo, memo } from 'react';
import {
  ShoppingCart, RefreshCw, Download, CheckCircle, XCircle,
  Package, Users, Layers, Truck, AlertTriangle, Plus,
} from 'lucide-react';
import { supabase } from '../../../lib/supabase';
import { useTenantStore } from '../../../store/useTenantStore';
import { useToastStore } from '../../../store/useToastStore';
import { Skeleton } from '../../../shared/components/ui/Skeleton';
import { ErrorBoundary } from '../../../shared/components/ui/ErrorBoundary';
import { cn } from '../../../shared/utils/cn';
import { formatDate } from '../../../shared/utils/format';

// purchase_requests no está en database.types.ts (migración manual en remoto).
// Se usa `as any` para leerla con joins sin regenerar los tipos.
const db = supabase as any;

type PRStatus = 'PENDIENTE' | 'EN_PROCESO' | 'RECIBIDO' | 'CANCELADO';

interface PurchaseRequestRow {
  id: string;
  order_id: string | null;
  product_id: string | null;
  supplier_id: string | null;
  manual_name: string | null;
  size_name: string | null;
  color_name: string | null;
  ordered_quantity: number;
  available_stock: number;
  shortfall_quantity: number;
  status: PRStatus;
  notes: string | null;
  created_at: string;
  order: { customer_name: string | null } | null;
  supplier: { name: string } | null;
  product: { name: string; sku: string } | null;
}

const STATUS_FILTERS: { key: 'ALL' | PRStatus; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'PENDIENTE', label: 'Pendiente' },
  { key: 'EN_PROCESO', label: 'En proceso' },
  { key: 'RECIBIDO', label: 'Recibido' },
  { key: 'CANCELADO', label: 'Cancelado' },
];

const STATUS_CONFIG: Record<PRStatus, { bg: string; text: string; border: string; icon: any; label: string }> = {
  PENDIENTE: { bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-700 dark:text-amber-400', border: 'border-amber-200 dark:border-amber-800', icon: AlertTriangle, label: 'Pendiente' },
  EN_PROCESO: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800', icon: Truck, label: 'En proceso' },
  RECIBIDO: { bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-400', border: 'border-emerald-200 dark:border-emerald-800', icon: CheckCircle, label: 'Recibido' },
  CANCELADO: { bg: 'bg-rose-50 dark:bg-rose-900/20', text: 'text-rose-700 dark:text-rose-400', border: 'border-rose-200 dark:border-rose-800', icon: XCircle, label: 'Cancelado' },
};

function exportToCSV(rows: PurchaseRequestRow[]) {
  const headers = ['Cliente', 'Producto', 'SKU', 'Talle', 'Color', 'Ordenado', 'Stock', 'Falta', 'Proveedor', 'Estado', 'Creado'];
  const escapeCell = (v: string | number | null | undefined): string => {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rowsOut = rows.map((r) => [
    r.order?.customer_name,
    r.manual_name ?? r.product?.name,
    r.product?.sku,
    r.size_name,
    r.color_name,
    r.ordered_quantity,
    r.available_stock,
    r.shortfall_quantity,
    r.supplier?.name,
    STATUS_CONFIG[r.status]?.label ?? r.status,
    formatDate(r.created_at),
  ]);
  const csv = [headers, ...rowsOut].map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `a_comprar_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const PurchaseRequestsContent = memo(() => {
  const [rows, setRows] = useState<PurchaseRequestRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<'ALL' | PRStatus>('PENDIENTE');
  const [search, setSearch] = useState('');

  // Línea manual: nombre libre + cantidad + proveedor opcional + notas
  const [showForm, setShowForm] = useState(false);
  const [mName, setMName] = useState('');
  const [mQty, setMQty] = useState('');
  const [mSupplierId, setMSupplierId] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [saving, setSaving] = useState(false);

  const activeCompanyId = useTenantStore((s) => s.activeCompanyId);

  // Proveedores de la empresa activa (para el select de la línea manual)
  useEffect(() => {
    let alive = true;
    const fetchSuppliers = async () => {
      if (!activeCompanyId) return;
      const { data } = await db
        .from('suppliers')
        .select('id, name')
        .eq('company_id', activeCompanyId)
        .order('name');
      if (alive && data) setSuppliers((data as { id: string; name: string }[]));
    };
    void fetchSuppliers();
    return () => { alive = false; };
  }, [activeCompanyId]);

  const addManualRow = async () => {
    const qty = parseInt(mQty, 10);
    if (!mName.trim() || !Number.isFinite(qty) || qty < 1) {
      useToastStore.getState().toast('Ingresá un nombre y una cantidad válida (1 o más)', { type: 'error' });
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const { error } = await db
      .from('purchase_requests')
      .insert({
        manual_name: mName.trim(),
        ordered_quantity: qty,
        available_stock: 0,
        shortfall_quantity: qty,
        supplier_id: mSupplierId || null,
        notes: mNotes.trim() || null,
        status: 'PENDIENTE',
        created_at: now,
        updated_at: now,
      });
    setSaving(false);
    if (error) {
      console.error('A Comprar: error insertando línea manual', error);
      useToastStore.getState().toast('No se pudo agregar la compra manual', { type: 'error' });
      return;
    }
    setMName('');
    setMQty('');
    setMSupplierId('');
    setMNotes('');
    setShowForm(false);
    useToastStore.getState().toast('Compra agregada a la lista', { type: 'success' });
    await load(false);
  };

  const load = async (recompute: boolean) => {
    if (!activeCompanyId) return;
    if (recompute) setIsRefreshing(true);
    setIsLoading(true);

    try {
      // Recalcular lo pendiente a partir de los pedidos PENDING de todas las empresas
      if (recompute) {
        const { error: rpcErr } = await db.rpc('compute_purchase_requests');
        if (rpcErr) console.warn('A Comprar: compute_purchase_requests falló', rpcErr);
      }

      // Scoping por empresa: solo compras ligadas a pedidos de esta empresa
      const { data: companyOrders } = await supabase
        .from('orders')
        .select('id')
        .eq('company_id', activeCompanyId);
      const orderIds = (companyOrders ?? []).map((o) => o.id);

      // Scoping por empresa: pedidos de esta empresa O compras manuales (sin pedido)
      let prQuery = db
        .from('purchase_requests')
        .select('*, order:orders(customer_name), supplier:suppliers(name), product:products(name, sku)');
      if (orderIds.length === 0) {
        // Sin pedidos: solo pueden existir líneas manuales (sin order_id)
        prQuery = prQuery.is('order_id', null);
      } else {
        prQuery = prQuery.or(
          `manual_name.is.not.null,order_id.in.(${orderIds.join(',')})`
        );
      }
      const { data: prs, error } = await prQuery.order('created_at', { ascending: false });
      if (error) throw error;
      setRows((prs ?? []) as PurchaseRequestRow[]);
    } catch (e) {
      console.error('A Comprar: error cargando', e);
      useToastStore.getState().toast('No se pudo cargar la lista a comprar', { type: 'error' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void load(false);
  }, [activeCompanyId]);

  const setRowStatus = async (row: PurchaseRequestRow, status: PRStatus) => {
    const { error } = await db
      .from('purchase_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', row.id);
    if (error) {
      console.error('A Comprar: error actualizando', error);
      useToastStore.getState().toast('No se pudo actualizar el ítem', { type: 'error' });
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status } : r)));
    useToastStore
      .getState()
      .toast(
        status === 'RECIBIDO'
          ? 'Compra marcada como recibida'
          : status === 'CANCELADO'
            ? 'Compra cancelada'
            : 'Marcada en proceso',
        { type: status === 'RECIBIDO' ? 'success' : 'info' }
      );
  };

  const filtered = useMemo(() => {
    let list = rows;
    if (filter !== 'ALL') list = list.filter((r) => r.status === filter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((r) =>
        [
          r.order?.customer_name,
          r.manual_name,
          r.product?.name,
          r.product?.sku,
          r.size_name,
          r.color_name,
          r.supplier?.name,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      );
    }
    return list;
  }, [rows, filter, search]);

  const stats = useMemo(() => {
    const pending = rows.filter((r) => r.status === 'PENDIENTE');
    return {
      items: pending.length,
      units: pending.reduce((acc, r) => acc + r.shortfall_quantity, 0),
      suppliers: new Set(pending.map((r) => r.supplier?.name ?? '').filter(Boolean)).size,
      orders: new Set(pending.map((r) => r.order_id).filter(Boolean)).size,
    };
  }, [rows]);

  return (
    <div className="space-y-4 lg:space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand flex items-center justify-center shadow-lg shadow-brand/20">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            A Comprar
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Lo que falta comprar según tus pedidos, con stock actual
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowForm((v) => !v)}
            className={cn(
              'flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase transition-all active:scale-95',
              showForm
                ? 'bg-brand text-white shadow-lg shadow-brand/20'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand'
            )}
          >
            <Plus className="w-4 h-4" /> {showForm ? 'Cerrar' : 'Agregar'}
          </button>
          <button
            onClick={() => exportToCSV(filtered)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand rounded-xl text-[10px] font-black uppercase transition-all active:scale-95"
          >
            <Download className="w-4 h-4" /> Exportar
          </button>
          <button
            onClick={() => void load(true)}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-700 disabled:opacity-60 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-brand/20 transition-all active:scale-95"
          >
            <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin')} /> Actualizar
          </button>
        </div>
      </div>

      {/* Línea manual: para lo que no viene de pedidos (indumentaria suelta, servicios, insumos) */}
      {showForm && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-brand/30 p-4 space-y-3">
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
            Compra manual (sin pedido)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="Qué comprar (ej: tela de sublimado)"
              className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand"
            />
            <input
              value={mQty}
              onChange={(e) => setMQty(e.target.value)}
              type="number"
              min={1}
              placeholder="Cantidad"
              className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand tabular-nums"
            />
            <select
              value={mSupplierId}
              onChange={(e) => setMSupplierId(e.target.value)}
              className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand"
            >
              <option value="">Sin proveedor</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <input
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
              placeholder="Notas (opcional)"
              className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 text-[10px] font-black uppercase text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={() => void addManualRow()}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand hover:bg-brand-700 disabled:opacity-60 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-brand/20 transition-all active:scale-95"
            >
              {saving ? 'Guardando…' : 'Agregar a la lista'}
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Ítems a comprar', value: stats.items, icon: Layers, color: 'brand' },
          { label: 'Unidades faltantes', value: stats.units, icon: Package, color: 'amber' },
          { label: 'Pedidos asociados', value: stats.orders, icon: ShoppingCart, color: 'sky' },
          { label: 'Proveedores', value: stats.suppliers, icon: Users, color: 'emerald' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-3 shadow-sm">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[8px] font-black uppercase text-slate-400 tracking-widest">{label}</span>
              <Icon className={cn('w-4 h-4', color === 'brand' ? 'text-brand' : color === 'amber' ? 'text-amber-500' : color === 'sky' ? 'text-sky-500' : 'text-emerald-500')} />
            </div>
            <p className="text-xl font-black text-slate-900 dark:text-white tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl overflow-x-auto">
          {STATUS_FILTERS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                'px-4 py-2 rounded-lg text-[9px] font-black uppercase whitespace-nowrap transition-colors',
                filter === key ? 'bg-white dark:bg-slate-800 text-brand shadow-md' : 'text-slate-400 hover:text-slate-600'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por cliente, producto, talle o proveedor…"
          className="flex-1 sm:max-w-xs px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand"
        />
      </div>

      {/* List */}
      {isLoading ? (
        <div className="h-75 w-full rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/50 flex items-center justify-center">
          <Skeleton className="w-32 h-16" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="h-75 w-full rounded-2xl bg-white dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-3">
            <CheckCircle className="w-6 h-6 text-emerald-500" />
          </div>
          <p className="text-sm font-black text-slate-700 dark:text-slate-200">No hay compras {filter !== 'ALL' ? STATUS_CONFIG[filter].label.toLowerCase() : ''} por mostrar</p>
          <p className="text-xs text-slate-400 mt-1">Presioná “Actualizar” para recalcular contra tus pedidos pendientes.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/40 text-left text-[9px] font-black uppercase tracking-widest text-slate-400">
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Talle / Color</th>
                  <th className="px-4 py-3 text-center">Ordenado</th>
                  <th className="px-4 py-3 text-center">Stock</th>
                  <th className="px-4 py-3 text-center">Falta</th>
                  <th className="px-4 py-3">Proveedor</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const cfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.PENDIENTE;
                  const CfgIcon = cfg.icon;
                  return (
                    <tr key={r.id} className="border-t border-slate-100 dark:border-slate-700/50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-800 dark:text-slate-100">
                          {r.manual_name ?? r.product?.name ?? 'Producto'}
                          {r.manual_name && (
                            <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded-md bg-brand/10 text-brand text-[8px] font-black uppercase tracking-wider align-middle">
                              manual
                            </span>
                          )}
                        </p>
                        {r.product?.sku && (
                          <p className="text-[10px] text-slate-400 font-mono">{r.product.sku}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{r.order?.customer_name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className="text-slate-600 dark:text-slate-300">{r.size_name ?? '—'}</span>
                        <span className="text-slate-300 dark:text-slate-600 mx-1">/</span>
                        <span className="text-slate-600 dark:text-slate-300">{r.color_name ?? '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono text-slate-500">{r.ordered_quantity}</td>
                      <td className="px-4 py-3 text-center font-mono text-slate-500">{r.available_stock}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-8 px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 font-black tabular-nums">
                          {r.shortfall_quantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{r.supplier?.name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <span className={cn('inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[9px] font-black uppercase', cfg.bg, cfg.text, cfg.border)}>
                            <CfgIcon className="w-3 h-3" /> {cfg.label}
                          </span>
                          {r.status === 'PENDIENTE' && (
                            <>
                              <button
                                onClick={() => void setRowStatus(r, 'RECIBIDO')}
                                title="Marcar como recibido"
                                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500 hover:bg-emerald-100 transition-colors"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => void setRowStatus(r, 'CANCELADO')}
                                title="Cancelar esta compra"
                                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-400 hover:text-rose-500 transition-colors"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
});

export const PurchaseRequestsDashboard = memo(() => (
  <ErrorBoundary>
    <PurchaseRequestsContent />
  </ErrorBoundary>
));
