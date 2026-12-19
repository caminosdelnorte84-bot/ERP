import React, { useRef } from 'react';
import { amountToWordsSpanish } from './utils/receiptFormatters';
import { formatAmount } from '../../shared/utils/format';
import { RaicesLogo } from '../../shared/components/ui/RaicesLogo';

export interface ReceiptProps {
  receiptRef?: React.RefObject<HTMLDivElement | null>;
  companyId: string;
  receiptNo?: string;
  items: Array<{ name: string; qty: number; price: number; unitPrice: number; desc?: string }>;
  customer?: { name: string; id?: string };
  total: number;
  date: string;
  logoUrl?: string;
  paymentMethod?: string;
  /** Venta completa (POS) en vez de pago a cuenta. Cambia el texto y el pie. */
  sale?: boolean;
  /** Desglose opcional para ventas: solo se imprime si se pasa. */
  subtotal?: number;
  iva?: number;
  discount?: number;
}

function TotalRow({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${accent ? 'text-base font-black text-amber-950' : 'text-xs text-stone-600'}`}>
      <span className="uppercase tracking-wider">{label}</span>
      <span className={`tabular-nums ${accent ? 'text-lg' : ''}`}>{value}</span>
    </div>
  );
}

export function Receipt({
  receiptRef,
  companyId,
  receiptNo,
  items,
  customer,
  total,
  date,
  logoUrl,
  paymentMethod = 'Efectivo',
  sale,
  subtotal,
  iva,
  discount,
}: ReceiptProps) {
  const internalRef = useRef<HTMLDivElement>(null);
  const ref = receiptRef ?? internalRef;

  if (!companyId) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-dashed border-amber-400/60 bg-amber-50/50 p-6 text-center text-sm text-amber-900 font-serif">
        Seleccione una empresa para emitir el recibo
      </div>
    );
  }

  const hasBreakdown = subtotal !== undefined;
  const concepto = sale ? 'pago' : 'pago a cuenta';

  const handlePrint = () => { if (ref.current) window.print(); };
  const handleShare = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`Recibo Raíces — N.º ${receiptNo || '001'} — ${formatAmount(total)} — ${date}`)}`,
      '_blank',
    );
  };

  return (
    <div>
      {/* Acciones (no se imprimen) */}
      <div className="mb-4 flex gap-2 print:hidden">
        <button
          onClick={handlePrint}
          className="rounded-lg bg-amber-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-50 shadow-sm transition-colors hover:bg-amber-950"
        >
          PDF / Imprimir
        </button>
        <button
          onClick={handleShare}
          className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-emerald-900"
        >
          WhatsApp
        </button>
      </div>

      {/* Documento */}
      <div
        ref={ref}
        className="relative mx-auto w-full max-w-[240mm] overflow-hidden bg-[#fffdf6] font-serif text-stone-900 shadow-2xl ring-1 ring-amber-900/10 print:max-w-none print:bg-white print:shadow-none print:ring-0"
      >
        {/* Marca de agua: logo Raíces al fondo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.05] print:opacity-[0.04]"
        >
          <RaicesLogo size={240} withText={false} href={null} className="!drop-shadow-none" />
        </div>

        {/* Barra superior */}
        <div className="h-1.5 bg-gradient-to-r from-amber-800 via-amber-500 to-amber-800 print:h-1" />

        <div className="relative px-9 py-7">
          {/* Encabezado */}
          <header className="flex items-start justify-between gap-6 border-b-2 border-amber-900/70 pb-5">
            <div className="flex items-center gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="h-14 w-14 shrink-0 rounded-2xl border-2 border-amber-800/25 bg-white object-contain p-1 shadow-sm"
                />
              ) : (
                <RaicesLogo size={56} withText={false} href={null} />
              )}
              <div>
                <h2 className="text-[22px] font-black uppercase leading-none tracking-[0.12em] text-amber-950">
                  Raíz Creativa
                </h2>
                <p className="mt-2 text-[10px] uppercase tracking-[0.24em] text-amber-800/70">
                  Taller de Impresión 3D · Sublimación
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] uppercase tracking-[0.24em] text-amber-800/70">Recibo N.º</p>
              <p className="text-3xl font-black leading-none tabular-nums text-amber-950">{receiptNo || '001'}</p>
              <p className="mt-2 text-[11px] tabular-nums text-stone-500">{date}</p>
            </div>
          </header>

          {/* Datos de la operación */}
          <section className="grid grid-cols-2 gap-x-8 gap-y-1 py-4 text-sm">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">Recibimos de</p>
              <p className="font-semibold text-stone-800">{customer?.name || 'Cliente de mostrador'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">Método de pago</p>
              <p className="font-semibold text-stone-800">{paymentMethod}</p>
            </div>
          </section>

          {/* Detalle de ítems */}
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-amber-900/30 text-[10px] uppercase tracking-[0.14em] text-amber-800/70">
                <th className="py-2 pr-2 text-left font-semibold">Detalle</th>
                <th className="px-2 text-right font-semibold">Cant.</th>
                <th className="px-2 text-right font-semibold">N.º art.</th>
                <th className="px-2 text-right font-semibold">Precio unit.</th>
                <th className="py-2 pl-2 text-right font-semibold">Importe</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, idx) => (
                <tr key={idx} className="border-b border-stone-200/80">
                  <td className="py-2 pr-2">
                    <span className="font-medium text-stone-800">{i.name}</span>
                    {i.desc && <span className="block text-[11px] text-stone-500">{i.desc}</span>}
                  </td>
                  <td className="px-2 text-right tabular-nums text-stone-600">{i.qty}</td>
                  <td className="px-2 text-right tabular-nums text-stone-500">{String(idx + 1).padStart(3, '0')}</td>
                  <td className="px-2 text-right tabular-nums text-stone-600">{formatAmount(i.unitPrice)}</td>
                  <td className="py-2 pl-2 text-right font-semibold tabular-nums text-stone-800">{formatAmount(i.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Monto en letras + totales */}
          <div className="mt-5 flex items-end justify-between gap-8">
            <p className="max-w-[58%] text-[11px] italic leading-relaxed text-stone-500">
              La suma de <strong className="text-stone-700">{formatAmount(total)}</strong> (
              {amountToWordsSpanish(total)}) en concepto de {concepto}
              {sale ? '.' : ' contra la entrega del producto.'}
            </p>
            <div className="w-47.5 shrink-0 space-y-1.5">
              {hasBreakdown ? (
                <>
                  <TotalRow label="Subtotal" value={formatAmount(subtotal!)} />
                  {discount !== undefined && discount > 0 && (
                    <TotalRow label="Descuento" value={`- ${formatAmount(discount)}`} />
                  )}
                  {iva !== undefined && iva > 0 && <TotalRow label="IVA (21%)" value={formatAmount(iva)} />}
                </>
              ) : (
                <p className="text-[11px] italic text-stone-500">
                  Saldo pendiente contra la entrega del producto.
                </p>
              )}
              <div className="border-t-2 border-amber-900/70 pt-2">
                <TotalRow accent label={sale ? 'Total' : 'Total (a cuenta)'} value={formatAmount(total)} />
              </div>
            </div>
          </div>

          {/* Pie */}
          <footer className="mt-9 border-t border-stone-300/80 pt-4">
            <p className="text-center text-sm font-semibold text-amber-900">¡Gracias por su confianza!</p>
            <p className="mt-1 text-center text-[10px] uppercase tracking-[0.2em] text-stone-400">
              Raíces ERP · Empresa {companyId}
            </p>

            <div className="mt-9 flex items-end justify-between gap-10">
              <div className="flex-1 border-t border-stone-400/70 pt-1.5 text-center text-[9px] uppercase tracking-[0.16em] text-stone-400">
                Firma y aclaración del cliente
              </div>
              <div className="flex-1 border-t border-stone-400/70 pt-1.5 text-center text-[9px] uppercase tracking-[0.16em] text-stone-400">
                DNI / CUIT
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
