import { useEffect, useState } from 'react';
import { useToastStore } from '../../../store/useToastStore';
import { supabase } from '../../../lib/supabase';
import { useTenantStore } from '../../../store/useTenantStore';
import { useCompanyModuleStore } from '../../../store/useCompanyModuleStore';

const newId = () => crypto.randomUUID();

interface Piece {
  id: string;
  piece_name: string;
  piece_quantity: number;
  piece_unit?: string;
}

interface PrintPiecesFormProps {
  printJobId: string;
  visible: boolean;
  onClose: () => void;
  onSave: (pieces: Piece[]) => void;
}

export const PrintPiecesForm: React.FC<PrintPiecesFormProps> = ({
  printJobId,
  onClose,
  onSave,
}) => {
  const toast = useToastStore((s) => s.toast);
  const { activeCompanyId } = useTenantStore();
  const isEnabled = useCompanyModuleStore((state) => state.isEnabled);

  const [pieces, setPieces] = useState<Piece[]>([]);
  const [newPieceName, setNewPieceName] = useState('');
  const [newPieceQuantity, setNewPieceQuantity] = useState(1);
  const [newPieceUnit, setNewPieceUnit] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (pieces.length === 0) {
      setPieces([{ id: newId(), piece_name: '', piece_quantity: 1 }]);
    }
  }, [pieces.length]);

  const handleAddPiece = () => {
    if (!newPieceName.trim()) {
      toast('Ingresá el nombre de la pieza', { type: 'error' });
      return;
    }
    setPieces((prev) => [
      ...prev,
      { id: newId(), piece_name: newPieceName, piece_quantity: newPieceQuantity, piece_unit: newPieceUnit || undefined },
    ]);
    setNewPieceName('');
    setNewPieceQuantity(1);
    setNewPieceUnit('');
  };

  const handleRemovePiece = (pieceId: string) => {
    setPieces((prev) => prev.filter((p) => p.id !== pieceId));
  };

  const handleSave = async () => {
    if (isSaving) return;
    if (!activeCompanyId) {
      toast('No hay compañía activa', { type: 'error' });
      return;
    }
    if (!isEnabled('pieces')) {
      toast('El módulo de piezas no está habilitado para esta compañía', { type: 'error' });
      return;
    }

    const validPieces = pieces.filter((p) => p.piece_name.trim());
    if (validPieces.length === 0) {
      toast('Ingresá al menos una pieza con nombre', { type: 'error' });
      return;
    }

    setIsSaving(true);

    try {
      const { error } = await supabase
        .from('print_pieces')
        .insert(
          validPieces.map((p) => ({
            id: p.id,
            print_job_3d_id: printJobId,
            piece_name: p.piece_name,
            piece_quantity: p.piece_quantity,
            piece_unit: p.piece_unit,
            company_id: activeCompanyId,
          }))
        );

      if (error) throw error;

      toast(`${validPieces.length} piezas guardadas`, { type: 'success' });
      onSave(validPieces);
      onClose();
    } catch (err) {
      console.error('Error guardando piezas:', err);
      toast('No se pudieron guardar las piezas', { type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-slate-950 rounded-2xl border border-slate-700 p-6 max-w-md mx-auto">
      <h2 className="text-xl font-black text-white uppercase tracking-widest mb-6">Piezas para impresión</h2>

      {pieces.map((piece) => (
        <div key={piece.id} className="flex gap-3 mb-4 pb-4 border-b border-slate-700/30 last:border-0">
          <input
            value={piece.piece_name}
            onChange={(e) =>
              setPieces(
                (prev) =>
                  prev.map((p) =>
                    p.id === piece.id ? { ...p, piece_name: e.target.value } : p
                  )
              )
            }
            className="flex-1 bg-slate-800 border border-slate-600 text-white rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Nombre de la pieza"
            aria-label="Nombre de la pieza"
          />
          <div className="w-20">
            <input
              type="number"
              value={piece.piece_quantity}
              onChange={(e) =>
                setPieces(
                  (prev) =>
                    prev.map((p) =>
                      p.id === piece.id ? { ...p, piece_quantity: Math.max(1, Number(e.target.value)) } : p
                    )
                )
              }
              className="bg-slate-800 border border-slate-600 text-white rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center"
              min="1"
              aria-label="Cantidad"
            />
          </div>
          <select
            value={piece.piece_unit || ''}
            onChange={(e) =>
              setPieces(
                (prev) =>
                  prev.map((p) =>
                    p.id === piece.id ? { ...p, piece_unit: e.target.value } : p
                  )
              )
            }
            className="bg-slate-800 border border-slate-600 text-white rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-32"
          >
            <option value="">Unidad</option>
            <option value="unidad">und</option>
            <option value="metro">m</option>
            <option value="kilogramo">kg</option>
          </select>
          <button
            onClick={() => handleRemovePiece(piece.id)}
            className="text-rose-400 hover:text-rose-300 rounded-lg p-1 transition-colors"
            aria-label="Eliminar pieza"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeOpacity="0.7"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}

      {pieces.length < 3 && (
        <div className="flex gap-2 mt-4">
          <input
            value={newPieceName}
            onChange={(e) => setNewPieceName(e.target.value)}
            className="flex-1 bg-slate-800 border border-slate-600 text-white rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Nombre de pieza..."
            aria-label="Nombre de pieza"
          />
          <input
            type="number"
            value={newPieceQuantity}
            onChange={(e) => setNewPieceQuantity(Math.max(1, Number(e.target.value)))}
            className="bg-slate-800 border border-slate-600 text-white rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-20 text-center"
            min="1"
          />
          <select
            value={newPieceUnit}
            onChange={(e) => setNewPieceUnit(e.target.value)}
            className="bg-slate-800 border border-slate-600 text-white rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-32"
          >
            <option value="">Unidad</option>
            <option value="unidad">und</option>
            <option value="metro">m</option>
            <option value="kilogramo">kg</option>
          </select>
          <button
            onClick={handleAddPiece}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm uppercase rounded-xl transition-colors"
          >
            Agregar
          </button>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <button
          onClick={onClose}
          className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-xl py-2 px-3 text-sm font-black uppercase transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2 px-3 text-sm font-black uppercase transition-colors disabled:opacity-50"
        >
          {isSaving ? 'Guardando...' : 'Guardar piezas'}
        </button>
      </div>
    </div>
  );
};