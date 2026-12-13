import { useState, useEffect, memo } from "react";
import { Edit, Plus } from 'lucide-react';
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { orderSchema, type OrderFormValues, type OrderItem } from "../schemas/orderSchema";
import { useCatalogStore } from "../../../store/useCatalogStore";
import { useCrmStore, type CustomerBalance } from "../../crm/store/useCrmStore";
import { useTenantStore } from "../../../store/useTenantStore";
import { supabase } from "../../../lib/supabase";
import Swal from "sweetalert2";
import type { Database } from "../../../shared/types/database.types";

import { OrderMatrixModal } from "./OrderMatrixModal";
import { OrderDesignLink, type OrderDesignMeta } from "./OrderDesignLink";

interface OrderFormProps {
  orderToEdit?: {
    id: string;
    due_date?: string;
    customer_name?: string;
    status?: string;
    business_unit?: string;
    items?: OrderItem[];
    total_amount?: number;
    advance_payment?: number;
    customer_id?: string;
    design_id?: string | null;
    design_product?: string | null;
    design_verdict?: 'ok' | 'warn' | 'bad' | null;
    design_client_approved?: boolean | null;
    design_quantity?: number | null;
    design_type?: string | null;
  } | null;
  onClose: () => void;
  onSuccess: () => void;
}

const mapStatusToEnglish = (status?: string): 'PENDING' | 'PARTIAL' | 'DELIVERED' | 'CANCELLED' => {
  const s = status?.toUpperCase();
  if (s === 'PENDIENTE' || s === 'PENDING') return 'PENDING';
  if (s === 'PARCIAL' || s === 'PARTIAL') return 'PARTIAL';
  if (s === 'FINALIZADO' || s === 'ENTREGADO' || s === 'DELIVERED') return 'DELIVERED';
  if (s === 'CANCELADO' || s === 'CANCELLED') return 'CANCELLED';
  return 'PENDING';
};

