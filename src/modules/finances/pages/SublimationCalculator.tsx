import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Zap,
  Wrench,
  DollarSign,
  Save,
  Trash2,
  RotateCcw,
  FileDown,
  AlertTriangle,
  Shirt,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useToastStore } from '../../../store/useToastStore';
import { hoursToTime, formatDate, formatDateTime } from '../../../shared/utils/format';
import { useBlankStore } from '../../blanks/store/useBlankStore';
import {
  SectionCard,
  Field,
  FieldSelect,
  TimeField,
  fmt,
  applyRounding,
  loadJSON,
  mergeDefaults,
  ROUNDING_LABELS,
  type RoundingStrategy,
} from '../shared/calcShared';

// ====================================================
// TIPOS
// ====================================================
interface Inputs {
  blankCost: number;
  supplyCost: number;
  pressTime: number;
  pressPower: number;
  electricityCost: number;
  pressAmortPerHour: number;
  prepTime: number;
  postTime: number;
  laborRate: number;
  fixedCostMonthly: number;
  fixedCostPercent: number;
  quantity: number;
  profitMargin: number;
  iva: number;
  designBonus: number;
  ownDesign: boolean;
  rounding: RoundingStrategy;
}

interface SavedJob {
  id: string;
  name: string;
  inputs: Inputs;
  finalPriceTotal: number;
  finalPriceUnit: number;
  savedAt: string;
}

interface Breakdown {
  cBase: number;
  cSupply: number;
  chElec: number;
  ch: number;
  cmo: number;
  cp: number;
  cpTotal: number;
  fixedProrated: number;
  designPlus: number;
  basePriceTotal: number;
  priceWithMarginTotal: number;
  priceWithIvaTotal: number;
  roundedTotal: number;
  roundedUnit: number;
}

// ====================================================
// CONSTANTES
// ====================================================
const DEFAULT_INPUTS: Inputs = {
  blankCost: 0,
  supplyCost: 0,
  pressTime: 0,
  pressPower: 1200,
  electricityCost: 160,
  pressAmortPerHour: 0,
  prepTime: 0,
  postTime: 0,
  laborRate: 0,
  fixedCostMonthly: 0,
  fixedCostPercent: 0,
  quantity: 1,
  profitMargin: 30,
  iva: 21,
  designBonus: 20,
  ownDesign: false,
  rounding: 'exact',
};

const DEFAULTABLE_KEYS = [
  'pressPower',
  'electricityCost',
  'pressAmortPerHour',
  'laborRate',
  'fixedCostMonthly',
  'profitMargin',
  'iva',
  'designBonus',
] as const;

const SKIP_ZERO_KEYS = [
  'electricityCost',
  'pressPower',
  'laborRate',
  'profitMargin',
  'iva',
  'fixedCostMonthly',
  'designBonus',
];

const HISTORY_KEY = 'raices-subli3d-history';
const DEFAULTS_KEY = 'raices-subli3d-defaults';
const LAST_BLANK_KEY = 'raices-subli3d-lastblank';

