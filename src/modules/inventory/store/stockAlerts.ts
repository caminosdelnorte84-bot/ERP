import { useNotifications } from '../../../shared/components/notifications/useNotifications';
import { useToastStore } from '../../../store/useToastStore';
import { STOCK_THRESHOLDS, type ProductVariant } from './useInventoryStore';

export function effectiveMinStock(v: ProductVariant): number {
  const minStock = v.minStock != null && typeof v.minStock === 'number' && v.minStock > 0 ? v.minStock : STOCK_THRESHOLDS.min;
  return typeof minStock === 'number' ? minStock : STOCK_THRESHOLDS.min;
}

const alertedSession = new Set<string>();

export function evaluateLowStock(
  prev: ProductVariant[],
  next: ProductVariant[],
  companyId: string,
) {
  if (!prev || prev.length === 0) return;
  const prevMap = new Map(prev.map(p => [p.id, p]));
  for (const v of next) {
    const prevV = prevMap.get(v.id);
    if (!prevV) continue;
    const threshold = effectiveMinStock(v);
    const wasOk = (prevV.stock_quantity || 0) > threshold;
    const isLow = (v.stock_quantity || 0) <= threshold;
    const key = `${companyId}:${v.id}`;
    if (wasOk && isLow) {
      const msg = `Stock bajo: ${v.product_name || 'Variante'} (${v.size_name || '—'} · ${v.color_name || '—'})`;
      useNotifications.getState().addNotification({
        title: 'Stock crítico',
        message: msg,
        type: 'warning',
      });
      useToastStore.getState().toast(msg, { type: 'warning' });
      alertedSession.add(key);
    } else if (!isLow && alertedSession.has(key)) {
      alertedSession.delete(key);
    }
  }
}
