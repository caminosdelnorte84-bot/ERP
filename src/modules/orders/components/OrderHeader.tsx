import { memo } from "react";
import { useController } from "react-hook-form";
import { Plus } from "lucide-react";
import type { OrderFormValues } from "../schemas/orderSchema";
import type { CustomerBalance } from "../../crm/store/useCrmStore";
import { OrderDesignLink, type OrderDesignMeta } from "./OrderDesignLink";

interface OrderHeaderProps {
  control: ReturnType<typeof import("react-hook-form").useForm<OrderFormValues>>["control"];
  watchItems: OrderFormValues["items"];
  selectedClientId: string;
  setSelectedClientId: (id: string) => void;
  balances: CustomerBalance[] | undefined;
  designMeta: OrderDesignMeta;
  handleDesignMetaChange: (patch: Partial<OrderDesignMeta>) => void;
  showNewCustomerModal: boolean;
  setShowNewCustomerModal: (show: boolean) => void;
  activeCompanyId: string | null;
}

export const OrderHeader = memo(function OrderHeader({
  control,
  watchItems,
  selectedClientId,
  setSelectedClientId,
  balances,
  designMeta,
  handleDesignMetaChange,
  showNewCustomerModal,
  setShowNewCustomerModal,
  activeCompanyId,
}: OrderHeaderProps) {
  const { field: dueDateField } = useController({ control, name: "dueDate" });
  const { field: businessUnitField } = useController({ control, name: "businessUnit" });
  const { field: totalAmountField } = useController({ control, name: "totalAmount" });
  const { field: advancePaymentField } = useController({ control, name: "advancePayment" });
  const { field: notesField } = useController({ control, name: "notes" });

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label htmlFor="order-due-date" className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
            Entrega Prometida
          </label>
          <input
            id="order-due-date"
            type="date"
            {...dueDateField}
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500"
          />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="order-business-unit" className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
              Unidad
            </label>
            {designMeta.modelId ? (
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-cyan-600 text-white">3D</span>
            ) : designMeta.designId ? (
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-orange-600 text-white">SUBLI</span>
            ) : null}
          </div>
          <select
            id="order-business-unit"
            {...businessUnitField}
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <option value="ROJO_SHOWROOM">ROJO SHOWROOM</option>
            <option value="RAICES">RAÍCES</option>
            <option value="UNIFORMES">UNIFORMES</option>
            <option value="RJ_CO">RJ&amp;CO.</option>
            <option value="GENERAL">GENERAL</option>
            <option value="BITA_IT">BITA IT</option>
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="order-customer" className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
            Cliente / Organización
          </label>
          <button
            type="button"
            onClick={() => setShowNewCustomerModal(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[9px] font-black uppercase transition-colors"
          >
            <Plus className="w-3 h-3" /> Nuevo cliente
          </button>
        </div>
        <select
          id="order-customer"
          value={selectedClientId}
          onChange={(e) => setSelectedClientId(e.target.value)}
          className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <option value="CONSUMIDOR_FINAL">👤 CONSUMIDOR FINAL</option>
          {(balances || []).map((c: CustomerBalance) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.cuit ? ` · CUIT ${c.cuit}` : ""}
            </option>
          ))}
        </select>

        {selectedClientId !== "CONSUMIDOR_FINAL" && balances?.find((c) => c.id === selectedClientId) && (
          <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
            {(() => {
              const client = balances.find((c) => c.id === selectedClientId);
              if (!client) return null;
              return (
                <>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Cliente</p>
                    <p className="text-sm font-black text-blue-900 dark:text-blue-200 truncate">{client.name}</p>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">{client.type}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Saldo</p>
                    <p className="text-sm font-black text-blue-900 dark:text-blue-200">
                      ${Number(client.balance || 0).toLocaleString("es-AR")}
                    </p>
                    <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">{client.phone || "Sin teléfono"}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Contacto</p>
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">{client.email || "Sin email"}</p>
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">{client.cuit ? `CUIT ${client.cuit}` : "Sin CUIT"}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Dirección</p>
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 line-clamp-2">{client.address || "Sin dirección"}</p>
                    {client.loyalty_points ? (
                      <p className="text-[11px] font-black text-amber-500">★ {client.loyalty_points} pts lealtad</p>
                    ) : null}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      <OrderDesignLink value={designMeta} onChange={handleDesignMetaChange} />

      <div className="grid grid-cols-2 gap-4 bg-emerald-50 dark:bg-emerald-900/10 p-6 rounded-3xl border border-emerald-100 dark:border-emerald-900/30">
        <div className="space-y-1">
          <label htmlFor="order-total" className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">
            Total $
          </label>
          <input
            id="order-total"
            type="number"
            step="0.01"
            aria-label="Total del pedido en pesos"
            {...totalAmountField}
            className="w-full p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-900 dark:text-white font-black text-xl focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="order-advance" className="text-[10px] font-black uppercase text-emerald-600 tracking-widest">
            Seña $
          </label>
          <input
            id="order-advance"
            type="number"
            step="0.01"
            aria-label="Seña o adelanto en pesos"
            {...advancePaymentField}
            className="w-full p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-900 dark:text-white font-black text-xl focus-visible:ring-2 focus-visible:ring-emerald-500"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="order-notes" className="text-[10px] font-black uppercase text-slate-600 tracking-widest">
            Notas / Observaciones
          </label>
          <input
            id="order-notes"
            type="text"
            {...notesField}
            className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500"
            placeholder="Instrucciones especiales, requerimientos de impresión, etc."
          />
        </div>
      </div>
    </>
  );
});

OrderHeader.displayName = "OrderHeader";