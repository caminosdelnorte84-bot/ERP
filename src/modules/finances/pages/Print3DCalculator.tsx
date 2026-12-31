import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Printer,
  Zap,
  Wrench,
  DollarSign,
  Save,
  Trash2,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  FileDown,
  Settings2,
  RotateCcw,
  Pencil,
  AlertTriangle,
  Layers,
  Factory,
} from "lucide-react";
import { useToastStore } from "../../../store/useToastStore";
import { formatDate, formatDateTime, hoursToTime, timeToHours } from "../../../shared/utils/format";
import {
  applyRounding,
  ROUNDING_LABELS,
  type RoundingStrategy,
  SectionCard,
  Field,
  FieldSelect,
  TimeField,
  mergeDefaults,
  loadJSON
} from "../shared/calcShared";
import { useFilamentStore } from "../../filaments/store/useFilamentStore";
import { usePrintJobStore } from "../../printjobs/store/usePrintJobStore";

// ====================================================
// CONSTANTES Y PRESETS
// ====================================================
interface PrinterPreset {
  id: string;
  name: string;
  power: number;
  buildVolume: string;
  maxTemp: number;
  speed: string;
  layer: string;
  notes?: string;
}

const PRINTERS: PrinterPreset[] = [
  { id: "custom",  name: "Personalizada", power: 250, buildVolume: "—", maxTemp: 260, speed: "—", layer: "—", notes: "Ingresá la potencia manualmente" },
  { id: "ender3v1", name: "Creality Ender 3 v1", power: 250, buildVolume: "220×220×250", maxTemp: 260, speed: "50", layer: "0.2", notes: "Estándar de entrada" },
  { id: "ender3v2", name: "Creality Ender 3 V2", power: 250, buildVolume: "220×220×250", maxTemp: 260, speed: "50", layer: "0.2", notes: "Con pantalla y mejor base" },
  { id: "ender3s1", name: "Creality Ender 3 S1", power: 250, buildVolume: "220×220×270", maxTemp: 260, speed: "80", layer: "0.2", notes: "Extrusor directo" },
  { id: "ender3v3se", name: "Creality Ender 3 V3 SE", power: 350, buildVolume: "220×220×250", maxTemp: 260, speed: "180", layer: "0.2", notes: "Auto-levelling" },
  { id: "ender5plus", name: "Creality Ender 5 Plus", power: 500, buildVolume: "350×350×400", maxTemp: 260, speed: "80", layer: "0.2", notes: "Volumen grande" },
  { id: "ender5s1", name: "Creality Ender 5 S1", power: 500, buildVolume: "220×220×280", maxTemp: 260, speed: "80", layer: "0.2", notes: "Volumen medio-grande" },
  { id: "cr10", name: "Creality CR-10", power: 300, buildVolume: "300×300×400", maxTemp: 250, speed: "50", layer: "0.2", notes: "Clásico de gran volumen" },
  { id: "k1", name: "Creality K1", power: 480, buildVolume: "220×220×250", maxTemp: 300, speed: "600", layer: "0.2", notes: "CoreXY rápido" },
];

const DEFAULT_INPUTS = {
  printerModel: "ender3v1",
  pieceWeight: 0,
  rollPrice: 0,
  rollWeight: 1000,
  wasteFactor: 15,
  printTime: 0,
  machinePower: 250,
  electricityCost: 160,
  amortizationPerHour: 0,
  maintenancePerHour: 0,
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
  rounding: "exact" as RoundingStrategy,
};

const DEFAULTABLE_KEYS = [
  "machinePower", "electricityCost", "amortizationPerHour",
  "maintenancePerHour", "laborRate", "fixedCostMonthly",
  "profitMargin", "iva", "wasteFactor",
] as const;

const HISTORY_KEY = "raices-print3d-history";
const DEFAULTS_KEY = "raices-print3d-defaults";
const LAST_FILAMENT_KEY = "raices-print3d-last-filament";

