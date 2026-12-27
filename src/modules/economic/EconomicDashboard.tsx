import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Banknote,
  CalendarClock,
  Clock,
  FileText,
  Landmark,
  Target,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { KpiCard } from '../../shared/components/ui/KpiCard';
import { Tabs } from '../../shared/components/ui/Tabs';
import { Spinner } from '../../shared/components/ui/Spinner';
import { ARS } from '../../shared/utils/format';
import { cn } from '../../shared/utils/cn';
import { useFinanceStore } from '../inventory/store/useFinanceStore';

type Tab = 'resumen' | 'pl' | 'analisis' | 'cotizaciones' | 'caja' | 'proyecciones';

const TAB_LIST: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'resumen', label: 'Resumen', icon: <Activity className="w-3 h-3" /> },
  { id: 'pl', label: 'P&L', icon: <Target className="w-3 h-3" /> },
  { id: 'analisis', label: 'Análisis', icon: <TrendingUp className="w-3 h-3" /> },
  { id: 'cotizaciones', label: 'Cotiz. y Remitos', icon: <FileText className="w-3 h-3" /> },
  { id: 'caja', label: 'Caja y Tesorería', icon: <Landmark className="w-3 h-3" /> },
  { id: 'proyecciones', label: 'Proyecciones', icon: <CalendarClock className="w-3 h-3" /> },
];

