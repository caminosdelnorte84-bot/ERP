import { memo, useCallback, useState, useEffect, useRef, lazy, Suspense } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LogOut,
  LayoutDashboard,
  ShoppingCart,
  ShoppingBag,
  ClipboardList,
  Truck,
  Package,
  PackageOpen,
  Warehouse,
  Landmark,
  BarChart3,
  TrendingUp,
  FileText,
  Factory,
  Scissors,
  Ruler,
  Calculator,
  Printer,
  Boxes,
  Shirt,
  Palette,
  Rainbow,
  Frame,
  Users,
  CreditCard,
  MessageSquare,
  Moon,
  Sun,
  Plus,
  Pencil,
  Check,
  ChevronDown,
  Settings,
  BookOpen,
  Globe,
  Receipt,
  type LucideIcon,
} from 'lucide-react';

import { supabase } from '../../../../lib/supabase';
import { useThemeStore } from '../../../../store/useThemeStore';
import { useTenantStore } from '../../../../store/useTenantStore';
import { useAuthStore } from '../../../../store/useAuthStore';
import { useCompanyModuleStore } from '../../../../store/useCompanyModuleStore';
const CompanyFormModal = lazy(() =>
  import('../../ui/CompanyFormModal').then((m) => ({ default: m.CompanyFormModal })),
);
import type { Database } from '../../../../shared/types/database.types';
type CompanyRow = Database['public']['Tables']['companies']['Row'];

import { NotificationBell } from '../../notifications/NotificationBell';
import { RaicesLogo } from '../../ui/RaicesLogo';

const getModuleForPath = (path: string) => {
  if (path === '/pedidos' || path === '/a-comprar') return 'orders';
  if (path === '/cotizador') return 'quotes';
  if (path === '/sublimacion' || path === '/blanks' || path === '/calculadora-sublimacion' || path === '/produccion-sublimacion') return 'sublimation';
  if (path === '/mockups') return 'mockups';
  if (path.includes('3d') || path === '/filamentos') return 'printjobs';
  if (path === '/inbox' || path === '/clientes' || path === '/cuentas-corrientes') return 'crm';
  if (path === '/inventario' || path === '/insumos' || path === '/proveedores') return 'inventory';
  if (path === '/tesoreria' || path === '/finanzas' || path === '/rentabilidad' || path === '/calculadora') return 'finance';
  if (path === '/piezas') return 'pieces';
  return null;
};

interface NavRoute {
  readonly path: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly highlight?: 'brand' | 'indigo' | 'rose' | 'emerald' | 'fuchsia' | 'orange' | 'sky';
  readonly end?: boolean;
}

interface NavSection {
  readonly label: string;
  readonly defaultHighlight?: NavRoute['highlight'];
  readonly routes: readonly NavRoute[];
}

const NAV_SECTIONS: readonly NavSection[] = [
  {
    label: 'Operación',
    defaultHighlight: 'sky',
    routes: [
      { path: '/inicio', label: 'Inicio', icon: LayoutDashboard },
      { path: '/ventas', label: 'Punto de Venta', icon: ShoppingCart },
      { path: '/pedidos', label: 'Pedidos', icon: ClipboardList },
      { path: '/remitos', label: 'Remitos / Envíos', icon: Truck },
      { path: '/produccion', label: 'A Fabricar', icon: Factory, highlight: 'rose', end: true },
      { path: '/talleristas', label: 'Equipo y Taller', icon: Scissors, highlight: 'emerald' },
    ],
  },
  {
    label: 'Impresión 3D',
    defaultHighlight: 'indigo',
    routes: [
      { path: '/impresiones-3d', label: 'Repositorio 3D', icon: Boxes, highlight: 'indigo' },
      { path: '/filamentos', label: 'Filamentos', icon: Rainbow, highlight: 'orange' },
      { path: '/produccion-3d', label: 'Producción 3D', icon: Factory, highlight: 'rose' },
      { path: '/calculadora-3d', label: 'Calc. Impresión 3D', icon: Printer, highlight: 'indigo' },
      { path: '/piezas', label: 'Piezas', icon: Package, highlight: 'indigo' },
    ],
  },
  {
    label: 'Textil y Sublimación',
    defaultHighlight: 'fuchsia',
    routes: [
      { path: '/sublimacion', label: 'Repos. Sublimación', icon: Palette, highlight: 'fuchsia' },
      { path: '/blanks', label: 'Blanks e Insumos', icon: PackageOpen, highlight: 'fuchsia' },
      { path: '/calculadora-sublimacion', label: 'Calc. Sublimación', icon: Shirt, highlight: 'fuchsia' },
      { path: '/produccion-sublimacion', label: 'Producción Sublimación', icon: Factory, highlight: 'fuchsia' },
      { path: '/mockups', label: 'Mockups Base', icon: Frame, highlight: 'sky' },
    ],
  },
  {
    label: 'Stock y Compras',
    defaultHighlight: 'indigo',
    routes: [
      { path: '/inventario', label: 'Inventario', icon: Package },
      { path: '/insumos', label: 'Insumos y Taller', icon: Ruler, highlight: 'indigo' },
      { path: '/proveedores', label: 'Proveedores', icon: Warehouse },
      { path: '/a-comprar', label: 'A Comprar', icon: ShoppingBag },
    ],
  },
  {
    label: 'Finanzas',
    defaultHighlight: 'emerald',
    routes: [
      { path: '/tesoreria', label: 'Tesorería', icon: Landmark },
      { path: '/finanzas', label: 'Centro Financiero', icon: BarChart3 },
      { path: '/rentabilidad', label: 'Rentabilidad', icon: TrendingUp },
      { path: '/cotizador', label: 'Presupuestos B2B', icon: FileText, highlight: 'indigo' },
      { path: '/calculadora', label: 'Calculadora de Costos', icon: Calculator, highlight: 'indigo' },
      { path: '/recibo', label: 'Nuevo recibo', icon: Receipt, highlight: 'emerald' },
    ],
  },
];

