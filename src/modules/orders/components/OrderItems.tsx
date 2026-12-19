import { memo } from "react";
import { useFieldArray, useController } from "react-hook-form";
import { Plus } from "lucide-react";
import type { OrderFormValues } from "../schemas/orderSchema";
import type { Product } from "../../../shared/types/database.types";

interface OrderItemsProps {
  control: ReturnType<typeof import("react-hook-form").useForm<OrderFormValues>>["control"];
  watchItems: OrderFormValues["items"];
  products: Product[] | undefined;
  activeCompanyId: string | null;
  activeMatrixIndex: number | null;
  setActiveMatrixIndex: (index: number | null) => void;
  setValue: (name: string, value: unknown) => void;
}

export const OrderItems = memo(function OrderItems({
  control,
  watchItems,
  products,
  activeCompanyId,
  activeMatrixIndex,
  setActiveMatrixIndex,
  setValue,
}: OrderItemsProps) {
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const handleAddProductClick = async () => {
    const companyProducts = (products || []).filter((p) => p.company_id === activeCompanyId);
    const catalogOptions = companyProducts.map((p) => `<option value="${p.id}">${p.name}</option>`).join("");

    const { value: selectedId, isDenied } = await import("sweetalert2").then((Swal) =>
      Swal.default.fire({
        title: "BUSCAR O AGREGAR PRENDA",
        html: `
          <select id="sw-prod-id" class="swal2-input w-full! m-0! rounded-xl! dark:bg-slate-800 dark:text-white">
            <option value="" disabled selected>Elegir del catálogo...</option>
            ${catalogOptions}
          </select>
          <br>
          <input type="text" id="sw-new-prod-name" class="swal2-input w-full! m-0! rounded-xl! dark:bg-slate-800 dark:text-white" placeholder="Nombre de nueva prenda (opcional)">
        `,
        showCancelButton: true,
        customClass: { popup: "dark:bg-slate-900 rounded-3xl" },
        preConfirm: () => {
          const selectValue = (document.getElementById("sw-prod-id") as HTMLSelectElement).value;
          const newNameInput = document.getElementById("sw-new-prod-name") as HTMLInputElement;
          const newName = newNameInput ? newNameInput.value.trim() : "";

          if (selectValue && selectValue !== "") {
            return selectValue;
          } else if (newName) {
            return newName;
          }
          return null;
        },
        allowOutsideClick: false,
        allowEscapeKey: false,
      })
    );

    if (isDenied || !selectedId) return;

    if (selectedId && typeof selectedId === "string") {
      if (selectedId !== "") {
        const p = products.find((x) => x.id === selectedId);
        if (p)
          append({
            id: crypto.randomUUID(),
            type: "PRODUCT",
            productName: p.name,
            variations: [],
          });
      } else if (selectedId.trim()) {
        try {
          const { addProduct } = await import("../../../store/useCatalogStore").then((m) => m.useCatalogStore.getState());
          const newProduct = await addProduct({
            name: selectedId.trim(),
            category: "prendas",
            price: 0,
            cost_price: 0,
          });

          append({
            id: crypto.randomUUID(),
            type: "PRODUCT",
            productName: newProduct.name,
            variations: [],
          });
          (await import("sweetalert2")).default.fire("¡Listo!", `Prenda "${newProduct.name}" agregada al catálogo`, "success");
        } catch (err: unknown) {
          (await import("sweetalert2")).default.fire("Error", `No se pudo agregar la prenda: ${(err as Error).message}`, "error");
        }
      }
    }
  };

  return (
    <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">
          Items del Pedido
        </h3>
        <button
          type="button"
          onClick={handleAddProductClick}
          className="px-4 py-2 bg-slate-900 dark:bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase"
        >
          <Plus className="w-3 h-3 inline-block mr-1" /> Prenda
        </button>
      </div>

      <div className="space-y-4">
        {fields.map((f, i) => (
          <div
            key={f.id}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 rounded-3xl shadow-sm relative"
          >
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`Eliminar ${watchItems[i]?.productName || "prenda"}`}
              className="absolute top-4 right-4 text-slate-300 hover:text-rose-500 transition-colors"
            >
              ✕
            </button>
            <h4 className="text-lg font-black text-slate-900 dark:text-white uppercase truncate pr-8">
              {watchItems[i]?.productName || "Cargando..."}
            </h4>
            <button
              type="button"
              onClick={() => setActiveMatrixIndex(i)}
              className="w-full mt-4 py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-[10px] font-black text-slate-400 hover:border-blue-500 hover:text-blue-500 transition-colors uppercase tracking-widest"
            >
              {watchItems[i]?.variations?.length > 0 ? "📦 EDITAR CANTIDADES" : "+ CONFIGURAR MATRIZ"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
});

OrderItems.displayName = "OrderItems";