export const OrderForm = memo(
  ({ orderToEdit, onClose, onSuccess }: OrderFormProps) => {
    const {
      products,
      fetchAllCatalogs,
    } = useCatalogStore();
    
    // Ahora balances tiene el tipo correcto CustomerBalance[] importado desde useCrmStore
    const { balances, fetchBalances } = useCrmStore();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedClientId, setSelectedClientId] = useState(
      orderToEdit?.customer_id || "CONSUMIDOR_FINAL",
    );
    const [activeMatrixIndex, setActiveMatrixIndex] = useState<number | null>(
      null,
    );
    const [designMeta, setDesignMeta] = useState<OrderDesignMeta>({
      designId: orderToEdit?.design_id || null,
      productName: orderToEdit?.design_product || null,
      modelId: null,
      quantity: typeof orderToEdit?.design_quantity === 'number' && orderToEdit.design_quantity >= 1
        ? orderToEdit.design_quantity
        : 1,
      verdict: orderToEdit?.design_verdict ?? null,
      clientApproved: orderToEdit?.design_client_approved || false,
    });

    const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
    const [newCustomerDraft, setNewCustomerDraft] = useState({ name: "", phone: "", cuit: "", email: "" });
    const [newCustomerSaving, setNewCustomerSaving] = useState(false);

    const selectedClient =
      selectedClientId !== "CONSUMIDOR_FINAL"
        ? balances?.find((c) => c.id === selectedClientId) ?? null
        : null;

    const handleDesignMetaChange = (patch: Partial<OrderDesignMeta>) =>
      setDesignMeta((prev) => ({ ...prev, ...patch }));

    const handleCreateCustomer = async () => {
      const name = newCustomerDraft.name.trim();
      if (!name || newCustomerSaving) return;
      setNewCustomerSaving(true);
      try {
        const { addCustomer } = useCrmStore.getState();
        await addCustomer({
          name: name.toUpperCase(),
          type: "MINORISTA",
          phone: newCustomerDraft.phone.trim() || null,
          email: newCustomerDraft.email.trim() || null,
          cuit: newCustomerDraft.cuit.trim() || null,
          balance: 0,
          is_supplier: false,
        });
        const updated = useCrmStore.getState().balances;
        const found = updated.find((c) => c.name === name.toUpperCase());
        if (found) setSelectedClientId(found.id);
        setNewCustomerDraft({ name: "", phone: "", cuit: "", email: "" });
        setShowNewCustomerModal(false);
      } catch (err) {
        Swal.fire("Error", (err as Error).message, "error");
      } finally {
        setNewCustomerSaving(false);
      }
    };

    useEffect(() => {
      const sync = async () => {
        if (!products || products.length === 0) await fetchAllCatalogs();
        if (!balances || balances.length === 0) await fetchBalances();
      };
      sync();
    }, [products, balances, fetchAllCatalogs, fetchBalances]);

    const { register, control, handleSubmit, watch, setValue } =
      useForm<OrderFormValues>({
        resolver: zodResolver(orderSchema) as never,
        defaultValues: orderToEdit
          ? {
              dueDate: orderToEdit.due_date
                ? orderToEdit.due_date.substring(0, 10)
                : new Date().toISOString().split("T")[0],
              customerName: orderToEdit.customer_name || "Consumidor Final",
              status: mapStatusToEnglish(orderToEdit.status),
              businessUnit: (orderToEdit.business_unit || "ROJO_SHOWROOM") as "GENERAL" | "RAICES" | "RJ_CO" | "BITA_IT" | "ROJO_SHOWROOM" | "UNIFORMES",
              items: orderToEdit.items || [],
              totalAmount: Number(orderToEdit.total_amount || 0),
              advancePayment: Number(orderToEdit.advance_payment || 0),
            }
          : {
              dueDate: new Date().toISOString().split("T")[0],
              customerName: "Consumidor Final",
              status: "PENDING",
              businessUnit: "ROJO_SHOWROOM",
              items: [],
              totalAmount: 0,
              advancePayment: 0,
            },
      });

    const { fields, append, remove } = useFieldArray({
      control,
      name: "items",
    });
    const watchItems = watch("items") || [];

    useEffect(() => {
      if (selectedClientId && selectedClientId !== "CONSUMIDOR_FINAL") {
        const c = balances.find((x: CustomerBalance) => x.id === selectedClientId);
        if (c) setValue("customerName", c.name);
      } else {
        setValue("customerName", "Consumidor Final");
      }
    }, [selectedClientId, balances, setValue]);

    const onSubmit = async (data: OrderFormValues) => {
      if (isSubmitting) return;
      setIsSubmitting(true);

      try {
        const companyId = useTenantStore.getState().activeCompanyId;
        if (!companyId) throw new Error('Acción rechazada: Falta ID de compañía activa (Tenant).');

        if (designMeta.verdict === 'bad' && !designMeta.clientApproved) {
          setIsSubmitting(false);
          Swal.fire(
            'Diseño pixelado',
            "El diseño seleccionado no alcanza calidad para el producto elegido. Pedí aprobación al cliente y marcá la casilla, o cambiá el diseño/producto.",
            "warning",
          );
          return;
        }

        let totalOrdered = 0;
        let totalDelivered = 0;

        (data.items || []).forEach((item) => {
          (item.variations || []).forEach((v) => {
            totalOrdered += Number(v.quantityOrdered || 0);
            totalDelivered += Number(v.quantityDelivered || 0);
          });
        });

        let newStatus = data.status;
        if (
          newStatus !== "CANCELLED" &&
          newStatus !== "DELIVERED" &&
          totalOrdered > 0
        ) {
          if (totalDelivered >= totalOrdered) newStatus = "DELIVERED";
          else if (totalDelivered > 0) newStatus = "PARTIAL";
          else newStatus = "PENDING";
        }

        const orderPayload = {
          company_id: companyId,
          due_date: data.dueDate,
          customer_name: data.customerName,
          status: newStatus,
          business_unit: data.businessUnit,
          total_amount: Number(data.totalAmount || 0),
          advance_payment: Number(data.advancePayment || 0),
          items: data.items as never, // JSONB backup required by schema
          customer_id: selectedClientId === "CONSUMIDOR_FINAL" ? null : selectedClientId,
          design_id: designMeta.designId ?? null,
          design_product: designMeta.designId ? designMeta.productName : null,
          design_verdict: designMeta.designId ? designMeta.verdict : null,
          design_client_approved: designMeta.clientApproved,
          design_approved_at:
            designMeta.verdict === 'bad' && designMeta.clientApproved
              ? new Date().toISOString()
              : null,
          design_quantity: designMeta.quantity,
          design_type: designMeta.modelId
            ? "3d"
            : designMeta.designId
              ? "subli"
              : (orderToEdit?.design_type ?? null),
        };

        const upsertPayload: Database['public']['Tables']['orders']['Insert'] = orderToEdit
          ? { id: orderToEdit.id, ...orderPayload }
          : orderPayload;

        // 1. Inserción o Actualización de la tabla 'orders'
        const { data: savedOrder, error: orderError } = await supabase
          .from("orders")
          .upsert(upsertPayload, {
            onConflict: "id",
          })
          .select('id')
          .single();

        if (orderError) throw orderError;
        if (!savedOrder) throw new Error("No se pudo recuperar el ID de la orden guardada.");

        // 2. Mapeo relacional atómico para la tabla 'order_items' (Schema Enforcement)
        const flatOrderItems = (data.items || []).flatMap((item) => 
          (item.variations || []).map((v) => ({
            order_id: savedOrder.id,
            variant_id: v.variantId || null,
            quantity: Number(v.quantityOrdered || 0),
            price: 0 // Nota: El form actual no trae precio por variation en Hoja de Ruta, seteamos 0 por compatibilidad
          }))
        ).filter(item => item.variant_id && item.quantity > 0);

        if (orderToEdit) {
          // Si editamos, borramos los items viejos para recrear la relación
          const { error: delError } = await supabase.from('order_items').delete().eq('order_id', savedOrder.id);
          if (delError) console.warn('[OrderForm] Falla limpiando order_items antiguos', delError);
        }

        if (flatOrderItems.length > 0) {
          const { error: itemsError } = await supabase.from('order_items').insert(flatOrderItems as never);
          if (itemsError) throw new Error(`Error vinculando items relacionales: ${itemsError.message}`);
        }

        Swal.fire({
          icon: "success",
          title: "Hoja de Ruta Guardada",
          toast: true,
          position: "top-end",
          timer: 2000,
          showConfirmButton: false,
        });
        onSuccess();
      } catch (e: unknown) {
        console.error('Falla en la orden:', e);
        Swal.fire("Error Crítico de Servidor", (e as Error).message, "error");
      } finally {
        setIsSubmitting(false);
      }
    };

    const onValidationError = (errors: Record<string, { message?: string } | undefined>) => {
      const messages = Object.values(errors).map((e) => e?.message).filter(Boolean) as string[];
      const detail =
        messages.length > 0
          ? messages.slice(0, 3).join(" · ") + (messages.length > 3 ? ` · +${messages.length - 3} más` : "")
          : "Revisá el formulario y completá los campos obligatorios.";
      Swal.fire("Faltan datos para confirmar", detail, "warning");
    };

    const handleAddProductClick = async () => {
      // Filtrar productos por compañía activa
      const companyId = useTenantStore.getState().activeCompanyId;
      const companyProducts = (products || []).filter((p) => p.company_id === companyId);

      // Mostrar opciones del catálogo existente
      const catalogOptions = companyProducts.map((p) => `<option value="${p.id}">${p.name}</option>`).join("");

      // Input para nombre de nuevo producto (solo aparece si se quiere agregar uno nuevo)
      const { value: selectedId, isDenied } = await Swal.fire({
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
          // Primero intentar seleccionar producto existente
          const selectValue = (document.getElementById("sw-prod-id") as HTMLSelectElement).value;

          // Verificar si también hay un nombre nuevo
          const newNameInput = document.getElementById("sw-new-prod-name") as HTMLInputElement;
          const newName = newNameInput ? newNameInput.value.trim() : '';

          if (selectValue && selectValue !== '') {
            // Usuario eligió un producto existente
            return selectValue;
          } else if (newName) {
            // Usuario quiere agregar un nuevo producto - retornamos el nombre para crear después
            return newName;
          }
          // Ningún caso válido
          return null;
        },
        allowOutsideClick: false,
        allowEscapeKey: false,
      });

      if (isDenied) return;

      if (selectedId) {
        // Caso 1: Usuario seleccionó un producto existente del catálogo
        if (selectedId !== '') {
          const p = products.find((x) => x.id === selectedId);
          if (p)
            append({
              id: crypto.randomUUID(),
              type: "PRODUCT",
              productName: p.name,
              variations: [],
            });
        }
        // Caso 2: Usuario escribió un nombre nuevo de prenda
        else if (typeof selectedId === 'string' && selectedId.trim()) {
          // Agregar nuevo producto al catálogo y al carrito
          try {
            const newProduct = await useCatalogStore.getState().addProduct({
              name: selectedId.trim(),
              category: 'prendas',
              price: 0, // precio por defecto, se puede ajustar después
              cost_price: 0,
            });

            append({
              id: crypto.randomUUID(),
              type: "PRODUCT",
              productName: newProduct.name,
              variations: [],
            });
            Swal.fire("¡Listo!", `Prenda "${newProduct.name}" agregada al catálogo`, "success");
          } catch (err: any) {
            Swal.fire("Error", `No se pudo agregar la prenda: ${err.message}`, "error");
          }
        }
      }
    };

    return (
      <>
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 flex justify-end" style={{ overscrollBehavior: 'contain' }}>
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto animate-in slide-in-from-right duration-300 shadow-2xl flex flex-col">
            <header className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center sticky top-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md z-20">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter italic">
                {orderToEdit ? <><Edit className="w-4 h-4 text-slate-600" aria-hidden /><span> EDITAR PEDIDO</span></> : <><Plus className="w-4 h-4 text-slate-600" aria-hidden /><span> NUEVA HOJA DE RUTA</span></>}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar formulario"
                className="p-2 hover:bg-rose-50 dark:hover:bg-rose-900/20 text-slate-400 hover:text-rose-500 rounded-full transition-colors font-black"
              >
                ✕
              </button>
            </header>

            <form
              onSubmit={handleSubmit(onSubmit, onValidationError)}
              className="p-8 space-y-6 flex-1"
            >
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="order-due-date" className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">
                    Entrega Prometida
                  </label>
                  <input
                    id="order-due-date"
                    type="date"
                    {...register("dueDate")}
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
                    {...register("businessUnit")}
                    className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <option value="ROJO_SHOWROOM">ROJO SHOWROOM</option>
                    <option value="RAICES">RAÍCES</option>
                    <option value="UNIFORMES">UNIFORMES</option>
                    <option value="RJ_CO">RJ&CO.</option>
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

                {selectedClient && (
                  <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
                    <div className="space-y-1">
                      <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Cliente</p>
                      <p className="text-sm font-black text-blue-900 dark:text-blue-200 truncate">{selectedClient.name}</p>
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">{selectedClient.type}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Saldo</p>
                      <p className="text-sm font-black text-blue-900 dark:text-blue-200">
                        ${Number(selectedClient.balance || 0).toLocaleString("es-AR")}
                      </p>
                      <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">{selectedClient.phone || "Sin teléfono"}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Contacto</p>
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">{selectedClient.email || "Sin email"}</p>
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 truncate">{selectedClient.cuit ? `CUIT ${selectedClient.cuit}` : "Sin CUIT"}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70">Dirección</p>
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 line-clamp-2">{selectedClient.address || "Sin dirección"}</p>
                      {selectedClient.loyalty_points ? (
                        <p className="text-[11px] font-black text-amber-500">★ {selectedClient.loyalty_points} pts lealtad</p>
                      ) : null}
                    </div>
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
                    {...register("totalAmount")}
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
                    {...register("advancePayment")}
                    className="w-full p-4 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-emerald-900 dark:text-white font-black text-xl focus-visible:ring-2 focus-visible:ring-emerald-500"
                  />
                </div>
              </div>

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
                    + Prenda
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
                        aria-label={`Eliminar ${watchItems[i]?.productName || 'prenda'}`}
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
                        {watchItems[i]?.variations?.length > 0
                          ? "📦 EDITAR CANTIDADES"
                          : "+ CONFIGURAR MATRIZ"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <footer className="p-8 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 sticky bottom-0 z-20">
              <button
                type="submit"
                onClick={handleSubmit(onSubmit, onValidationError)}
                disabled={isSubmitting}
                className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-3xl font-black text-sm uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 active:scale-95 transition-colors transition-transform transition-shadow"
              >
                {isSubmitting ? "GUARDANDO..." : "CONFIRMAR HOJA DE RUTA"}
              </button>
            </footer>
          </div>
        </div>

        {activeMatrixIndex !== null && (() => {
          const foundProduct = products.find(
            (p) => p.name === watchItems[activeMatrixIndex]?.productName,
          );
          return foundProduct ? (
            <OrderMatrixModal
              product={foundProduct}
              currentVariations={(watchItems[activeMatrixIndex]?.variations as never) || []}
              onSave={(newVariations) => {
                setValue(`items.${activeMatrixIndex}.variations`, newVariations as never);
                setActiveMatrixIndex(null);
              }}
              onClose={() => setActiveMatrixIndex(null)}
              onRequestNewVariant={() => {}}
            />
          ) : null;
        })()}

        {showNewCustomerModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
              onClick={() => setShowNewCustomerModal(false)}
            />
            <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <header className="px-6 pt-6 pb-4">
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-blue-600" />
                  Nuevo cliente
                </h3>
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-1">
                  Se creará y seleccionará automáticamente
                </p>
              </header>
              <div className="px-6 space-y-3 pb-6">
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">
                    Nombre / Razón social <span className="text-red-500">*</span>
                  </label>
                  <input
                    autoFocus
                    value={newCustomerDraft.name}
                    onChange={(e) => setNewCustomerDraft((d) => ({ ...d, name: e.target.value }))}
                    placeholder="Ej. ACME SA"
                    className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">
                      Teléfono
                    </label>
                    <input
                      value={newCustomerDraft.phone}
                      onChange={(e) => setNewCustomerDraft((d) => ({ ...d, phone: e.target.value }))}
                      placeholder="+54 9 11 ..."
                      className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">
                      CUIT
                    </label>
                    <input
                      value={newCustomerDraft.cuit}
                      onChange={(e) => setNewCustomerDraft((d) => ({ ...d, cuit: e.target.value }))}
                      placeholder="30-12345678-9"
                      className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={newCustomerDraft.email}
                    onChange={(e) => setNewCustomerDraft((d) => ({ ...d, email: e.target.value }))}
                    placeholder="ventas@acme.com"
                    className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus-visible:ring-2 focus-visible:ring-blue-500 outline-none"
                  />
                </div>
              </div>
              <footer className="px-6 pb-6 flex gap-3 bg-slate-50 dark:bg-slate-950/40">
                <button
                  type="button"
                  onClick={() => setShowNewCustomerModal(false)}
                  className="flex-1 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-black text-xs uppercase tracking-widest hover:bg-white dark:hover:bg-slate-800 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleCreateCustomer}
                  disabled={!newCustomerDraft.name.trim() || newCustomerSaving}
                  className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/20 transition-colors"
                >
                  {newCustomerSaving ? "Creando..." : "Crear cliente"}
                </button>
              </footer>
            </div>
          </div>
        )}
      </>
    );
  },
);

OrderForm.displayName = "OrderForm";
