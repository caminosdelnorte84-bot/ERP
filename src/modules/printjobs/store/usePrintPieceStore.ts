import { create } from 'zustand';
import { supabase } from '../../../lib/supabase';
import { useTenantStore } from '../../../store/useTenantStore';

export interface PrintPiece {
  id: string;
  print_job_3d_id: string;
  piece_name: string;
  piece_quantity: number;
  piece_unit: string | null;
  company_id: string | null;
  created_at: string;
}

export interface PrintPieceInput {
  piece_name: string;
  piece_quantity: number;
  piece_unit?: string | null;
}

interface PrintPieceState {
  piecesByJob: Record<string, PrintPiece[]>;
  isLoading: boolean;
  error: string | null;

  fetchPiecesForJob: (jobId: string) => Promise<PrintPiece[]>;
  addPiecesForJob: (jobId: string, pieces: PrintPieceInput[]) => Promise<PrintPiece[]>;
  deletePiece: (pieceId: string) => Promise<void>;
  clearCache: () => void;
}

export const usePrintPieceStore = create<PrintPieceState>((set) => ({
  piecesByJob: {},
  isLoading: false,
  error: null,

  fetchPiecesForJob: async (jobId: string) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) return [];

    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('print_pieces')
        .select('*')
        .eq('print_job_3d_id', jobId)
        .eq('company_id', companyId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const pieces = (data as unknown as PrintPiece[]) ?? [];
      set((state) => ({
        piecesByJob: { ...state.piecesByJob, [jobId]: pieces },
        isLoading: false,
      }));
      return pieces;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al cargar las piezas';
      console.error('fetchPiecesForJob error:', err);
      set({ isLoading: false, error: message });
      return [];
    }
  },

  addPiecesForJob: async (jobId: string, pieces: PrintPieceInput[]) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) throw new Error('No hay compañía activa.');

    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('print_pieces')
        .insert(
          pieces.map((p) => ({
            ...p,
            company_id: companyId,
            print_job_3d_id: jobId,
          }))
        )
        .select();

      if (error) throw error;

      const newPieces = (data as unknown as PrintPiece[]) ?? [];
      set((state) => ({
        piecesByJob: {
          ...state.piecesByJob,
          [jobId]: [...(state.piecesByJob[jobId] ?? []), ...newPieces],
        },
        isLoading: false,
      }));
      return newPieces;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al crear las piezas';
      console.error('addPiecesForJob error:', err);
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  deletePiece: async (pieceId: string) => {
    const companyId = useTenantStore.getState().activeCompanyId;
    if (!companyId) throw new Error('No hay compañía activa.');

    const { error } = await supabase
      .from('print_pieces')
      .delete()
      .eq('id', pieceId)
      .eq('company_id', companyId);
    if (error) throw error;

    set((state) => {
      const next = { ...state.piecesByJob };
      Object.keys(next).forEach((jobId) => {
        next[jobId] = next[jobId].filter((p) => p.id !== pieceId);
      });
      return { piecesByJob: next };
    });
  },

  clearCache: () => {
    set({ piecesByJob: {}, isLoading: false, error: null });
  },
}));

useTenantStore.subscribe((state, prev) => {
  if (state.activeCompanyId !== prev.activeCompanyId) {
    usePrintPieceStore.setState({ piecesByJob: {}, isLoading: false, error: null });
  }
});