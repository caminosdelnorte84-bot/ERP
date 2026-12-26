import { useEffect, useState, memo } from 'react';
import { supabase } from '../../../lib/supabase';
import { useTenantStore } from '../../../store/useTenantStore';
import { useCrmStore } from '../../../modules/crm/store/useCrmStore';
import { Breadcrumbs } from '../../../shared/components/ui/Breadcrumbs';
import { ErrorBoundary } from '../../../shared/components/ui/ErrorBoundary';
import { KpiCard } from '../../../shared/components/ui/KpiCard';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const money = (n: number) => `$${Math.round(n).toLocaleString('es-AR')}`;
const pct = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : undefined);

// Capa predictiva simple (§11.3): regresión lineal por mínimos cuadrados sobre x = 0..n-1.
// Devuelve `ahead` predicciones (x = n..n+ahead-1), recortadas a >= 0 y redondeadas.
// null si la serie tiene menos de 3 puntos (o denominador degenerado).
export const linearForecast = (values: number[], ahead: number): number[] | null => {
  const n = values.length;
  if (n < 3) return null;
  const yMean = values.reduce((s, v) => s + v, 0) / n;
  const xMean = (n - 1) / 2;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - xMean;
    num += dx * (values[i] - yMean);
    den += dx * dx;
  }
  if (den === 0) return null;
  const slope = num / den;
  const intercept = yMean - slope * xMean;
  return Array.from({ length: ahead }, (_, k) => Math.max(0, Math.round(intercept + slope * (n + k))));
};

interface CashAgg {
  mesIn: number;
  mesOut: number;
  prevIn: number;
  prevOut: number;
  totalIn: number;
  totalOut: number;
  series: Array<{ mes: string; ingresos: number; egresos: number }>;
  ultimos: Array<{
    id: string;
    date: string;
    description: string | null;
    category: string | null;
    business_unit: string | null;
    payment_method: string | null;
    type: string;
    amount: number;
  }>;
}

const monthKeyOf = (iso: string, now: Date) => {
  const d = new Date(iso);
  return d.getFullYear() * 12 + d.getMonth() - (now.getFullYear() * 12 + now.getMonth());
};

const monthLabel = (rel: number, now: Date) => {
  const d = new Date(now.getFullYear(), now.getMonth() + rel, 1);
  return d.toLocaleDateString('es-AR', { month: 'short', year: '2-digit' });
};

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 mb-4">
    <span className="w-1.5 h-5 rounded-full bg-linear-to-b from-blue-500 to-cyan-400" aria-hidden="true" />
    <h2 className="text-sm font-black text-slate-700 dark:text-slate-200 uppercase tracking-[0.25em]">{children}</h2>
  </div>
);