interface SavedJob {
  id: string;
  name: string;
  inputs: typeof DEFAULT_INPUTS;
  finalPriceTotal: number;
  finalPriceUnit: number;
  savedAt: string;
}

// ====================================================
// COMPONENTE PRINCIPAL
// ====================================================
export const Print3DCalculator = () => {
  const toast = useToastStore((s) => s.toast);
  const [searchParams] = useSearchParams();

  const fromModelRef = useRef<string | null>(searchParams.get("fromModel"));
  const [inputs, setInputs] = useState(() => {
    const base = mergeDefaults(DEFAULT_INPUTS, DEFAULTS_KEY, DEFAULTABLE_KEYS);
    const w = parseFloat(searchParams.get("weight") ?? "");
    const t = searchParams.get("time");
    return {
      ...base,
      pieceWeight: isFinite(w) && w > 0 ? w : base.pieceWeight,
      printTime: t ? timeToHours(t) : base.printTime,
    };
  });

  const [jobName, setJobName] = useState(searchParams.get("name") ?? "");
  const [history, setHistory] = useState<SavedJob[]>(() => loadJSON<SavedJob[]>(HISTORY_KEY) ?? []);
  const [showHistory, setShowHistory] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedFilamentId, setSelectedFilamentId] = useState<string>("");

  const { filaments: stockFilaments, fetchFilaments } = useFilamentStore();

  useEffect(() => { void fetchFilaments(); }, [fetchFilaments]);

  // Selección automática de filamento con ref de control para evitar loops
  const autoFilamentDone = useRef(false);
  useEffect(() => {
    if (autoFilamentDone.current || stockFilaments.length === 0) return;
    autoFilamentDone.current = true;
    const savedId = localStorage.getItem(LAST_FILAMENT_KEY);
    const pick = stockFilaments.find(f => f.id === savedId) ?? (stockFilaments.length === 1 ? stockFilaments[0] : undefined);
    if (pick) {
      setSelectedFilamentId(pick.id);
      setInputs(prev => ({ ...prev, rollWeight: pick.spool_weight_g || 1000, rollPrice: pick.cost_per_kg ?? prev.rollPrice }));
    }
  }, [stockFilaments]);

  const handleFilamentPick = useCallback((id: string) => {
    setSelectedFilamentId(id);
    localStorage.setItem(LAST_FILAMENT_KEY, id);
    const f = useFilamentStore.getState().filaments.find(x => x.id === id);
    if (!f) return;
    setInputs(prev => ({
      ...prev,
      rollWeight: f.spool_weight_g || 1000,
      rollPrice: f.cost_per_kg ?? prev.rollPrice,
    }));
  }, []);

  const set = useCallback(<K extends keyof typeof DEFAULT_INPUTS>(key: K, value: (typeof DEFAULT_INPUTS)[K]) =>
    setInputs(prev => ({ ...prev, [key]: value })), []);

  const printer = useMemo(() => PRINTERS.find(p => p.id === inputs.printerModel) ?? PRINTERS[0], [inputs.printerModel]);

  const handlePrinterChange = useCallback((id: string) => {
    const preset = PRINTERS.find(p => p.id === id);
    setInputs(prev => ({
      ...prev,
      printerModel: id,
      machinePower: preset ? preset.power : prev.machinePower,
    }));
  }, []);

  // Motor de cálculo con defensas contra Infinity / NaN
  const bd = useMemo(() => {
    const { pieceWeight, rollPrice, rollWeight, wasteFactor, printTime, machinePower, electricityCost, amortizationPerHour, maintenancePerHour, prepTime, postTime, laborRate, fixedCostMonthly, fixedCostPercent, profitMargin, iva, designBonus, ownDesign, quantity, rounding } = inputs;
    const qty = Math.max(1, quantity || 1);
    const cm = pieceWeight * (rollWeight > 0 ? rollPrice / rollWeight : 0) * (1 + wasteFactor / 100);
    const chElec = (machinePower / 1000) * electricityCost;
    const ch = printTime * (chElec + amortizationPerHour + maintenancePerHour);
    const cmo = (prepTime + postTime) * laborRate;
    const cp = cm + ch + cmo;
    const cpTotal = cp * qty;
    const fixedProrated = fixedCostMonthly * (fixedCostPercent / 100);
    const designPlus = ownDesign ? cpTotal * (designBonus / 100) : 0;
    const basePriceTotal = cpTotal + fixedProrated + designPlus;

    // Guard contra profitMargin = 100 (división por cero / Infinity)
    const safeMargin = Math.min(99.99, Math.max(0, profitMargin));
    const priceWithMarginTotal = safeMargin < 100 ? basePriceTotal / (1 - safeMargin / 100) : basePriceTotal;
    const priceWithIvaTotal = priceWithMarginTotal * (1 + iva / 100);
    const roundedTotal = applyRounding(priceWithIvaTotal, rounding);

    return {
      cm, chElec, ch, cmo, cp, cpTotal, fixedProrated, designPlus,
      basePriceTotal, priceWithMarginTotal, priceWithIvaTotal, roundedTotal,
      roundedUnit: qty > 0 ? roundedTotal / qty : 0,
    };
  }, [inputs]);

  // Validaciones y advertencias
  const warnings = useMemo(() => {
    const list: string[] = [];
    const { profitMargin, rollWeight, pieceWeight, printTime, quantity, wasteFactor } = inputs;
    if (profitMargin >= 100) list.push("El margen de beneficio debe ser menor a 100% (se ha limitado a 99.99% para evitar errores).");
    if (profitMargin > 80 && profitMargin < 100) list.push("El margen es muy alto (>80%). Verificá que sea intencional.");
    if (rollWeight <= 0) list.push("El peso del rollo debe ser mayor a 0 para calcular el material.");
    if (inputs.rollPrice <= 0) list.push("Falta el filamento: elegí uno del inventario o cargá el precio del rollo.");
    if (inputs.electricityCost <= 0) list.push("El costo eléctrico está en $0 — revisalo si el precio te da bajo.");
    if (pieceWeight <= 0) list.push("Falta el peso de la pieza.");
    if (printTime <= 0) list.push("Falta el tiempo de impresión.");
    if (quantity < 1) list.push("La cantidad de piezas debe ser al menos 1.");
    if (quantity > 1000) list.push("Cantidad elevada (>1000 piezas). Verificá el lote.");
    if (wasteFactor >= 100) list.push("El factor de desperdicio debe ser menor a 100%.");
    return list;
  }, [inputs]);

  const handleReset = useCallback(() => {
    setInputs(DEFAULT_INPUTS);
    setJobName("");
    setEditingId(null);
  }, []);

  const handleSave = useCallback(() => {
    const qty = Math.max(1, inputs.quantity || 1);
    const entry: SavedJob = {
      id: editingId ?? crypto.randomUUID(),
      name: jobName.trim() || `Trabajo ${new Date().toLocaleDateString("es-AR")}`,
      inputs: { ...inputs, quantity: qty },
      finalPriceTotal: bd.roundedTotal,
      finalPriceUnit: bd.roundedUnit,
      savedAt: editingId ? history.find(j => j.id === editingId)?.savedAt ?? new Date().toISOString() : new Date().toISOString(),
    };

    setHistory(prev => {
      const existing = editingId ? prev.filter(j => j.id !== editingId) : prev;
      const updated = [entry, ...existing].slice(0, 10);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });

    toast(editingId ? "Trabajo actualizado" : "Trabajo guardado en el historial", { type: "success" });
    setJobName("");
    setEditingId(null);
  }, [jobName, inputs, bd, editingId, history, toast]);

  const handleLoad = useCallback((job: SavedJob) => {
    setInputs(prev => mergeDefaults({ ...DEFAULT_INPUTS, ...job.inputs, printerModel: job.inputs.printerModel || prev.printerModel }, DEFAULTS_KEY, DEFAULTABLE_KEYS));
    setJobName(job.name);
    setEditingId(job.id);
    setShowHistory(false);
  }, []);

  const handleDelete = useCallback((id: string) => {
    setHistory(prev => {
      const updated = prev.filter(j => j.id !== id);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
    if (editingId === id) setEditingId(null);
    toast("Trabajo eliminado", { type: "info" });
  }, [editingId, toast]);

  const handleSaveDefaults = useCallback(() => {
    const toStore: Partial<Record<(typeof DEFAULTABLE_KEYS)[number], number>> = {};
    for (const k of DEFAULTABLE_KEYS) {
      const v = inputs[k];
      if (typeof v === "number" && isFinite(v)) toStore[k] = v;
    }
    localStorage.setItem(DEFAULTS_KEY, JSON.stringify(toStore));
    toast("Valores guardados como predeterminados", { type: "success" });
  }, [inputs, toast]);

  const handleRestoreDefaults = useCallback(() => {
    localStorage.removeItem(DEFAULTS_KEY);
    setInputs(prev => ({ ...DEFAULT_INPUTS, printerModel: prev.printerModel }));
    toast("Predeterminados restaurados", { type: "info" });
  }, [toast]);

  const handleSendToProduction = useCallback(async () => {
    const qty = Math.max(1, inputs.quantity || 1);
    try {
      const filament = stockFilaments.find(f => f.id === selectedFilamentId);
      await usePrintJobStore.getState().addJob({
        name: jobName.trim() || `Trabajo ${new Date().toLocaleDateString("es-AR")}`,
        status: "en_cola",
        inputs: { ...inputs } as unknown as Record<string, unknown>,
        printer_name: printer.name,
        filament_id: selectedFilamentId || null,
        filament_label: filament ? `${filament.brand} ${filament.material} ${filament.color_name ?? ""}`.replace(/\s+/g, " ").trim() : null,
        quantity: qty,
        est_weight_g: inputs.pieceWeight * qty,
        est_time_h: Number((inputs.printTime * qty).toFixed(2)),
        est_cost_total: Number((bd.cpTotal + bd.fixedProrated).toFixed(2)),
        est_price_total: Number(bd.roundedTotal.toFixed(2)),
        model_id: fromModelRef.current || null,
      });
      toast("Trabajo enviado a Producción 3D", { type: "success" });
    } catch (err) {
      console.error(err);
      toast("No se pudo enviar a producción", { type: "error" });
    }
  }, [bd, inputs, jobName, printer, selectedFilamentId, stockFilaments, toast]);

  // Exportación PDF con sanitización de texto
  const handleExportPDF = useCallback(async () => {
    const [{ default: JsPDF }, { autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new JsPDF();
    const primary: [number, number, number] = [124, 58, 237];

    const sanitizedJobName = (jobName.trim() || "(sin nombre)").replace(/[<>]/g, "");

    doc.setFillColor(...primary);
    doc.rect(0, 0, 210, 34, "F");
    doc.setFontSize(18);
    doc.setTextColor(255);
    doc.text("Presupuesto - Impresión 3D", 14, 14);
    doc.setFontSize(10);
    doc.text(`Emitido: ${formatDateTime(new Date())}`, 14, 22);
    doc.text(`Trabajo: ${sanitizedJobName}`, 14, 29);

    doc.setTextColor(0);
    doc.setFontSize(12);
    doc.text("Datos del trabajo", 14, 44);
    doc.setFontSize(9);
    doc.text(`Impresora: ${printer.name} (potencia ${printer.power}W)`, 14, 51);
    doc.text(`Cantidad de piezas: ${Math.max(1, inputs.quantity || 1)}`, 14, 57);
    doc.text(`Peso por pieza: ${inputs.pieceWeight} g · Desperdicio: ${inputs.wasteFactor}%`, 14, 63);
    doc.text(`Tiempo por pieza: ${hoursToTime(inputs.printTime)} · Prep: ${hoursToTime(inputs.prepTime)} · Post: ${hoursToTime(inputs.postTime)}`, 14, 69);

    const fmtPdf = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

    autoTable(doc, {
      startY: 76,
      head: [["Concepto", "Valor"]],
      body: [
        ["Costo Material (por unidad)", fmtPdf(bd.cm)],
        ["Costo Máquina (por unidad)", fmtPdf(bd.ch)],
        ["Mano de Obra (por unidad)", fmtPdf(bd.cmo)],
        ["Costo Producción (por unidad)", fmtPdf(bd.cp)],
        ["Costo Producción del lote", fmtPdf(bd.cpTotal)],
        ["Costos fijos prorrateados", fmtPdf(bd.fixedProrated)],
        ...(inputs.ownDesign ? [["Plus diseño propio", fmtPdf(bd.designPlus)]] : []),
        ["Base antes de margen", fmtPdf(bd.basePriceTotal)],
        [`Precio con margen (${inputs.profitMargin}%)`, fmtPdf(bd.priceWithMarginTotal)],
        [`Precio con IVA (${inputs.iva}%)`, fmtPdf(bd.priceWithIvaTotal)],
        [`Redondeo: ${ROUNDING_LABELS[inputs.rounding]}`, fmtPdf(bd.roundedTotal)],
      ],
      theme: "grid",
      headStyles: { fillColor: primary, textColor: 255, fontStyle: "bold" },
      styles: { fontSize: 9 },
      columnStyles: { 1: { halign: "right" } },
    });

    const y = (doc as InstanceType<typeof JsPDF> & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 70;

    doc.setFillColor(230, 230, 255);
    doc.roundedRect(14, y + 10, 182, 16, 3, 3, "F");
    doc.setFontSize(12);
    doc.setTextColor(...primary);
    doc.text(`Precio total: ${fmtPdf(bd.roundedTotal)}`, 20, y + 20);
    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text(`Precio por unidad: ${fmtPdf(bd.roundedUnit)} (lote de ${Math.max(1, inputs.quantity || 1)} piezas)`, 20, y + 28);

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Validez del presupuesto: 15 días. Precios sujetos a modificación sin previo aviso.", 14, 288);

    const blob = doc.output("blob");
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    toast("PDF generado", { type: "success" });
  }, [bd, inputs, jobName, printer, toast]);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* HEADER */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-violet-600 flex items-center justify-center shadow-lg shadow-violet-600/30 shrink-0">
            <Printer size={28} className="text-white" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white uppercase tracking-tight leading-none">
              Calculadora Impresión 3D
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Motor de costos robusto con material, máquina, mano de obra, lote, redondeo y presets.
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
            placeholder="Ej: Pieza articulada serie A"
            className="w-full bg-slate-900 border border-slate-700 text-white text-sm font-bold rounded-xl px-4 py-3 focus:border-violet-500 transition-colors placeholder:text-slate-600"
          />
        </div>
      </div>

      {/* EDICIÓN */}
      {editingId && (
        <div className="flex items-center gap-3 px-4 py-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
          <Pencil size={14} className="text-amber-400 shrink-0" aria-hidden />
          <p className="text-xs font-black text-amber-300">
            Editando: {jobName.trim() || "trabajo sin nombre"}
          </p>
          <button
            onClick={() => { setEditingId(null); setJobName(""); }}
            className="ml-auto text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-white transition-colors"
          >
            Cancelar edición
          </button>
        </div>
      )}

      {/* ADVERTENCIAS */}
      {warnings.length > 0 && (
        <div className="space-y-2">
          {warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-3 px-4 py-3 rounded-2xl border bg-amber-500/10 border-amber-500/30">
              <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-400" aria-hidden />
              <p className="text-xs font-bold text-amber-300">{w}</p>
            </div>
          ))}
        </div>
      )}

      {/* GRID DE INPUTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <SectionCard icon={<span className="text-base">🧶</span>} title="1. Impresora y Material" color="bg-violet-600/20 text-violet-400">
          <FieldSelect
            id="printer-model"
            label="Modelo de impresora"
            value={inputs.printerModel}
            onChange={handlePrinterChange}
            options={PRINTERS.map((p) => ({ value: p.id, label: p.name }))}
          />
          {printer.id !== "custom" && (
            <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700 text-[10px] font-bold text-slate-400 space-y-1">
              <p className="flex justify-between"><span>Volumen:</span><span className="text-slate-200">{printer.buildVolume} mm</span></p>
              <p className="flex justify-between"><span>Temp. máx.:</span><span className="text-slate-200">{printer.maxTemp}°C</span></p>
              <p className="flex justify-between"><span>Velocidad:</span><span className="text-slate-200">{printer.speed} mm/s</span></p>
              <p className="flex justify-between"><span>Capa:</span><span className="text-slate-200">{printer.layer} mm</span></p>
            </div>
          )}

          <Field id="piece-weight" label="Peso de la pieza" value={inputs.pieceWeight} onChange={(v) => set("pieceWeight", v)} suffix="g" step={1} />

          {stockFilaments.length > 0 && (
            <FieldSelect
              id="filament-stock"
              label="Filamento del inventario"
              value={selectedFilamentId}
              onChange={handleFilamentPick}
              options={[
                { value: "", label: "Manual (cargá precio abajo)" },
                ...stockFilaments.map((f) => ({
                  value: f.id,
                  label: `${f.brand} ${f.material} ${f.color_name ?? ""} · ${Math.round(f.remaining_g)}g`.replace(/\s+/g, " "),
                })),
              ]}
            />
          )}

          <Field id="roll-price" label="Precio del rollo" value={inputs.rollPrice} onChange={(v) => set("rollPrice", v)} prefix="$" />
          <Field id="roll-weight" label="Peso del rollo" value={inputs.rollWeight} onChange={(v) => set("rollWeight", v)} suffix="g" step={1} hint="default 1000 g" />
          <Field id="waste-factor" label="Factor de desperdicio" value={inputs.wasteFactor} onChange={(v) => set("wasteFactor", v)} suffix="%" step={1} hint="default 15%" />

          <div className="mt-1 p-3 bg-violet-600/10 rounded-xl border border-violet-600/20 flex justify-between items-center">
            <span className="text-[10px] font-black text-violet-400 uppercase tracking-wider">C. Material / pieza</span>
            <span className="text-sm font-black text-violet-300">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.cm)}</span>
          </div>
        </SectionCard>

        <SectionCard icon={<Zap size={16} aria-hidden />} title="2. Máquina / Impresión" color="bg-amber-600/20 text-amber-400">
          <TimeField id="print-time" label="Tiempo por pieza" value={inputs.printTime} onChange={(v) => set("printTime", v)} hint="HH:MM" />
          <Field id="machine-power" label="Potencia" value={inputs.machinePower} onChange={(v) => set("machinePower", v)} suffix="W" step={10} />
          <Field id="elec-cost" label="Costo eléctrico" value={inputs.electricityCost} onChange={(v) => set("electricityCost", v)} prefix="$" suffix="/kWh" />
          <Field id="amortization" label="Amortización" value={inputs.amortizationPerHour} onChange={(v) => set("amortizationPerHour", v)} prefix="$" suffix="/h" />
          <Field id="maintenance" label="Mantenimiento" value={inputs.maintenancePerHour} onChange={(v) => set("maintenancePerHour", v)} prefix="$" suffix="/h" />

          <div className="mt-1 p-3 bg-amber-600/10 rounded-xl border border-amber-600/20 space-y-1">
            <div className="flex justify-between">
              <span className="text-[9px] font-bold text-amber-600 uppercase">Costo eléctrico/h</span>
              <span className="text-[10px] font-black text-amber-500">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.chElec)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider">C. Máquina / pieza</span>
              <span className="text-sm font-black text-amber-300">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.ch)}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard icon={<Wrench size={16} aria-hidden />} title="3. Mano de Obra" color="bg-emerald-600/20 text-emerald-400">
          <TimeField id="prep-time" label="Prep. por pieza" value={inputs.prepTime} onChange={(v) => set("prepTime", v)} hint="HH:MM" />
          <TimeField id="post-time" label="Post-proc. por pieza" value={inputs.postTime} onChange={(v) => set("postTime", v)} hint="HH:MM" />
          <Field id="labor-rate" label="Tarifa hora hombre" value={inputs.laborRate} onChange={(v) => set("laborRate", v)} prefix="$" suffix="/h" />

          <div className="mt-1 p-3 bg-emerald-600/10 rounded-xl border border-emerald-600/20 flex justify-between items-center">
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider">C. Mano de Obra / pieza</span>
            <span className="text-sm font-black text-emerald-300">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.cmo)}</span>
          </div>
        </SectionCard>

        <SectionCard icon={<DollarSign size={16} aria-hidden />} title="4. Operativos y Precio" color="bg-indigo-600/20 text-indigo-400">
          <Field id="quantity" label="Cantidad de piezas" value={inputs.quantity} onChange={(v) => set("quantity", Math.max(0, Math.min(10000, v)))} suffix="und" step={1} />
          <Field id="fixed-monthly" label="Costos fijos mensuales" value={inputs.fixedCostMonthly} onChange={(v) => set("fixedCostMonthly", v)} prefix="$" />
          <Field id="fixed-pct" label="% asignado a este trabajo" value={inputs.fixedCostPercent} onChange={(v) => set("fixedCostPercent", v)} suffix="%" step={1} />
          <Field id="profit-margin" label="Margen de beneficio" value={inputs.profitMargin} onChange={(v) => set("profitMargin", v)} suffix="%" step={1} />
          <Field id="iva" label="IVA / Impuesto" value={inputs.iva} onChange={(v) => set("iva", v)} suffix="%" step={1} />

          <FieldSelect
            id="rounding"
            label="Estrategia de redondeo"
            value={inputs.rounding}
            onChange={(v) => set("rounding", v as RoundingStrategy)}
            options={(Object.keys(ROUNDING_LABELS) as RoundingStrategy[]).map((k) => ({ value: k, label: ROUNDING_LABELS[k] }))}
          />

          <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700 space-y-2">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                id="own-design"
                type="checkbox"
                checked={inputs.ownDesign}
                onChange={(e) => set("ownDesign", e.target.checked)}
                className="w-4 h-4 rounded accent-violet-500 cursor-pointer"
              />
              <div>
                <span className="text-xs font-black text-white flex items-center gap-1">
                  <Sparkles size={12} className="text-violet-400" aria-hidden />
                  Diseño Propio
                </span>
                <span className="text-[9px] text-slate-500 font-bold">Aplica plus de valor sobre el lote</span>
              </div>
            </label>
            {inputs.ownDesign && (
              <Field id="design-bonus" label="Plus por diseño" value={inputs.designBonus} onChange={(v) => set("designBonus", v)} suffix="%" step={5} />
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSaveDefaults}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-black uppercase tracking-wider rounded-xl transition-colors"
            >
              <Settings2 size={12} aria-hidden /> Guardar defaults
            </button>
            <button
              onClick={handleRestoreDefaults}
              title="Restaurar predeterminados"
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl transition-colors"
            >
              <RotateCcw size={12} aria-hidden />
            </button>
          </div>
        </SectionCard>
      </div>

      {/* RESULTADOS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 bg-violet-600 rounded-3xl p-8 text-center shadow-xl shadow-violet-600/30 flex flex-col items-center justify-center gap-3">
          <p className="text-[10px] font-black text-violet-200 uppercase tracking-[0.3em]">
            Total del lote ({Math.max(1, inputs.quantity || 1)} piezas)
          </p>
          <p className="text-5xl font-black text-white leading-none">
            {new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.roundedTotal)}
          </p>
          <p className="text-violet-200 text-xs font-bold">
            incluye IVA ({inputs.iva}%) · {ROUNDING_LABELS[inputs.rounding].toLowerCase()}
          </p>
          <div className="pt-2 border-t border-violet-500/40 w-full flex items-center justify-center gap-2">
            <Layers size={14} className="text-violet-200" aria-hidden />
            <p className="text-violet-200 text-xs font-bold">
              Por unidad: <span className="text-white font-black">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.roundedUnit)}</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900 rounded-3xl border border-slate-800 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-4">Desglose del Cálculo</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Costo Material (Cm) / u</span>
                <span className="text-white font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.cm)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Costo Máquina (Ch) / u</span>
                <span className="text-white font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.ch)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Mano de Obra (Cmo) / u</span>
                <span className="text-white font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.cmo)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Costo Producción del lote</span>
                <span className="text-white font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.cpTotal)}</span>
              </div>
              {bd.fixedProrated > 0 && (
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400">Costos fijos prorrateados ({inputs.fixedCostPercent}%)</span>
                  <span className="text-amber-400 font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.fixedProrated)}</span>
                </div>
              )}
              {inputs.ownDesign && bd.designPlus > 0 && (
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400">Plus diseño propio ({inputs.designBonus}%)</span>
                  <span className="text-violet-400 font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.designPlus)}</span>
                </div>
              )}
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-400">Precio con margen ({inputs.profitMargin}%) y IVA ({inputs.iva}%)</span>
                <span className="text-indigo-400 font-bold">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(bd.priceWithIvaTotal)}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-6 border-t border-slate-800 mt-4 flex-wrap">
            <button
              onClick={() => void handleExportPDF()}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-colors min-w-40"
            >
              <FileDown size={14} aria-hidden /> Exportar PDF
            </button>
            <button
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-colors min-w-40"
            >
              <Save size={14} aria-hidden /> {editingId ? "Actualizar" : "Guardar"}
            </button>
            <button
              onClick={() => void handleSendToProduction()}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-orange-600 hover:bg-orange-500 text-white font-black text-xs uppercase tracking-widest rounded-xl transition-colors min-w-40"
            >
              <Factory size={14} aria-hidden /> Enviar a producción
            </button>
            <button
              onClick={handleReset}
              className="flex items-center justify-center gap-2 px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-black text-xs uppercase tracking-widest rounded-xl transition-colors"
            >
              <Trash2 size={14} aria-hidden /> Limpiar
            </button>
          </div>
        </div>
      </div>

      {/* HISTORIAL */}
      {history.length > 0 && (
        <section className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden">
          <button
            onClick={() => setShowHistory((v) => !v)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-slate-800/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Clock size={16} className="text-slate-400" aria-hidden />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Historial de trabajos ({history.length})
              </span>
            </div>
            {showHistory ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
          </button>

          {showHistory && (
            <div className="divide-y divide-slate-800">
              {history.map((job) => (
                <div key={job.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-800/30 transition-colors group">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-white truncate">{job.name}</p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                      {formatDate(job.savedAt)} · {job.inputs.quantity || 1}× {job.inputs.pieceWeight}g
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-violet-400">{new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(job.finalPriceTotal)}</p>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => handleLoad(job)} className="px-3 py-1.5 bg-violet-600/20 text-violet-400 text-[10px] font-black uppercase rounded-lg">Editar</button>
                    <button onClick={() => handleDelete(job.id)} className="p-1.5 bg-rose-600/10 text-rose-500 rounded-lg"><Trash2 size={12} /></button>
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
