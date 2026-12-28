import { describe, it, expect } from 'vitest'
import { linearForecast } from './PanelBi'

describe('linearForecast', () => {
  it('retorna null cuando la serie tiene menos de 3 puntos', () => {
    // 0 puntos
    expect(linearForecast([], 3)).toBeNull()
    // 1 punto
    expect(linearForecast([5], 3)).toBeNull()
    // 2 puntos
    expect(linearForecast([5, 10], 3)).toBeNull()
  })

  it('retorna null cuando el denominador es degenerado (n < 3)', () => {
    // n=1 → null por el guard n < 3
    expect(linearForecast([7], 3)).toBeNull()
    // n=2 → null por el guard n < 3
    expect(linearForecast([7, 7], 3)).toBeNull()
  })

  it('predicciones siempre >= 0 (recortadas con Math.max)', () => {
    // Caso con valores que producirían negativos sin el Math.max
    const result = linearForecast([100, 10, 1], 3)
    // Como todos los valores son positivos y Math.max(0, ...) los recorta,
    // todos deberían ser >= 0
    expect(result![0]).toBeGreaterThanOrEqual(0)
    expect(result![1]).toBeGreaterThanOrEqual(0)
    expect(result![2]).toBeGreaterThanOrEqual(0)
  })

  it('redondeo correcto con Math.round - fórmula forecasta desde x=n', () => {
    // values = [10, 20, 30], n = 3, ahead = 2
    // Cálculo: yMean=20, xMean=1, num=20, den=2, slope=10, intercept=10
    // predictions: k=0 → round(10 + 10*(3+0)) = round(40) = 40
    //              k=1 → round(10 + 10*(3+1)) = round(50) = 50
    const result = linearForecast([10, 20, 30], 2)
    expect(result).toEqual([40, 50])
  })

  it('predicciones correctas con serie no perfecta', () => {
    // Serie: [1, 2, 3] → slope should be ~1
    const result = linearForecast([1, 2, 3], 2)
    // n=3, yMean=2, xMean=1
    // num = (0-1)*(1-2) + (1-1)*(2-2) + (2-1)*(3-2) = 1 + 0 + 1 = 2
    // den = 1 + 0 + 1 = 2
    // slope = 2/2 = 1
    // intercept = 2 - 1*1 = 1
    // predictions: k=0 → round(1 + 1*(3+0)) = round(4) = 4
    //              k=1 → round(1 + 1*(3+1)) = round(5) = 5
    expect(result).toEqual([4, 5])
  })

  it('maneja serie con valores mixtos y ahead > 1', () => {
    const result = linearForecast([5, 3, 8], 3)
    // Debería retornar un array de 3 elementos, todos >= 0
    expect(result).toBeInstanceOf(Array)
    expect(result.length).toBe(3)
    result.forEach(v => expect(v).toBeGreaterThanOrEqual(0))
  })
})