const PanelBiContent = memo(() => {
  const activeCompanyId = useTenantStore((s) => s.activeCompanyId);
  const balances = useCrmStore((s) => s.balances);
  const crmLoading = useCrmStore((s) => s.isLoading);

  const [prod, setProd] = useState<{ d3: number; subli: number } | null>(null);
  const [cash, setCash] = useState<CashAgg | null>(null);
  const [panelLoading, setPanelLoading] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeCompanyId) {
      setProd(null);
      setCash(null);
      setPanelLoading(false);
      setPanelError(null);
      return;
    }
    setPanelLoading(true);
    setPanelError(null);
    let cancelled = false;
    void useCrmStore.getState().fetchBalances();

    (async () => {
      // Producción en curso (misma consulta que el DashboardInicio: solo head-count)
      try {
        const [d3, subli] = await Promise.all([
          supabase
            .from('print_jobs_3d')
            .select('*', { count: 'exact', head: true })
            .eq('company_id', activeCompanyId)
            .in('status', ['en_cola', 'imprimiendo']),
          supabase
            .from('sublimation_jobs')
            .select('*', { count: 'exact', head: true })
            .eq('company_id', activeCompanyId)
            .in('status', ['en_cola', 'imprimiendo']),
        ]);
        if (cancelled) return;
        setProd({ d3: d3.count || 0, subli: subli.count || 0 });
      } catch (err) {
        console.error('[PanelBi] Error leyendo producción:', err);
        if (!cancelled) setPanelError('Error al cargar datos de producción.');
      }

      // Caja: una sola consulta a treasury, agregado en JS (mes actual / mes previo / acumulado)
      try {
        const { data: txs, error: txError } = await supabase
          .from('treasury')
          .select('id, amount, type, date, description, category, business_unit, payment_method, status')
          .eq('company_id', activeCompanyId);

        if (txError) throw txError;
        if (cancelled) return;

        type Row = {
          id: string;
          amount: number | string;
          type: string;
          date: string;
          description: string | null;
          category: string | null;
          business_unit: string | null;
          payment_method: string | null;
          status: string | null;
        };
        const now = new Date();
        // Tendencia: 6 buckets ordenados de más antiguo (rel -5) al mes actual (rel 0)
        const buckets = Array.from({ length: 6 }, () => ({ ingresos: 0, egresos: 0 }));
        let mesIn = 0, mesOut = 0, prevIn = 0, prevOut = 0, totalIn = 0, totalOut = 0;
        const clean: Array<Row & { amt: number }> = [];
        for (const t of (txs ?? []) as Row[]) {
          if (String(t.category ?? '').toUpperCase() === 'TRANSFERENCIA') continue;
          const amt = Number(t.amount ?? 0);
          if (Number.isNaN(amt)) continue;
          if (t.type !== 'INCOME' && t.type !== 'EXPENSE') continue;
          // Solo movimientos liquidados: PENDING/CANCELLED no es caja (mismo criterio que TreasuryDashboard: COMPLETED o sin estado).
          const st = String(t.status ?? 'COMPLETED').toUpperCase();
          if (st !== 'COMPLETED') continue;
          clean.push({ ...t, amt });
          const isIn = t.type === 'INCOME';
          const rel = monthKeyOf(t.date, now);
          if (rel >= -5 && rel <= 0) {
            if (isIn) buckets[rel + 5].ingresos += amt;
            else buckets[rel + 5].egresos += amt;
          }
          if (rel === 0) {
            if (isIn) mesIn += amt;
            else mesOut += amt;
          } else if (rel === -1) {
            if (isIn) prevIn += amt;
            else prevOut += amt;
          }
          totalIn += isIn ? amt : 0;
          totalOut += isIn ? 0 : amt;
        }
        const series = buckets.map((b, i) => ({
          mes: monthLabel(i - 5, now),
          ingresos: Math.round(b.ingresos),
          egresos: Math.round(b.egresos),
        }));
        const ultimos = [...clean]
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 8)
          .map((t) => ({
            id: t.id,
            date: t.date,
            description: t.description,
            category: t.category,
            business_unit: t.business_unit,
            payment_method: t.payment_method,
            type: t.type,
            amount: t.amt,
          }));
        setCash({ mesIn, mesOut, prevIn, prevOut, totalIn, totalOut, series, ultimos });
      } catch (err) {
        console.error('[PanelBi] Error leyendo treasury:', err);
        if (!cancelled) {
          setCash(null);
          setPanelError('Error al cargar datos financieros.');
        }
      }
      setPanelLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [activeCompanyId]);

  const debtors = balances.filter((b) => !b.is_supplier && (b.balance ?? 0) > 0);
  const totalDebt = debtors.reduce((s, b) => s + (b.balance ?? 0), 0);
  const top3 = debtors.slice(0, 3);
  const netMes = cash ? cash.mesIn - cash.mesOut : 0;

  // Proyección M+1..M+3 (capa predictiva §11.3): regresión lineal sobre los 6 meses de caja
  const projIn = linearForecast(cash?.series.map((p) => p.ingresos) ?? [], 3);
  const projOut = linearForecast(cash?.series.map((p) => p.egresos) ?? [], 3);
  const totalCash = cash ? (cash.totalIn || 0) - (cash.totalOut || 0) : 0;
  const projCajaFin = projIn && projOut ? totalCash + projIn.reduce((s, v) => s + v, 0) - projOut.reduce((s, v) => s + v, 0) : null;

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <Breadcrumbs items={[{ label: 'Panel BI' }]} />

      <header className="flex items-baseline gap-3">
        <h1 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-[0.2em]">Panel BI</h1>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          Capa descriptiva (§11): ventas · producción · caja — solo lectura
        </p>
      </header>

      {!activeCompanyId ? (
        <p className="text-sm font-bold text-slate-500">No hay empresa activa seleccionada.</p>
      ) : panelLoading && !cash ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 animate-pulse">
          <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-blue-500 animate-spin" />
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Cargando inteligencia de negocio...</p>
        </div>
      ) : panelError ? (
        <div className="p-8 rounded-[2.5rem] border border-rose-200 bg-rose-50 dark:bg-rose-950/20 dark:border-rose-900/50">
          <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{panelError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 text-[10px] font-black uppercase tracking-widest text-rose-700 dark:text-rose-300 underline"
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          {/* Producción */}
          <section>
            <SectionTitle>Producción</SectionTitle>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <KpiCard label="3D en curso" value={prod ? String(prod.d3) : '—'} variant="rose" />
              <KpiCard label="Subli en curso" value={prod ? String(prod.subli) : '—'} variant="amber" />
              <KpiCard label="Producción total activa" value={prod ? String(prod.d3 + prod.subli) : '—'} />
            </div>
          </section>

          {/* Ventas / cobranza */}
          <section>
            <SectionTitle>Ventas y cobranza</SectionTitle>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <KpiCard
                label="Cobros del mes"
                value={cash ? money(cash.mesIn) : '—'}
                trend={cash ? pct(cash.mesIn, cash.prevIn) : undefined}
                variant="emerald"
              />
              <KpiCard
                label="Saldos deudores (clientes)"
                value={crmLoading && balances.length === 0 ? '—' : money(totalDebt)}
                variant="rose"
              />
              <div className="p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-3">Top 3 deudores</p>
                {top3.length === 0 ? (
                  <p className="text-3xl font-black text-slate-900 dark:text-white">—</p>
                ) : (
                  <ul className="space-y-2">
                    {top3.map((c, i) => (
                      <li key={c.id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                          {i + 1}. {c.name}
                        </span>
                        <span className="font-black text-rose-500 tabular-nums">{money(c.balance ?? 0)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Caja */}
          <section>
            <SectionTitle>Caja</SectionTitle>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <KpiCard
                label="Egresos del mes"
                value={cash ? money(cash.mesOut) : '—'}
                trend={cash ? pct(cash.mesOut, cash.prevOut) : undefined}
              />
              <KpiCard label="Netos del mes" value={cash ? money(netMes) : '—'} variant={netMes >= 0 ? 'emerald' : 'rose'} />
              <KpiCard
                label="Caja disponible (acumulado)"
                value={cash ? money((cash.totalIn || 0) - (cash.totalOut || 0)) : '—'}
                variant="brand"
              />
            </div>
          </section>

          {/* Tendencia 6 meses + drill-down (capa 2 diagnóstica §11.2) */}
          <section>
            <SectionTitle>Tendencia y movimientos (6 meses)</SectionTitle>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-4">
                  Ingresos vs egresos por mes
                </p>
                {cash && cash.series.every((p) => p.ingresos === 0 && p.egresos === 0) ? (
                  <p className="text-sm font-bold text-slate-500 py-8 text-center">
                    Sin movimientos en los últimos 6 meses.
                  </p>
                ) : cash ? (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={cash.series} barGap={2} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                        <CartesianGrid vertical={false} stroke="#94a3b8" strokeOpacity={0.25} />
                        <XAxis
                          dataKey="mes"
                          tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) => (Math.abs(v) >= 1000000 ? `${(v / 1000000).toFixed(1)}M` : Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                          width={52}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                          contentStyle={{
                            background: 'rgba(15, 23, 42, 0.92)',
                            border: 'none',
                            borderRadius: 12,
                            fontSize: 12,
                            fontWeight: 700,
                            color: '#f8fafc',
                          }}
                          formatter={(value: number | string, name: string) => [money(Number(value)), name]}
                          labelStyle={{ color: '#94a3b8', marginBottom: 4, textTransform: 'capitalize' }}
                        />
                        <Legend
                          formatter={(value: string) => (
                            <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'capitalize' }}>
                              {value}
                            </span>
                          )}
                        />
                        <Bar dataKey="ingresos" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={32} />
                        <Bar dataKey="egresos" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-slate-500 py-8 text-center">—</p>
                )}
              </div>

              <div className="p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] mb-4">
                  Últimos movimientos
                </p>
                {!cash ? (
                  <p className="text-sm font-bold text-slate-500 py-8 text-center">—</p>
                ) : cash.ultimos.length === 0 ? (
                  <p className="text-sm font-bold text-slate-500 py-8 text-center">Sin movimientos registrados.</p>
                ) : (
                  <ul className="space-y-3">
                    {cash.ultimos.map((t) => (
                      <li key={t.id} className="flex items-start justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-700 dark:text-slate-200 truncate">
                            {t.description || t.category || (t.type === 'INCOME' ? 'Ingreso' : 'Egreso')}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {new Date(t.date).toLocaleDateString('es-AR')}
                            {t.business_unit ? ` · ${t.business_unit}` : ''}
                            {t.payment_method ? ` · ${t.payment_method}` : ''}
                          </p>
                        </div>
                        <span
                          className={`font-black tabular-nums shrink-0 ${
                            t.type === 'INCOME' ? 'text-emerald-600' : 'text-rose-500'
                          }`}
                        >
                          {t.type === 'INCOME' ? '+' : '−'}
                          {money(t.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Proyección (capa predictiva §11.3) */}
          <section>
            <SectionTitle>Proyección</SectionTitle>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <KpiCard
                label="Ingresos proyectados (M+3)"
                value={projIn ? money(projIn.reduce((s, v) => s + v, 0)) : '—'}
                variant="emerald"
              />
              <KpiCard
                label="Egresos proyectados (M+3)"
                value={projOut ? money(projOut.reduce((s, v) => s + v, 0)) : '—'}
                variant="amber"
              />
              <KpiCard
                label="Caja proyectada (fin M+3)"
                value={projCajaFin !== null ? money(projCajaFin) : '—'}
                variant={projCajaFin !== null && projCajaFin < 0 ? 'rose' : 'emerald'}
              />
            </div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-3">
              Proyección lineal simple sobre últimos 6 meses — capa predictiva §11.3, sin DW ni modelo ML (solo referencia)
            </p>
          </section>
        </>
      )}
    </div>
  );
});

PanelBiContent.displayName = 'PanelBiContent';

export const PanelBi = memo(() => (
  <ErrorBoundary>
    <PanelBiContent />
  </ErrorBoundary>
));

PanelBi.displayName = 'PanelBi';