const CRM_ROUTES: readonly NavRoute[] = [
  { path: '/inbox', label: 'Bandeja Omnicanal', icon: MessageSquare, highlight: 'indigo' },
  { path: '/clientes', label: 'Directorio', icon: Users },
  { path: '/cuentas-corrientes', label: 'Cuentas Corrientes', icon: CreditCard },
];

type SidebarItemProps = NavRoute;

const SidebarItem = memo(({ path, label, icon: Icon, highlight = 'brand', end }: SidebarItemProps) => {
  const getClasses = (isActive: boolean) => {
    const base = "flex items-center gap-3 px-4 py-3 rounded-2xl text-[11px] font-bold uppercase tracking-wider transition-colors transition-shadow focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2";
    if (!isActive) return `${base} text-slate-400 hover:bg-slate-800 hover:text-slate-200`;

    switch (highlight) {
      case 'indigo': return `${base} bg-brand-600 text-white shadow-lg shadow-brand-600/30`;
      case 'rose': return `${base} bg-danger-600 text-white shadow-lg shadow-danger-600/30`;
      case 'emerald': return `${base} bg-success-600 text-white shadow-lg shadow-success-600/20`;
      case 'fuchsia': return `${base} bg-fuchsia-600 text-white shadow-lg shadow-fuchsia-600/30`;
      case 'orange': return `${base} bg-orange-600 text-white shadow-lg shadow-orange-600/30`;
      case 'sky': return `${base} bg-sky-600 text-white shadow-lg shadow-sky-600/30`;
      default: return `${base} bg-brand-600 text-white shadow-lg shadow-brand-600/20`;
    }
  };

  return (
    <NavLink to={path} end={end} className={({ isActive }) => getClasses(isActive)}>
      <Icon className="w-4 h-4 shrink-0" />
      {label}
    </NavLink>
  );
});

SidebarItem.displayName = 'SidebarItem';

const SidebarUserFooter = memo(() => {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const fullName = user?.user_metadata?.full_name || user?.email || 'Operador';
  const initials = fullName
    .split(' ')
    .map((w: string) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <button
      type="button"
      onClick={() => navigate('/perfil')}
      className="flex items-center gap-3 px-2 mb-3 w-full text-left rounded-xl hover:bg-slate-800 transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 cursor-pointer"
    >
      <div className="w-8 h-8 rounded-xl bg-success-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
        {initials}
      </div>
      <div className="overflow-hidden">
        <p className="text-xs font-bold text-white truncate">{fullName}</p>
        <p className="text-[9px] text-success-400 font-bold uppercase tracking-widest truncate">Administrador</p>
      </div>
    </button>
  );
});

SidebarUserFooter.displayName = 'SidebarUserFooter';