// ====================================================
// COMPONENTE PRINCIPAL
// ====================================================
export const SublimationCalculator = () => {
  const toast = useToastStore((s) => s.toast);
  const [searchParams] = useSearchParams();

  const [inputs, setInputs] = useState<Inputs>(() => {
    const base = mergeDefaults(DEFAULT_INPUTS, DEFAULTS_KEY, DEFAULTABLE_KEYS, SKIP_ZERO_KEYS);
    const c = parseFloat(searchParams.get('blankCost') ?? '');
    return {
      ...base,
      blankCost: Number.isFinite(c) && c > 0 ? c : base.blankCost,
    };
  });

  const [jobName, setJobName] = useState(() => searchParams.get('name') ?? '');
  const [history, setHistory] = useState<SavedJob[]>(() => loadJSON<SavedJob[]>(HISTORY_KEY) ?? []);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedBlankId, setSelectedBlankId] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const { blanks: stockBlanks, fetchBlanks } = useBlankStore();

  useEffect(() => {
    void fetchBlanks();
  }, [fetchBlanks]);

  const handleBlankPick = useCallback(
    (id: string) => {
      setSelectedBlankId(id);
      localStorage.setItem(LAST_BLANK_KEY, id);
      const b = useBlankStore.getState().blanks.find((x) => x.id === id);
      if (!b) return;
      setInputs((prev) => ({ ...prev, blankCost: b.cost_price || prev.blankCost }));
    },
    [],
  );

  // Auto-selección del blank con control de ref
  const autoBlankDone = useRef(false);
  useEffect(() => {
    if (autoBlankDone.current || stockBlanks.length === 0) return;
    autoBlankDone.current = true;
    const savedId = localStorage.getItem(LAST_BLANK_KEY);
    const pick = savedId ? stockBlanks.find((x) => x.id === savedId) : (stockBlanks.length === 1 ? stockBlanks[0] : undefined);
    if (pick) handleBlankPick(pick.id);
  }, [stockBlanks, handleBlankPick]);

  const set = useCallback(
    <K extends keyof Inputs>(key: K, value: Inputs[K]) =>
      setInputs((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const bd = useMemo<Breakdown>(() => {
    const {
      blankCost, supplyCost, pressTime, pressPower, electricityCost, pressAmortPerHour,
      prepTime, postTime, laborRate, fixedCostMonthly, fixedCostPercent,
      profitMargin, iva, designBonus, ownDesign, quantity, rounding,
    } = inputs;

    const qty = Math.max(1, Math.min(10000, quantity || 1)); // Bound máximo
    const cBase = blankCost;
    const cSupply = supplyCost;
    const chElec = (pressPower / 1000) * electricityCost * pressTime;
    const ch = chElec + pressAmortPerHour * pressTime;
    const cmo = (prepTime + postTime) * laborRate;
    const cp = cBase + cSupply + ch + cmo;
    const cpTotal = cp * qty;
    const fixedProrated = fixedCostMonthly * (fixedCostPercent / 100);
    const designPlus = ownDesign ? cpTotal * (designBonus / 100) : 0;
    const basePriceTotal = cpTotal + fixedProrated + designPlus;

    // Guard contra division por cero: límite a 99.99% si se ingresa 100
    const safeMargin = Math.min(99.99, Math.max(0, profitMargin));
    const priceWithMarginTotal = safeMargin < 100 ? basePriceTotal / (1 - safeMargin / 100) : basePriceTotal;
    const priceWithIvaTotal = priceWithMarginTotal * (1 + iva / 100);
    const roundedTotal = applyRounding(priceWithIvaTotal, rounding);

    return {
      cBase, cSupply, chElec, ch, cmo, cp, cpTotal, fixedProrated, designPlus,
      basePriceTotal, priceWithMarginTotal, priceWithIvaTotal, roundedTotal,
      roundedUnit: qty > 0 ? roundedTotal / qty : 0,
    };
  }, [inputs]);

  const warnings = useMemo(() => {
    const list: string[] = [];
    const { profitMargin, blankCost, quantity } = inputs;
    if (profitMargin >= 100) list.push('El margen debe ser menor a 100% (limitado a 99.99% para cálculos).');
    if (profitMargin > 80 && profitMargin < 100) list.push('Margen muy alto (>80%). ¿Es intencional?');
    if (blankCost <= 0) list.push('Falta el producto base (blank).');
    if (inputs.electricityCost <= 0) list.push('Costo eléctrico en $0.');
    if (quantity < 1) list.push('La cantidad mínima es 1.');
    if (quantity > 10000) list.push('Cantidad excesiva (>10000). Verificá el lote.');
    return list;
  }, [inputs]);

  const hasCriticalWarnings = warnings.some((w) => w.includes('100') && w.includes('margen'));

  const handleReset = useCallback(() => {
    setInputs(mergeDefaults(DEFAULT_INPUTS, DEFAULTS_KEY, DEFAULTABLE_KEYS, SKIP_ZERO_KEYS));
    setSelectedBlankId('');
    setJobName('');
    setEditingId(null);
  }, []);

  const handleSaveDefaults = useCallback(() => {
    // Se llama desde el botón del UI, su efecto es el de guardar defaults
    const toSave: Partial<Inputs> = {};
    for (const k of DEFAULTABLE_KEYS) {
      (toSave as Record<string, unknown>)[k] = inputs[k];
    }
    localStorage.setItem(DEFAULTS_KEY, JSON.stringify(toSave));
    toast('Predeterminados guardados', { type: 'success' });
  }, [inputs, toast]) // keep alive: used in UI button onClick

  const handleSaveHistory = useCallback(() => {
    const entry: SavedJob = {
      id: editingId ?? crypto.randomUUID(),
      name: jobName.trim() || `Sublimación ${new Date().toLocaleDateString('es-AR')}`,
      inputs: { ...inputs },
      finalPriceTotal: bd.roundedTotal,
      finalPriceUnit: bd.roundedUnit,
      savedAt: editingId ? history.find(j => j.id === editingId)?.savedAt ?? new Date().toISOString() : new Date().toISOString(),
    };

    setHistory(prev => {
      const filtered = editingId ? prev.filter(j => j.id !== editingId) : prev;
      const next = [entry, ...filtered].slice(0, 50);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });

    toast(editingId ? 'Presupuesto actualizado' : 'Guardado en el historial', { type: 'success' });
    setJobName('');
    setEditingId(null);
  }, [bd, editingId, history, inputs, jobName, toast]);

  const handleExportPDF = useCallback(async () => {
    const [{ default: JsPDF }, { autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new JsPDF();
    const primary: [number, number, number] = [234, 88, 12]; // Orange-600

    const sanitizedName = (jobName.trim() || "(sin nombre)").replace(/[<>]/g, "");

    doc.setFillColor(...primary);
    doc.rect(0, 0, 210, 34, "F");
    doc.setFontSize(18);
    doc.setTextColor(255);
    doc.text("Presupuesto de Sublimación", 14, 14);
    doc.setFontSize(10);
    doc.text(`Emitido: ${formatDateTime(new Date())}`, 14, 22);
    doc.text(`Trabajo: ${sanitizedName}`, 14, 29);

    doc.setTextColor(0);
    doc.setFontSize(12);
    doc.text("Datos técnicos", 14, 44);
    doc.setFontSize(9);
    doc.text(`Producto base: ${fmt(inputs.blankCost)}`, 14, 51);
    doc.text(`Cantidad: ${Math.max(1, inputs.quantity)}`, 14, 57);
    doc.text(`Insumos/u: ${fmt(inputs.supplyCost)} · Tiempo prensa: ${hoursToTime(inputs.pressTime)}`, 14, 63);

    autoTable(doc, {
      startY: 70,
      head: [["Concepto", "Valor"]],
      body: [
        ["Costo Producto Base", fmt(bd.cBase)],
        ["Costo Insumos", fmt(bd.cSupply)],
        ["Costo Máquina (Prensa)", fmt(bd.ch)],
        ["Mano de Obra", fmt(bd.cmo)],
        ["Costo Producción Unitario", fmt(bd.cp)],
        ["Costo Producción Lote", fmt(bd.cpTotal)],
        ["Costos Fijos Prorrateados", fmt(bd.fixedProrated)],
        ...(inputs.ownDesign ? [["Plus Diseño Propio", fmt(bd.designPlus)]] : []),
        ["Subtotal con Margen", fmt(bd.priceWithMarginTotal)],
        [`Total con IVA (${inputs.iva}%)`, fmt(bd.priceWithIvaTotal)],
        [`Final con Redondeo`, fmt(bd.roundedTotal)],
      ],
      theme: "grid",
      headStyles: { fillColor: primary, textColor: 255 },
      styles: { fontSize: 9 },
      columnStyles: { 1: { halign: "right" } },
    });

    const y = (doc as any).lastAutoTable?.finalY || 70;
    doc.setFillColor(255, 247, 237);
    doc.roundedRect(14, y + 10, 182, 16, 3, 3, "F");
    doc.setFontSize(12);
    doc.setTextColor(...primary);
    doc.text(`Total Presupuesto: ${fmt(bd.roundedTotal)}`, 20, y + 20);

    doc.save(`sublimacion-${Date.now()}.pdf`);
    toast('PDF generado', { type: 'success' });
  }, [bd, inputs, jobName, toast]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 p-4 md:p-8">
      {/* HEADER */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-orange-600 flex items-center justify-center shadow-lg shadow-orange-600/30 shrink-0">
            <Shirt size={28} className="text-white" aria-hidden />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white uppercase tracking-tight leading-none">
              Calculadora Sublimación
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Producto base, insumos, prensa, mano de obra y margen comercial.
            </p>
          </div>
        </div>

        <div className="flex-1 min-w-64 max-w-sm">
          <label htmlFor="job-name" className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1">
            Nombre del Trabajo
          </label>
          <input
            id="job-name"
            type="text"
            value={jobName}
            onChange={(e) => setJobName(e.target.value)}
            placeholder="Ej: Remera deportiva XL"
            className="w-full bg-slate-900 border border-slate-700 text-white text-sm font-bold rounded-xl px-4 py-3 focus:border-orange-500 transition-colors"
          />
        </div>
      </div>

      {/* ADVERTENCIAS */}
      {warnings.length > 0 && (
        <div className="space-y-2">
          {warnings.map((w, i) => (
            <div key={i} className={`flex items-start gap-3 px-4 py-3 rounded-2xl border ${hasCriticalWarnings ? 'bg-rose-500/10 border-rose-500/30' : 'bg-amber-500/10 border-amber-500/30'}`}>
              <AlertTriangle size={14} className={`shrink-0 mt-0.5 ${hasCriticalWarnings ? 'text-rose-400' : 'text-amber-400'}`} aria-hidden />
              <p className={`text-xs font-bold ${hasCriticalWarnings ? 'text-rose-300' : 'text-amber-300'}`}>{w}</p>
            </div>
          ))}
        </div>
      )}

      {/* INPUTS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <SectionCard icon={<Shirt size={16} />} title="1. Producto Base" color="bg-orange-600/20 text-orange-400">
          <FieldSelect
            id="blank-select"
            label="Elegir del inventario"
            value={selectedBlankId}
            onChange={handleBlankPick}
            options={[
              { value: '', label: '— Manual —' },
              ...stockBlanks.map(b => ({
                value: b.id,
                label: `${b.name} · ${fmt(b.cost_price)}`,
              })),
            ]}
          />
          <Field id="blank-cost" label="Costo base" value={inputs.blankCost} onChange={v => set('blankCost', v)} prefix="$" />
          <Field id="supply-cost" label="Insumos (papel+tinta)" value={inputs.supplyCost} onChange={v => set('supplyCost', v)} prefix="$" hint="por unidad" />
        </SectionCard>

        <SectionCard icon={<Zap size={16} />} title="2. Prensa / Máquina" color="bg-amber-600/20 text-amber-400">
          <TimeField id="press-time" label="Tiempo prensa" value={inputs.pressTime} onChange={v => set('pressTime', v)} hint="HH:MM" />
          <Field id="press-power" label="Potencia prensa" value={inputs.pressPower} onChange={v => set('pressPower', v)} suffix="W" step={10} />
          <Field id="elec-cost" label="Costo eléctrico" value={inputs.electricityCost} onChange={(v) => set('electricityCost', v)} prefix="$" suffix="/kWh" />
          <Field id="amort" label="Amortización" value={inputs.pressAmortPerHour} onChange={(v) => set('pressAmortPerHour', v)} prefix="$" suffix="/h" />
        </SectionCard>

        <SectionCard icon={<Wrench size={16} />} title="3. Mano de Obra" color="bg-violet-600/20 text-violet-400">
          <TimeField id="prep" label="Preparación" value={inputs.prepTime} onChange={v => set('prepTime', v)} hint="HH:MM" />
          <TimeField id="post" label="Terminación" value={inputs.postTime} onChange={v => set('postTime', v)} hint="HH:MM" />
          <Field id="rate" label="Tarifa hora" value={inputs.laborRate} onChange={v => set('laborRate', v)} prefix="$" suffix="/h" />
        </SectionCard>

        <SectionCard icon={<DollarSign size={16} />} title="4. Operativos y Lote" color="bg-emerald-600/20 text-emerald-400">
          <Field id="qty" label="Cantidad" value={inputs.quantity} onChange={v => set('quantity', Math.max(0, v))} step={1} />
          <Field id="margin" label="Margen" value={inputs.profitMargin} onChange={v => set('profitMargin', v)} suffix="%" />
          <Field id="iva" label="IVA" value={inputs.iva} onChange={v => set('iva', v)} suffix="%" />
          <FieldSelect
            id="rounding"
            label="Redondeo"
            value={inputs.rounding}
            onChange={v => set('rounding', v as RoundingStrategy)}
            options={Object.entries(ROUNDING_LABELS).map(([k, l]) => ({ value: k, label: l }))}
          />
        </SectionCard>
      </div>

      {/* RESULTADOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-orange-600 rounded-3xl p-8 text-center shadow-xl shadow-orange-600/30 flex flex-col items-center justify-center gap-2">
          <p className="text-[10px] font-black text-orange-200 uppercase tracking-widest">Total Presupuestado</p>
          <p className="text-5xl font-black text-white leading-none">{fmt(bd.roundedTotal)}</p>
          <p className="text-orange-100 text-xs font-bold">Lote de {inputs.quantity} piezas · {fmt(bd.roundedUnit)}/u</p>
        </div>

        <div className="lg:col-span-2 bg-slate-900 rounded-3xl border border-slate-800 p-6 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Costo Producción Unitario</span>
              <span className="text-white font-black">{fmt(bd.cp)}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total sin Margen ni IVA</span>
              <span className="text-white font-black">{fmt(bd.basePriceTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-orange-400 text-xs font-bold uppercase tracking-wider">Precio Final Sugerido</span>
              <span className="text-orange-400 font-black text-lg">{fmt(bd.roundedTotal)}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-6 flex-wrap">
            <button onClick={() => void handleExportPDF()} className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-colors">
              <FileDown size={14} className="inline mr-2" /> PDF
            </button>
            <button onClick={handleSaveHistory} className="flex-1 py-3 bg-orange-600 hover:bg-orange-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-colors">
              <Save size={14} className="inline mr-2" /> {editingId ? 'Actualizar' : 'Guardar'}
            </button>
            <button onClick={handleReset} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 font-black text-xs uppercase tracking-widest rounded-xl transition-colors">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* HISTORIAL */}
      {history.length > 0 && (
        <section className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
          <button onClick={() => setShowHistory(!showHistory)} className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-800/50">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Historial ({history.length})</span>
            {showHistory ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          {showHistory && (
            <div className="divide-y divide-slate-800">
              {history.map(h => (
                <div key={h.id} className="flex items-center justify-between px-6 py-4 group">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-white truncate">{h.name}</p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase">{formatDate(h.savedAt)} · {h.inputs.quantity}× {fmt(h.finalPriceUnit)}</p>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => { setInputs(h.inputs); setJobName(h.name); setEditingId(h.id); }} className="px-3 py-1.5 bg-orange-600/20 text-orange-400 text-[10px] font-black uppercase rounded-lg">Cargar</button>
                    <button onClick={() => { const n = history.filter(x => x.id !== h.id); setHistory(n); localStorage.setItem(HISTORY_KEY, JSON.stringify(n)); }} className="p-1.5 bg-rose-600/10 text-rose-500 rounded-lg"><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
