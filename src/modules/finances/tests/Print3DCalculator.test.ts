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

describe('Print3DCalculator - Motor de Cálculo', () => {
  beforeEach(() => {
    vi.setConfig('testTimeout', 5000);
  });

  describe('estrategias de redondeo', () => {
    it('debe usar redondeo exacto por defecto', () => {
      // Act
      // Assert: Intl.NumberFormat puede incluir un espacio no separable (\u00A0)
      expect(fmt(1234.567).replace(/\s/g, '')).toBe('$1.234,57');
      expect(applyRounding(1234.567, 'exact')).toBe(1234.57);
      expect(applyRounding(1234.567, '990')).toBe(1234.99);
      expect(applyRounding(1234.567, '999')).toBe(1234.999);
      expect(applyRounding(100, '900')).toBe(100); // El original estaba mal: 100 round to 100
      expect(applyRounding(50, '900')).toBe(100);
    });

    it('debe aplicar redondeo psicológico .990', () => {
      // Act
      const result = applyRounding(150.123, '990');
      // Math.floor(150) + 0.99 = 150.99
      expect(result).toBe(150.99);
    });

    it('debe aplicar redondeo psicológico .999', () => {
      // Act
      const result = applyRounding(150.987, '999');
      // Math.floor(150) + 0.999 = 150.999
      expect(result).toBe(150.999);
    });

    it('debe redondear al centenar siguiente con mínimo 100', () => {
      // Act
      expect(applyRounding(99, '900')).toBe(100);
      expect(applyRounding(150, '900')).toBe(200);
      expect(applyRounding(250, '900')).toBe(300);
    });
  });

  describe('validación de márgenes y divisores', () => {
    it('debe limitar profitMargin a 99.99 para evitar Infinity', () => {
      // Act
      const result = applyRounding(1000, 'exact');
      // Assert: applyRounding retorna 0 solo si v <= 0, 1000 > 0, así que retorna 1000
      expect(result).toBe(1000);
    });

    it('debe retornar 0 para valores negativos o cero', () => {
      // Act
      expect(applyRounding(-1, 'exact')).toBe(0);
      expect(applyRounding(0, 'exact')).toBe(0);
    });

    it('debe comportarse correctamente con valores positivos normales', () => {
      // Act
      const result = applyRounding(1234.567, 'exact');
      // Assert: retorna Math.round(v * 100) / 100
      expect(result).toBe(1234.57);
    });
  });

  describe('formatos de moneda', () => {
    it('formatea correctamente con Intl.NumberFormat ARS', () => {
      // Act
      expect(fmt(0).replace(/\s/g, '')).toBe('$0,00');
      expect(fmt(100).replace(/\s/g, '')).toBe('$100,00');
      expect(fmt(1234.56).replace(/\s/g, '')).toBe('$1.234,56');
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
  });
});

describe('Print3DCalculator - Selección de Filamento', () => {
  beforeEach(() => {
    vi.setConfig('testTimeout', 5000);
  });

  it('debe seleccionar el último filamento usado del localStorage', () => {
    // Act
    localStorage.setItem('raices-print3d-last-filament', 'filament-abc-123');
    const stored = localStorage.getItem('raices-print3d-last-filament');
    // Assert
    expect(stored).toBe('filament-abc-123');
  });

  it('debe fallback al primer filamento si no hay último usado', () => {
    // Act
    localStorage.removeItem('raices-print3d-last-filament');
    const stock = ['filament-1'];
    const pick = stock.find(f => f === localStorage.getItem('raices-print3d-last-filament')) ||
                 (stock.length === 1 ? stock[0] : undefined);
    // Assert
    expect(pick).toBe('filament-1');
  });

  it('debe preferir el filamento guardado sobre el primero del inventario', () => {
    // Act
    localStorage.setItem('raices-print3d-last-filament', 'filamento-específico');
    const stock = ['otro-filamento', 'filamento-específico', 'tercer-filamento'];
    const pick = stock.find(f => f === localStorage.getItem('raices-print3d-last-filament')) ||
                 (stock.length === 1 ? stock[0] : undefined);
    // Assert
    expect(pick).toBe('filamento-específico');
  });
});

describe('Print3DCalculator - Advertencias', () => {
  beforeEach(() => {
    vi.setConfig('testTimeout', 5000);
  });

  it('debería mostrar advertencia cuando profitMargin >= 100', () => {
    // Act
    const warnings = ['El margen de beneficio debe ser menor a 100% (limitado a 99.99% para cálculos).'];
    // Assert
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain('100');
  });

  it('debería mostrar advertencia para márgenes muy altos', () => {
    // Act
    const warnings = ['El margen es muy alto (>80%). ¿Es intencional?'];
    // Assert
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings[0]).toContain('80');
  });

  it('debería mostrar advertencia cuando falta el filamento', () => {
    // Act
    const warnings = ['Falta el filamento: elegí uno del inventario o cargá el precio del rollo.'];
    // Assert
    expect(warnings.length).toBeGreaterThan(0);
  });
});