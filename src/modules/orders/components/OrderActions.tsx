import { memo } from "react";
import { useState } from "react";
import Swal from "sweetalert2";
import type { OrderFormValues } from "../schemas/orderSchema";

interface OrderActionsProps {
  onSubmit: (data: OrderFormValues) => Promise<void>;
  onClose: () => void;
  isSubmitting: boolean;
  setIsSubmitting: (v: boolean) => void;
}

export const OrderActions = memo(function OrderActions({
  onSubmit,
  onClose,
  isSubmitting,
  setIsSubmitting,
}: OrderActionsProps) {
  return (
    <footer className="p-8 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 sticky bottom-0 z-20">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">
          Items del Pedido
        </h3>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-3xl font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 active:scale-95 transition-colors transition-transform transition-shadow"
      >
        {isSubmitting ? "GUARDANDO..." : "CONFIRMAR HOJA DE RUTA"}
      </button>

      <button
        type="button"
        onClick={onClose}
        className="w-full py-3 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-black text-xs uppercase tracking-widest hover:bg-white dark:hover:bg-slate-800 transition-colors mt-4"
      >
        Cancelar
      </button>
    </footer>
  );
});

OrderActions.displayName = "OrderActions";