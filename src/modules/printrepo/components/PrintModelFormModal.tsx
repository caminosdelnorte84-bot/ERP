import { useState, type FormEvent } from 'react';
import Swal from 'sweetalert2';
import { Link2, Image as ImageIcon, Wand2, Loader2 } from 'lucide-react';
import { Modal, FormField } from '../../../shared/components/ui/Modal';
import { Input } from '../../../shared/components/ui/Input';
import { Select } from '../../../shared/components/ui/Select';
import { useToastStore } from '../../../store/useToastStore';
import { usePrintModelStore } from '../store/usePrintModelStore';
import { useAuthStore } from '../../../store/useAuthStore';
import { hoursToTime, timeToHours } from '../../../shared/utils/format';
import {
  DEFAULT_CATEGORIES,
  PRINT_STATUS_OPTIONS,
  type PrintModel,
  type PrintModelInput,
} from '../types';

interface PrintModelFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingModel?: PrintModel | null;
}

const toNumber = (value: string): number | null => {
  if (value.trim() === '') return null;
  const n = parseFloat(value.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

const buildInitialForm = (editingModel?: PrintModel | null): PrintModelInput => {
  if (editingModel) {
    const legacy = editingModel.category?.trim() ? editingModel.category : 'General';
    const cats =
      editingModel.categories && editingModel.categories.length > 0
        ? Array.from(new Set(editingModel.categories))
        : [legacy];
    return {
      name: editingModel.name,
      category: cats[0],
      categories: cats,
      status: editingModel.status ?? 'Idea',
      link_descarga: editingModel.link_descarga ?? '',
      imagen: editingModel.imagen ?? '',
      material: editingModel.material ?? '',
      layer_height: editingModel.layer_height ?? null,
      infill: editingModel.infill ?? null,
      estimated_time_hours: editingModel.estimated_time_hours ?? null,
      estimated_grams: editingModel.estimated_grams ?? null,
    };
  }
  return {
    name: '',
    category: 'General',
    categories: ['General'],
    status: 'Idea',
    link_descarga: '',
    imagen: '',
    material: '',
    layer_height: null,
    infill: null,
    estimated_time_hours: null,
    estimated_grams: null,
  };
};

export function PrintModelFormModal({
  isOpen,
  onClose,
  editingModel,
}: PrintModelFormModalProps) {
  const toast = useToastStore((s) => s.toast);
  const addModel = usePrintModelStore((s) => s.addModel);
  const updateModel = usePrintModelStore((s) => s.updateModel);
  const models = usePrintModelStore((s) => s.models);
  const session = useAuthStore((s) => s.session);

  const [form, setForm] = useState<PrintModelInput>(() => buildInitialForm(editingModel));
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isScraping, setIsScraping] = useState(false);

  const categories = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...models.map((m) => m.category).filter(Boolean),
      ...models.flatMap((m) => m.categories ?? []).filter(Boolean),
      ...customCategories,
    ])
  );

  const set = <K extends keyof PrintModelInput>(key: K, value: PrintModelInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleCategory = (cat: string) => {
    const current = form.categories ?? [];
    const next = current.includes(cat)
      ? current.filter((c) => c !== cat)
      : [...current, cat];
    setForm((prev) => ({ ...prev, categories: next, category: next[0] ?? 'General' }));
  };

  const handleNewCategory = async () => {
    const result = await Swal.fire({
      title: 'Nueva categoría',
      input: 'text',
      inputPlaceholder: 'Nombre de la nueva categoría...',
      showCancelButton: true,
      confirmButtonText: 'Agregar',
      cancelButtonText: 'Cancelar',
      background: '#0f172a',
      color: '#fff',
    });
    if (result.isConfirmed && result.value?.trim()) {
      const newCat = result.value.trim();
      setCustomCategories((prev) => (prev.includes(newCat) ? prev : [...prev, newCat]));
      setForm((prev) => ({
        ...prev,
        categories: [...(prev.categories ?? []), newCat],
        category: prev.categories?.[0] ?? newCat,
      }));
    }
  };

  const handleScrape = async () => {
    const link = form.link_descarga?.trim();
    if (!link) {
      setError('Pegá primero el link de descarga para autocompletar.');
      return;
    }

    setError(null);
    setIsScraping(true);
    try {
      const response = await fetch('/api/scrape-3d', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: session?.access_token ? `Bearer ${session.access_token}` : '',
        },
        body: JSON.stringify({ url: link }),
      });

      if (!response.ok) {
        let errorMessage: string;
        try {
          const data = (await response.json()) as { error?: string };
          errorMessage =
            data?.error?.trim() || `No se pudo extraer la información (código ${response.status}).`;
        } catch {
          errorMessage = `No se pudo extraer la información (código ${response.status}).`;
        }
        if (response.status === 401) {
          errorMessage = 'No hay sesión válida para autocompletar. Cerrá y volvé a entrar, e intentá de nuevo.';
        }
        if (response.status === 404) {
          errorMessage = 'El servicio de autocompletado (Worker) no está activo. Verificá que el servidor esté corriendo.';
        }
        throw new Error(errorMessage);
      }

      const result = (await response.json()) as {
        name?: string;
        category?: string;
        material?: string;
        layer_height?: number | null;
        infill?: number | null;
        estimated_time_hours?: number | null;
        estimated_grams?: number | null;
        imagen?: string;
      };

      const next: PrintModelInput = { ...form };
      if (result.name) next.name = result.name;
      if (result.category) {
        next.category = result.category;
        const currentCats = form.categories ?? [];
        next.categories = currentCats.includes(result.category)
          ? currentCats
          : [...currentCats, result.category];
      }
      if (result.material) next.material = result.material;
      if (result.layer_height != null) next.layer_height = result.layer_height;
      if (result.infill != null) next.infill = result.infill;
      if (result.estimated_time_hours != null)
        next.estimated_time_hours = result.estimated_time_hours;
      if (result.estimated_grams != null) next.estimated_grams = result.estimated_grams;
      if (result.imagen) next.imagen = result.imagen;
      setForm(next);

      toast('Datos extraídos del enlace. Revisá y guardá.', { type: 'success' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo extraer la información.';
      setError(`${message} Podés completar los datos manualmente abajo.`);
      toast('Autocompletado no disponible. Completá los datos a mano.', { type: 'info' });
    } finally {
      setIsScraping(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name?.trim()) {
      setError('El nombre del modelo es obligatorio.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingModel) {
        await updateModel(editingModel.id, form);
        toast('Modelo actualizado correctamente', { type: 'success' });
      } else {
        await addModel(form);
        toast('Modelo agregado al repositorio', { type: 'success' });
      }
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo guardar el modelo.';
      setError(message);
      toast('Error al guardar el modelo', { type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingModel ? 'Editar Modelo 3D' : 'Nuevo Modelo 3D'}
      onSubmit={handleSubmit}
      submitLabel={isSaving ? 'Guardando...' : editingModel ? 'Guardar Cambios' : 'Crear Modelo'}
      width="max-w-2xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <FormField label="Nombre del modelo *">
            <Input
              value={form.name ?? ''}
              onChange={(e) => set('name', e.target.value)}
              placeholder="Ej: Organizador hexagonal Parametric"
            />
          </FormField>
        </div>

        <div className="md:col-span-2">
          <FormField label="Categorías (elegí una o más)">
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const selected = (form.categories ?? []).includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleCategory(c)}
                    className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border transition active:scale-95 ${
                      selected
                        ? 'bg-brand-500 border-brand-500 text-white shadow-lg shadow-brand-500/20'
                        : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {selected ? '✓ ' : ''}
                    {c}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleNewCategory}
                className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-dashed border-slate-300 dark:border-slate-600 text-slate-400 dark:text-slate-500 hover:border-brand-400 hover:text-brand-400 transition active:scale-95"
              >
                + Nueva categoría
              </button>
            </div>
            <p className="mt-1 text-[9px] text-slate-400 dark:text-slate-500">
              Tocá las categorías que apliquen a este modelo. Podés marcar varias.
            </p>
          </FormField>
        </div>

        <FormField label="Estado">
          <Select
            value={form.status ?? 'Idea'}
            onChange={(e) => set('status', e.target.value)}
            options={PRINT_STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
          />
        </FormField>

        <div className="md:col-span-2">
          <FormField label="Link de descarga (MakerWorld, Thingiverse, Cults3D...)">
            <div className="flex gap-2 items-stretch">
              <div className="flex-1">
                <Input
                  icon={<Link2 className="w-4 h-4" />}
                  value={form.link_descarga ?? ''}
                  onChange={(e) => set('link_descarga', e.target.value)}
                  placeholder="https://makerworld.com/..."
                />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleScrape();
                }}
                disabled={isScraping || isSaving}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-black uppercase tracking-widest shadow-lg shadow-slate-900/20 transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
              >
                {isScraping ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {isScraping ? 'Extrayendo...' : 'Autocompletar'}
              </button>
            </div>
            <p className="text-[9px] text-slate-400 dark:text-slate-500 mt-1">
              Extrae peso, material, tiempo, capa e infill automáticamente.
            </p>
          </FormField>
        </div>

        <div className="md:col-span-2">
          <FormField label="Imagen (URL de previsualización)">
            <Input
              icon={<ImageIcon className="w-4 h-4" />}
              value={form.imagen ?? ''}
              onChange={(e) => set('imagen', e.target.value)}
              placeholder="https://.../preview.png"
            />
          </FormField>
        </div>

        <FormField label="Material / Filamento">
          <Input
            value={form.material ?? ''}
            onChange={(e) => set('material', e.target.value)}
            placeholder="Ej: PLA, PETG, ABS, TPU"
          />
        </FormField>

        <FormField label="Altura de capa (mm)">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.layer_height ?? ''}
            onChange={(e) => set('layer_height', toNumber(e.target.value))}
            placeholder="0.20"
          />
        </FormField>

        <FormField label="Relleno / Infill (%)">
          <Input
            type="number"
            step="1"
            min="0"
            max="100"
            value={form.infill ?? ''}
            onChange={(e) => set('infill', toNumber(e.target.value))}
            placeholder="20"
          />
        </FormField>

        <FormField label="Tiempo estimado (HH:MM)">
          <Input
            type="text"
            inputMode="numeric"
            value={form.estimated_time_hours != null ? hoursToTime(form.estimated_time_hours) : ''}
            onChange={(e) => {
              const raw = e.target.value.trim();
              set('estimated_time_hours', raw === '' ? null : timeToHours(raw));
            }}
            placeholder="04:30"
          />
          {form.estimated_time_hours != null && (
            <p className="mt-1 text-[10px] font-bold text-slate-400">
              = {form.estimated_time_hours.toFixed(2)} h
              {form.estimated_time_hours >= 24 &&
                ` (${Math.floor(form.estimated_time_hours / 24)}d)`}
            </p>
          )}
        </FormField>

        <FormField label="Gramos estimados (g)">
          <Input
            type="number"
            step="1"
            min="0"
            value={form.estimated_grams ?? ''}
            onChange={(e) => set('estimated_grams', toNumber(e.target.value))}
            placeholder="35"
          />
        </FormField>

        <FormField label="Piezas que lo componen">
          <Input
            type="number"
            step="1"
            min="1"
            value={form.piece_count ?? ''}
            onChange={(e) => set('piece_count', toNumber(e.target.value))}
            placeholder="Ej: 1"
          />
          <p className="mt-1 text-[9px] text-slate-400 dark:text-slate-500">
            ¿Cuántas piezas impresas forman este modelo? Déjalo vacío si es una sola pieza.
          </p>
        </FormField>
      </div>

      {form.imagen && (
        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
          <img
            src={form.imagen}
            alt="Previsualización"
            className="w-full max-h-40 object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}

      {error && (
        <p className="text-[10px] text-danger-600 font-bold uppercase tracking-wider">
          {error}
        </p>
      )}
    </Modal>
  );
}