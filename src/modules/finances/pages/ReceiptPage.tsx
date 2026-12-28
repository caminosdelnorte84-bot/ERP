import { useEffect, useMemo, useState } from 'react';
import { Receipt } from '../../receipt/Receipt';
import { useTenantStore } from '../../../store/useTenantStore';
import { useCrmStore } from '../../crm/store/useCrmStore';

export function ReceiptPage() {
  const companyId = useTenantStore((s) => s.activeCompanyId) || '';
  const { balances, fetchBalances, addCustomer } = useCrmStore();
  const [items, setItems] = useState([{ name: 'Taza', qty: 1, price: 3000, unitPrice: 3000 }]);
  const [customer, setCustomer] = useState<{ name: string; id?: string } | undefined>(undefined);
  const [customerQuery, setCustomerQuery] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(1);
  const [newItemPrice, setNewItemPrice] = useState(0);
  const [date] = useState(new Date().toLocaleDateString('es-AR') + ' ' + new Date().toLocaleTimeString('es-AR'));
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (companyId) fetchBalances();
  }, [companyId, fetchBalances]);

  const total = items.reduce((sum, i) => sum + i.price, 0);

  const trimmedQuery = customerQuery.trim();
  const matches = useMemo(() => {
    if (!trimmedQuery) return [];
    const q = trimmedQuery.toLowerCase();
    return balances.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 5);
  }, [balances, trimmedQuery]);

  const isNewName = trimmedQuery !== '' && !matches.some((c) => c.name.toLowerCase() === trimmedQuery.toLowerCase());

  const selectCustomer = (c: { name: string; id: string }) => {
    setCustomer({ name: c.name, id: c.id });
    setCustomerQuery(c.name);
  };

  const registerNewCustomer = async () => {
    const name = trimmedQuery.toUpperCase();
    if (!name || creating) return;
    setCreating(true);
    try {
      await addCustomer({ name, type: 'MINORISTA' });
      const fresh = useCrmStore.getState().balances.find((c) => c.name === name);
      setCustomer(fresh ? { name: fresh.name, id: fresh.id } : { name });
    } catch {
      alert('No se pudo registrar el cliente nuevo');
    } finally {
      setCreating(false);
    }
  };

  const addItem = () => {
    if (!newItemName.trim() || newItemPrice <= 0) return;
    setItems(prev => [...prev, { name: newItemName, qty: newItemQty, price: newItemPrice, unitPrice: Math.round(newItemPrice / newItemQty) }]);
    setNewItemName(''); setNewItemQty(1); setNewItemPrice(0);
  };

  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx));

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-black mb-4">Nuevo recibo</h1>
      <div className="mb-4 grid gap-2">
        {/* Cliente: vinculado a la base de clientes */}
        <div className="relative">
          <input
            value={customerQuery}
            placeholder="Buscar cliente…"
            className="border p-2 rounded w-full"
            onChange={e => { setCustomerQuery(e.target.value); setCustomer(undefined); }}
          />
          {matches.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border rounded shadow overflow-hidden">
              {matches.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectCustomer(c)}
                  className="block w-full text-left px-3 py-2 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-900/40"
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
          {isNewName && (
            <button
              type="button"
              onClick={registerNewCustomer}
              disabled={creating}
              className="mt-2 w-full border border-indigo-600 text-indigo-600 p-2 rounded font-bold text-sm disabled:opacity-50"
            >
              {creating ? 'Registrando…' : `Registrar "${trimmedQuery}" como cliente nuevo`}
            </button>
          )}
        </div>
        {customer && (
          <p className="text-xs text-emerald-700 font-bold">Cliente: {customer.name}</p>
        )}

        <div className="flex gap-2">
          <input value={newItemName} placeholder="Item" className="border p-2 rounded flex-1" onChange={e => setNewItemName(e.target.value)} />
          <input value={newItemQty} type="number" placeholder="Qty" className="border p-2 rounded w-16" onChange={e => setNewItemQty(Number(e.target.value))} />
          <input value={newItemPrice} type="number" placeholder="Total $" className="border p-2 rounded w-24" onChange={e => setNewItemPrice(Number(e.target.value))} />
          <button onClick={addItem} className="px-3 py-2 bg-indigo-600 text-white rounded font-bold">+ Agregar</button>
        </div>
      </div>

      <div className="mb-4">
        {items.map((i, idx) => (
          <div key={idx} className="flex justify-between items-center bg-slate-50 rounded px-3 py-2 mb-1 text-sm">
            <span>{i.name} × {i.qty}</span>
            <span className="font-mono">${i.price}</span>
            <button onClick={() => removeItem(idx)} className="text-red-500 font-bold">×</button>
          </div>
        ))}
      </div>

      <Receipt
        receiptRef={undefined}
        companyId={companyId}
        items={items}
        customer={customer}
        total={total}
        date={date}
      />
    </div>
  );
}