export const Sidebar = memo(() => {
  const { isDarkMode, toggleDarkMode } = useThemeStore();
  const { activeCompanyId, setActiveCompany } = useTenantStore();
  const isModuleEnabled = useCompanyModuleStore((state) => state.isEnabled);
  const navigate = useNavigate();

  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyRow | null>(null);
  const [isEnvMenuOpen, setIsEnvMenuOpen] = useState(false);
  const envMenuRef = useRef<HTMLDivElement>(null);
  const enabledCount = useCompanyModuleStore((state) => state.enabledModules.length);

  // Carga de empresas: lectura única al montar. Leemos el tenant vía getState
  // para no reejecutar el fetch cada vez que cambia activeCompanyId.
  const loadCompanies = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("companies")
        .select("*")
        .order("name");
      if (error) throw error;
      if (data && data.length > 0) {
        setCompanies(data);
        const current = useTenantStore.getState().activeCompanyId;
        // Sin entorno activo, o el activo fue eliminado: caer al primero.
        if (!current || !data.some((c) => c.id === current)) {
          setActiveCompany(data[0].id);
        }
      }
    } catch (err) {
      console.error("Error fetching companies:", err);
    }
  }, [setActiveCompany]);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  useEffect(() => {
    if (activeCompanyId) {
      void useCompanyModuleStore.getState().loadForCompany(activeCompanyId);
    }
  }, [activeCompanyId]);

  // Cerrar el dropdown de entornos al hacer click afuera
  useEffect(() => {
    if (!isEnvMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (envMenuRef.current && !envMenuRef.current.contains(e.target as Node)) {
        setIsEnvMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [isEnvMenuOpen]);

  const handleSelectCompany = useCallback((id: string) => {
    setIsEnvMenuOpen(false);
    setActiveCompany(id);
    navigate("/");
  }, [setActiveCompany, navigate]);

  const activeCompany = companies.find((c) => c.id === activeCompanyId) ?? null;

  const handleCompanySaved = useCallback((company: { id: string; name: string }) => {
    void loadCompanies();
    setActiveCompany(company.id);
    // Recargar módulos: la suscripción al tenant solo dispara si el id CAMBIA;
    // al editar la empresa actual hay que forzar la lectura de company_modules.
    void useCompanyModuleStore.getState().loadForCompany(company.id);
    navigate('/');
  }, [loadCompanies, setActiveCompany, navigate]);

  const handleCompanyDeleted = useCallback((deletedId: string) => {
    setCompanies((prev) => {
      const remaining = prev.filter((c) => c.id !== deletedId);
      if (activeCompanyId === deletedId) {
        const nextId = remaining.length > 0 ? remaining[0].id : '';
        setActiveCompany(nextId);
      }
      return remaining;
    });
    navigate('/');
  }, [activeCompanyId, setActiveCompany, navigate]);

  const handleEditCompany = useCallback(() => {
    const current = companies.find((c) => c.id === activeCompanyId);
    if (current) {
      setEditingCompany(current);
      setIsCompanyModalOpen(true);
    }
  }, [companies, activeCompanyId]);

  const handleSignOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Error al cerrar sesión:", error);
    }
  }, []);

  return (
    <>
      <aside aria-label="Navegación lateral de escritorio" className="hidden md:flex sticky top-0 left-0 h-screen w-72 bg-slate-900 flex-col border-r border-slate-800 shrink-0 transition-colors duration-300">
        
        {/* HEADER */}
        <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <RaicesLogo size={36} href={null} textClassName="text-lg font-black tracking-tighter text-white uppercase italic" />
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <button 
              onClick={toggleDarkMode} 
              aria-label={isDarkMode ? 'Activar modo claro' : 'Activar modo oscuro'}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center transition-colors text-slate-400 hover:text-white focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* TENANT SELECTOR */}
        <div className="p-4 border-b border-slate-800 bg-slate-800/50 shrink-0">
          <div className="flex justify-between items-center mb-2">
            <label htmlFor="tenant-select" className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Entorno de Trabajo
            </label>
            <div className="flex items-center gap-2">
              <button
                onClick={handleEditCompany}
                className="flex items-center gap-1 text-[9px] font-bold text-slate-400 hover:text-white uppercase tracking-widest transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                title="Editar empresa actual"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
              </button>
              <button
                onClick={() => { setEditingCompany(null); setIsCompanyModalOpen(true); }}
                className="flex items-center gap-1 text-[9px] font-bold text-blue-400 hover:text-blue-300 uppercase tracking-widest transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                Nueva
              </button>
            </div>
          </div>
          <div className="relative" ref={envMenuRef}>
            <button
              type="button"
              onClick={() => setIsEnvMenuOpen((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={isEnvMenuOpen}
              className="w-full flex items-center justify-between gap-2 p-2.5 bg-slate-950 border border-slate-700 hover:border-brand-500/60 rounded-xl transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              <div className="min-w-0 text-left">
                <p className="text-white font-black text-[11px] uppercase tracking-wider truncate">
                  {activeCompany?.name ?? (companies.length > 0 ? 'Cargando…' : 'Sin entorno')}
                </p>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">
                  {activeCompany?.commercial_name
                    ? `${activeCompany.commercial_name} · ${enabledCount} módulos activos`
                    : `${enabledCount} módulos activos`}
                </p>
              </div>
              <ChevronDown className={`w-4 h-4 shrink-0 text-slate-400 transition-transform ${isEnvMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isEnvMenuOpen && (
              <div
                role="listbox"
                aria-label="Entorno de trabajo"
                className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-slate-900 border border-slate-700 rounded-xl shadow-xl shadow-black/40 overflow-hidden max-h-64 overflow-y-auto custom-scrollbar"
              >
                {companies.length === 0 && (
                  <p className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Sin entornos. Creá uno con “Nueva”.
                  </p>
                )}
                {companies.map((c) => {
                  const isActive = c.id === activeCompanyId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelectCompany(c.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                        isActive
                          ? 'bg-brand-600/20'
                          : 'hover:bg-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`text-[11px] font-bold uppercase tracking-wider truncate ${isActive ? 'text-brand-300' : 'text-slate-200'}`}>
                          {c.name}
                        </p>
                        {c.commercial_name && (
                          <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest truncate">
                            {c.commercial_name}
                          </p>
                        )}
                      </div>
                      {isActive && <Check className="w-3.5 h-3.5 shrink-0 text-brand-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5 custom-scrollbar">
          {NAV_SECTIONS.map((section, sectionIndex) => {
            const visibleRoutes = section.routes.filter((route) => {
              const mod = getModuleForPath(route.path);
              return !mod || isModuleEnabled(mod);
            });
            if (visibleRoutes.length === 0) return null;

            return (
              <div key={section.label} className={sectionIndex > 0 ? 'pt-3 mt-3 border-t border-slate-800' : ''}>
                <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-3 ml-3" aria-hidden="true">
                  {section.label}
                </p>
                {visibleRoutes.map((route) => (
                  <SidebarItem key={route.path} {...route} highlight={route.highlight ?? section.defaultHighlight} />
                ))}
              </div>
            );
          })}

          {(() => {
            const visibleCrm = CRM_ROUTES.filter((route) => {
              const mod = getModuleForPath(route.path);
              return !mod || isModuleEnabled(mod);
            });
            if (visibleCrm.length === 0) return null;
            return (
              <div className="pt-3 mt-3 border-t border-slate-800">
                <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-3 ml-3" aria-hidden="true">CRM</p>
                {visibleCrm.map((route) => (
                  <SidebarItem key={route.path} {...route} highlight={route.highlight ?? 'sky'} />
                ))}
              </div>
            );
          })()}

          <div className="pt-3 mt-3 border-t border-slate-800">
            <p className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.3em] mb-3 ml-3" aria-hidden="true">Info</p>
            <SidebarItem path="/info" label="Repositorio de Info" icon={BookOpen} highlight="sky" />
            <SidebarItem path="/web-redes" label="Web y Redes" icon={Globe} highlight="orange" />
          </div>

          <div className="pt-3 mt-3 border-t border-slate-800">
            <SidebarItem path="/settings" label="Configuración" icon={Settings} highlight="brand" />
          </div>
        </nav>

        {/* FOOTER */}
        <div className="p-4 border-t border-slate-800 shrink-0">
          <SidebarUserFooter />
          <button 
            onClick={handleSignOut} 
            className="w-full flex justify-center items-center gap-2 py-2.5 bg-slate-950 hover:bg-rose-900/50 text-rose-200 hover:text-rose-400 border border-slate-800 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Cerrar Sesión
          </button>
        </div>
        
      </aside>

      {isCompanyModalOpen && (
        <Suspense fallback={null}>
          <CompanyFormModal
            isOpen={isCompanyModalOpen}
            onClose={() => { setIsCompanyModalOpen(false); setEditingCompany(null); }}
            onSaved={handleCompanySaved}
            onDeleted={handleCompanyDeleted}
            editCompany={editingCompany}
          />
        </Suspense>
      )}
    </>
  );
});

Sidebar.displayName = 'Sidebar';
