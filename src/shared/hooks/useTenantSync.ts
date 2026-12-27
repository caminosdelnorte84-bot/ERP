import { useTenantStore } from '../../store/useTenantStore';

export function useTenantSync<T>(
  store: { setState: (s: Partial<T> | ((p: Partial<T>) => void)) => void },
  resetState: Partial<T>,
) {
  return useTenantStore.subscribe((state, prev) => {
    if (state.activeCompanyId !== prev.activeCompanyId) {
      store.setState(resetState);
    }
  });
}
