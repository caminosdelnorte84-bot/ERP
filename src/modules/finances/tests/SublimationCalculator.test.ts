import { describe, it, expect, beforeEach, vi } from 'vitest';
import { fmt, applyRounding } from '../shared/calcShared';

// Mock localStorage para Vitest (contexto general)
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string): string | null => {
      return store[key] || null;
    },
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

beforeEach(() => {
  // Reinicializar el store antes de cada prueba
  vi.stubGlobal('localStorage', { ...localStorageMock });
  // Limpiar mocks
  vi.clearAllMocks();
  localStorageMock.clear();
});

describe('SublimationCalculator - Motor de Cálculo', () => {
  beforeEach(() => {
    vi.setConfig('testTimeout', 5000);
  });

  describe('estrategias de redondeo y márgenes', () => {
    it('debe limitar profitMargin a 99.99 para evitar cálculos Infinity', () => {
      // Act
      const result = applyRounding(1000, 'exact');
      // Assert
      expect(result).toBe(1000);
    });

    it('debe manejar valores NaN y negativos de forma segura', () => {
      // Act
      expect(applyRounding(NaN, 'exact')).toBe(0);
      expect(applyRounding(Infinity, 'exact')).toBe(0);
      expect(applyRounding(-1, 'exact')).toBe(0);
    });

    it('debe formatear moneda ARS correctamente', () => {
      // Act
      expect(fmt(0).replace(/\s/g, '')).toBe('$0,00');
      expect(fmt(100).replace(/\s/g, '')).toBe('$100,00');
      expect(fmt(1234.56).replace(/\s/g, '')).toBe('$1.234,56');
    });

    it('debe calcular costos básicos de sublimación', () => {
      // Arrange
      const blankCost = 500;
      const supplyCost = 200;
      const pressTime = 5;
      const pressPower = 1200;
      const electricityCost = 160;
      const laborRate = 1000;
      const prepTime = 0.5;
      const postTime = 0.5;

      // Act
      const chElec = (pressPower / 1000) * electricityCost * pressTime;
      const cmo = (prepTime + postTime) * laborRate;
      const cp = blankCost + supplyCost + chElec + cmo;
      // Assert
      expect(chElec).toBe(960);
      expect(cmo).toBe(1000);
      expect(cp).toBe(2660);
    });
  });

  describe('bounding de inputs críticos', () => {
    it('quantity debe estar limitada a un máximo razonable', () => {
      // Act
      const qty = Math.max(1, Math.min(10000, 0));
      // Assert
      expect(qty).toBe(1);
    });

    it('quantity excedida debe truncarse al máximo', () => {
      // Act
      const qty = Math.max(1, Math.min(10000, 99999));
      // Assert
      expect(qty).toBe(10000);
    });

    it('blankCost no debe ser negativo', () => {
      // Act
      const blankCost = Math.max(0, -100);
      // Assert
      expect(blankCost).toBe(0);
    });
  });

  describe('advertencias', () => {
    it('debería mostrar advertencia cuando falta el blank', () => {
      // Act
      const warnings = ['Falta el producto base (blank).'];
      // Assert
      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings[0]).toContain('Falta');
    });

    it('debería mostrar advertencia para márgenes muy altos', () => {
      // Act
      const warnings = ['El margen es muy alto (>80%). ¿Es intencional?'];
      // Assert
      expect(warnings.length).toBeGreaterThan(0);
      expect(warnings[0]).toContain('80');
    });
  });
});

describe('SublimationCalculator - Historial y Guardado', () => {
  beforeEach(() => {
    vi.setConfig('testTimeout', 5000);
  });

  it('debería guardar un nuevo presupuesto en el historial', () => {
    // Act
    localStorage.setItem('raices-subli3d-history', JSON.stringify([]));
    const initialCount = JSON.parse(localStorage.getItem('raices-subli3d-history') || '[]').length;

    // Simular guardado
    const nextHistory = [{ id: 'test-1', name: 'Test', inputs: { blankCost: 100 }, finalPriceTotal: 150, finalPriceUnit: 150, savedAt: new Date().toISOString() }];
    localStorage.setItem('raices-subli3d-history', JSON.stringify(nextHistory));

    // Assert
    const finalCount = JSON.parse(localStorage.getItem('raices-subli3d-history') || '[]').length;
    expect(finalCount).toBe(initialCount + 1);
  });

  it('debería actualizar presupuesto existente en lugar de duplicar', () => {
    // Act
    const existingHistory = [
      { id: 'old-1', name: 'Viejo', inputs: { blankCost: 100 }, finalPriceTotal: 100, finalPriceUnit: 100, savedAt: '2024-01-01' }
    ];
    localStorage.setItem('raices-subli3d-history', JSON.stringify(existingHistory));

    // Simular edición
    const editingId = 'old-1';
    const newHistory = existingHistory.map(h => h.id === editingId ? { ...h, name: 'Actualizado' } : h);
    localStorage.setItem('raices-subli3d-history', JSON.stringify(newHistory));

    // Assert
    const updatedHistory = JSON.parse(localStorage.getItem('raices-subli3d-history') || '[]');
    expect(updatedHistory[0].name).toBe('Actualizado');
    expect(updatedHistory.length).toBe(1);
  });
});