const Section = ({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) => (
  <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
    <div className="mb-3">
      <h2 className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">{title}</h2>
      {subtitle && <p className="text-[10px] text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </section>
);

const Empty = ({ message }: { message: string }) => (
  <p className="text-[11px] text-slate-400 py-4 text-center">{message}</p>
);

export const EconomicDashboard = memo(function EconomicDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('resumen');
  const {
    metrics,
    monthlyTrend,
    categoryBreakdown,
    agingReceivables,
    agingPayables,
    orderPipeline,
    projections,
    todayActivity,
    receivableOrders,
    isLoading,
    fetchAll,
  } = useFinanceStore();

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const trend = useMemo(() => {
    if (monthlyTrend.length < 2) return { income: 0, expenses: 0 };
    const last = monthlyTrend[monthlyTrend.length - 1];
    const prev = monthlyTrend[monthlyTrend.length - 2];
    const pct = (cur: number, before: number) => (before ? Math.round(((cur - before) / before) * 100) : 0);
    return { income: pct(last.income, prev.income), expenses: pct(last.expenses, prev.expenses) };
  }, [monthlyTrend]);

  const maxBar = useMemo(
    () => Math.max(...monthlyTrend.map(m => Math.max(m.income, m.expenses)), 1),
    [monthlyTrend],
  );

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center py-24">
        <Spinner size="lg" className="text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Centro Económico</h1>
          <p className="text-xs text-slate-400 mt-0.5">Visión completa de la dimensión económica del taller</p>
        </div>
        <div className="rounded-2xl bg-slate-950 border border-slate-800 px-4 py-3">
          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Patrimonio Total Estimado</p>
          <p className="text-lg font-black text-emerald-400 tabular-nums">{ARS.format(metrics.patrimonio)}</p>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiCard
          label="Ingresos"
          value={ARS.format(metrics.totalIncome)}
          variant="emerald"
          trend={trend.income}
          icon={<Banknote className="w-3 h-3 text-emerald-500" />}
        />
        <KpiCard
          label="Egresos"
          value={ARS.format(metrics.totalExpenses)}
          variant="rose"
          trend={trend.expenses}
          icon={<Truck className="w-3 h-3 text-red-500" />}
        />
        <KpiCard
          label="Neto"
          value={ARS.format(metrics.balance)}
          variant={metrics.balance >= 0 ? 'default' : 'rose'}
          icon={<Activity className={cn('w-3 h-3', metrics.balance >= 0 ? 'text-blue-500' : 'text-red-500')} />}
        />
        <KpiCard
          label="Por Cobrar"
          value={ARS.format(metrics.pendingReceivables)}
          variant="amber"
          icon={<Clock className="w-3 h-3 text-amber-500" />}
        />
        <KpiCard
          label="Por Pagar"
          value={ARS.format(metrics.pendingPayables)}
          variant="rose"
          icon={<Wallet className="w-3 h-3 text-rose-500" />}
        />
      </div>

      <Tabs tabs={TAB_LIST} activeTab={tab} onChange={(id) => setTab(id as Tab)} />

      {tab === 'resumen' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <MiniStat label="Ingresos Hoy" value={ARS.format(todayActivity.income)} accent="text-emerald-500" />
            <MiniStat label="Egresos Hoy" value={ARS.format(todayActivity.expenses)} accent="text-red-500" />
            <MiniStat label="Movimientos Hoy" value={String(todayActivity.transactions)} />
            <MiniStat label="Pedidos Pendientes" value={String(orderPipeline.countPending)} sub={ARS.format(orderPipeline.totalPending)} />
          </div>

          <Section title="Tendencia Mensual (12m)" subtitle="Ingresos (verde) vs egresos (rojo)">
            {monthlyTrend.length === 0 ? (
              <Empty message="Sin datos de tendencia todavía" />
            ) : (
              <div className="flex items-end gap-2 h-40">
                {monthlyTrend.map((m) => (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-1 group">
                    <div className="w-full flex items-end justify-center gap-0.5 h-32">
                      <div
                        className="w-1/2 bg-emerald-500 rounded-t-sm transition-colors group-hover:bg-emerald-400"
                        style={{ height: `${Math.max((m.income / maxBar) * 100, 2)}%` }}
                        title={`Ingresos: ${ARS.format(m.income)}`}
                      />
                      <div
                        className="w-1/2 bg-red-400 rounded-t-sm transition-colors group-hover:bg-red-300"
                        style={{ height: `${Math.max((m.expenses / maxBar) * 100, 2)}%` }}
                        title={`Egresos: ${ARS.format(m.expenses)}`}
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 font-bold uppercase">{m.label}</span>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>
      )}

      {tab === 'pl' && (
        <Section title="Estado de Resultados por Categoría" subtitle="Ingresos, egresos y neto por categoría de movimiento">
          {categoryBreakdown.length === 0 ? (
            <Empty message="Sin movimientos categorizados todavía" />
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="text-[9px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 pr-4">Categoría</th>
                  <th className="py-2 pr-4 text-right">Ingresos</th>
                  <th className="py-2 pr-4 text-right">Egresos</th>
                  <th className="py-2 text-right">Neto</th>
                </tr>
              </thead>
              <tbody>
                {categoryBreakdown.map((c) => (
                  <tr key={c.name} className="border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                    <td className="py-2 pr-4 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{c.name}</td>
                    <td className="py-2 pr-4 text-right text-[11px] tabular-nums text-emerald-600 dark:text-emerald-400">{ARS.format(c.income)}</td>
                    <td className="py-2 pr-4 text-right text-[11px] tabular-nums text-red-500">{ARS.format(c.expense)}</td>
                    <td className={cn('py-2 text-right text-[11px] font-black tabular-nums', c.net >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400')}>
                      {ARS.format(c.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      )}

      {tab === 'analisis' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Section title="Cartera por Cobrar (envejecimiento)" subtitle="Pedidos con saldo pendiente">
            <div className="space-y-2">
              {agingReceivables.map((b) => (
                <div key={b.label} className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-500 dark:text-slate-400">{b.label} <span className="text-slate-300">· {b.count} ped.</span></span>
                  <span className="font-black tabular-nums text-amber-600 dark:text-amber-400">{ARS.format(b.amount)}</span>
                </div>
              ))}
            </div>
            {receivableOrders.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-2">Mayores saldos</p>
                {receivableOrders.slice(0, 5).map((o) => (
                  <div key={o.id} className="flex items-center justify-between text-[11px] py-1">
                    <span className="font-bold text-slate-600 dark:text-slate-300 truncate">{o.customer_name || '—'}</span>
                    <span className="tabular-nums text-amber-600 dark:text-amber-400 shrink-0 ml-2">{ARS.format(o.balance)}</span>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Deuda por Pagar (envejecimiento)" subtitle="Deudas a proveedores pendientes">
            <div className="space-y-2">
              {agingPayables.map((b) => (
                <div key={b.label} className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-500 dark:text-slate-400">{b.label} <span className="text-slate-300">· {b.count} deudas</span></span>
                  <span className="font-black tabular-nums text-rose-600 dark:text-rose-400">{ARS.format(b.amount)}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      )}

      {tab === 'cotizaciones' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Cotizaciones</h2>
                <p className="text-[10px] text-slate-400 mt-0.5">Gestión y seguimiento de presupuestos emitidos</p>
              </div>
              <FileText className="w-5 h-5 text-indigo-500" />
            </div>
            <button
              onClick={() => navigate('/cotizador')}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black uppercase tracking-wider py-2.5 transition-colors"
            >
              Abrir Cotizador <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">Remitos / Envíos</h2>
                <p className="text-[10px] text-slate-400 mt-0.5">Pedidos por entregar</p>
              </div>
              <Truck className="w-5 h-5 text-sky-500" />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
              <span className="font-black text-slate-700 dark:text-white tabular-nums">{orderPipeline.countPending}</span> pedidos por cobrar ·{' '}
              {ARS.format(orderPipeline.totalPending)}
            </p>
            <button
              onClick={() => navigate('/remitos')}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-black uppercase tracking-wider py-2.5 transition-colors"
            >
              Ver Remitos <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {tab === 'caja' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50 dark:bg-emerald-900/20 p-4">
              <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Dinero en Caja / Manos</p>
              <p className="text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">{ARS.format(metrics.moneyInStreet)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Balance Acumulado</p>
              <p className={cn('text-lg font-black tabular-nums mt-1', metrics.balance >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-red-500')}>
                {ARS.format(metrics.balance)}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/tesoreria')}
            className="flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider px-4 py-3 transition-colors w-full sm:w-auto"
          >
            <Landmark className="w-3.5 h-3.5" /> Ir a Caja y Tesorería completa <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}

      {tab === 'proyecciones' && (
        <Section title="Escenarios de Próximos Meses" subtitle="Estimaciones sobre base de los últimos 3 meses">
          {projections.length === 0 ? (
            <Empty message="Sin proyecciones todavía" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {projections.map((p) => (
                <div key={p.label} className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{p.label}</p>
                    <span className={cn(
                      'text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full',
                      p.confidence === 'high' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400'
                        : p.confidence === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400'
                          : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
                    )}>
                      {p.confidence === 'high' ? 'Alta' : p.confidence === 'medium' ? 'Media' : 'Baja'}
                    </span>
                  </div>
                  {p.range && (
                    <p className="text-[8px] font-bold tabular-nums text-slate-400">
                      rango: {ARS.format(p.range[0])} – {ARS.format(p.range[1])}
                    </p>
                  )}
                  <p className="text-base font-black tabular-nums text-slate-800 dark:text-white mt-2">{ARS.format(p.value)}</p>
                </div>
              ))}
            </div>
          )}
        </Section>
      )}
    </div>
  );
});

function MiniStat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3">
      <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">{label}</p>
      <p className={cn('text-sm font-black tabular-nums mt-0.5 text-slate-800 dark:text-white', accent)}>{value}</p>
      {sub && <p className="text-[9px] text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}
