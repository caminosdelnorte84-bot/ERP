import { useState, useEffect } from 'react';
import { Globe, Plus, Trash2, Calendar, Lock, ExternalLink, QrCode, ShoppingBag, Eye, EyeOff, Package } from 'lucide-react';
import QRCode from 'qrcode';
import { useTenantStore } from '../../../store/useTenantStore';
import { useToastStore } from '../../../store/useToastStore';
import { Modal, FormField } from '../../../shared/components/ui/Modal';

interface SocialLink {
  readonly id: string;
  readonly platform: string;
  readonly url: string;
  readonly user?: string;
  readonly password?: string;
  readonly lastAudit?: string;
}

interface WebProduct {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly stock: number;
  readonly isPublished: boolean;
  readonly imageUrl?: string;
}

export const WebAndSocialDashboard = () => {
  const activeCompanyId = useTenantStore((s) => s.activeCompanyId);
  const toast = useToastStore((s) => s.toast);

  // LINKS STATE
  const [links, setLinks] = useState<SocialLink[]>([
    { id: '1', platform: 'Web Principal', url: 'https://raices-personalizadas.caminosdelnorte84.workers.dev/', user: 'admin@raices.com', lastAudit: '2026-11-01', password: '' },
    { id: '2', platform: 'Instagram', url: 'https://instagram.com/raices', user: 'raices.3d', lastAudit: '2026-10-20', password: '' },
    { id: '3', platform: 'Mercado Libre', url: 'https://mercadolibre.com.ar', user: 'admin@raices', lastAudit: '2026-10-15', password: '' },
  ]);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [linkFormData, setLinkFormData] = useState({ platform: '', url: '', user: '', password: '', lastAudit: '' });

  // PRODUCTS STATE
  const [products, setProducts] = useState<WebProduct[]>([]);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productFormData, setProductFormData] = useState({ name: '', price: '', stock: '', imageUrl: '', isPublished: true });

  useEffect(() => {
    if (!activeCompanyId) return;

    // Load links
    const savedLinks = localStorage.getItem(`epr_web_redes_${activeCompanyId}`);
    if (savedLinks) {
      try { setLinks(JSON.parse(savedLinks)); } catch {}
    }

    // Load products
    const savedProducts = localStorage.getItem(`epr_web_products_${activeCompanyId}`);
    if (savedProducts) {
      try { setProducts(JSON.parse(savedProducts)); } catch {}
    } else {
      // Mock initial data if empty
      setProducts([
        { id: 'p1', name: 'Mate 3D Raíces', price: 1500, stock: 12, isPublished: true },
        { id: 'p2', name: 'Llavero Personalizado', price: 450, stock: 50, isPublished: true },
      ]);
    }
  }, [activeCompanyId]);

  const saveLinks = (next: SocialLink[]) => {
    setLinks(next);
    if (activeCompanyId) localStorage.setItem(`epr_web_redes_${activeCompanyId}`, JSON.stringify(next));
  };

  const saveProducts = (next: WebProduct[]) => {
    setProducts(next);
    if (activeCompanyId) localStorage.setItem(`epr_web_products_${activeCompanyId}`, JSON.stringify(next));
  };

  // HANDLERS LINKS
  const handleAddLink = () => {
    if (!linkFormData.platform || !linkFormData.url) {
      toast('Plataforma y URL son obligatorios', { type: 'error' });
      return;
    }
    const newLink: SocialLink = {
      id: `link-${Date.now()}`,
      platform: linkFormData.platform,
      url: linkFormData.url,
      user: linkFormData.user || undefined,
      password: linkFormData.password || undefined,
      lastAudit: linkFormData.lastAudit || new Date().toISOString().split('T')[0],
    };
    saveLinks([newLink, ...links]);
    toast('Enlace agregado exitosamente', { type: 'success' });
    setIsLinkModalOpen(false);
    setLinkFormData({ platform: '', url: '', user: '', password: '', lastAudit: '' });
  };

  const handleDeleteLink = (id: string) => {
    saveLinks(links.filter(l => l.id !== id));
    toast('Enlace eliminado', { type: 'info' });
  };

  const handleGenerateQr = async (url: string) => {
    try {
      const data = await QRCode.toDataURL(url, { width: 300 });
      setQrCode(data);
    } catch {
      toast('Error al generar código QR', { type: 'error' });
    }
  };

  // HANDLERS PRODUCTS
  const handleAddProduct = () => {
    if (!productFormData.name || !productFormData.price || !productFormData.stock) {
      toast('Nombre, precio y stock son obligatorios', { type: 'error' });
      return;
    }
    const newProduct: WebProduct = {
      id: `prod-${Date.now()}`,
      name: productFormData.name,
      price: Number(productFormData.price),
      stock: Number(productFormData.stock),
      imageUrl: productFormData.imageUrl || undefined,
      isPublished: productFormData.isPublished,
    };
    saveProducts([newProduct, ...products]);
    toast('Producto web agregado', { type: 'success' });
    setIsProductModalOpen(false);
    setProductFormData({ name: '', price: '', stock: '', imageUrl: '', isPublished: true });
  };

  const toggleProductPublish = (id: string) => {
    const updated = products.map(p => p.id === id ? { ...p, isPublished: !p.isPublished } : p);
    saveProducts(updated);
    const prod = updated.find(p => p.id === id);
    toast(prod?.isPublished ? 'Producto publicado' : 'Producto en borrador', { type: 'info' });
  };

  const handleDeleteProduct = (id: string) => {
    saveProducts(products.filter(p => p.id !== id));
    toast('Producto eliminado del catálogo web', { type: 'info' });
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-300">
      {/* HEADER PRINCIPAL */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Globe size={28} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Web y Redes</h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Canales digitales y catálogo online.</p>
          </div>
        </div>
      </div>

      {/* SECCIÓN: ENLACES SOCIALES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
            <Globe size={16} /> Enlaces y Perfiles
          </h2>
          <button
            onClick={() => setIsLinkModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-amber-600/20 transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={14} /> Nuevo Perfil
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {links.map((link) => (
            <div key={link.id} className={`bg-white dark:bg-slate-900 p-6 rounded-2xl border shadow-sm space-y-4 relative group ${link.url.includes('caminosdelnorte84') ? 'border-amber-400 dark:border-amber-500 ring-2 ring-amber-400/20' : 'border-slate-200 dark:border-slate-800'}`}>
              {link.url.includes('caminosdelnorte84') && (
                <div className="absolute -top-2.5 left-5 px-3 py-0.5 bg-amber-500 text-white text-[9px] font-black uppercase tracking-widest rounded-full shadow-md">
                  Sitio Oficial
                </div>
              )}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl ${link.url.includes('caminosdelnorte84') ? 'bg-amber-200 dark:bg-amber-800/40 text-amber-700 dark:text-amber-300' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'}`}>
                    <Globe size={20}/>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">{link.platform}</h3>
                    <a href={link.url} target="_blank" rel="noreferrer" className="text-xs text-sky-600 hover:underline flex items-center gap-1">
                      Visitar <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => handleGenerateQr(link.url)} className="p-2 text-slate-400 hover:text-amber-600 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors" title="Generar QR">
                    <QrCode size={18} />
                  </button>
                  <button onClick={() => handleDeleteLink(link.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors" title="Eliminar">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                  <Lock size={13} className="text-slate-400 shrink-0" />
                  <span className="truncate">{link.user || 'Sin usuario'}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 justify-end">
                  <Calendar size={13} className="text-slate-400 shrink-0" />
                  <span>{link.lastAudit || 'Sin fecha'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECCIÓN: CATÁLOGO WEB / STOCK ONLINE */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400 flex items-center gap-2">
            <ShoppingBag size={16} /> Productos en Web
          </h2>
          <button
            onClick={() => setIsProductModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-orange-600/20 transition-all active:scale-95 cursor-pointer"
          >
            <Plus size={14} /> Nuevo Producto
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Producto</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Precio</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Stock</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Estado</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-400 text-sm italic">
                      No hay productos cargados en el catálogo web.
                    </td>
                  </tr>
                ) : (
                  products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                            {product.imageUrl ? <img src={product.imageUrl} alt="" className="w-full h-full object-cover" /> : <Package size={18} className="text-slate-400" />}
                          </div>
                          <span className="font-bold text-slate-900 dark:text-white text-sm">{product.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-black text-slate-900 dark:text-white text-sm">${product.price.toLocaleString()}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${product.stock > 5 ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600'}`}>
                          {product.stock} un.
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => toggleProductPublish(product.id)} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest transition-colors ${product.isPublished ? 'bg-sky-100 dark:bg-sky-900/30 text-sky-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                          {product.isPublished ? <Eye size={12} /> : <EyeOff size={12} />}
                          {product.isPublished ? 'Publicado' : 'Borrador'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => handleDeleteProduct(product.id)} className="p-2 text-slate-400 hover:text-rose-600 rounded-xl transition-colors" title="Eliminar">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* MODAL: LINKS */}
      <Modal isOpen={isLinkModalOpen} onClose={() => setIsLinkModalOpen(false)} title="Agregar Enlace Social" onSubmit={handleAddLink} submitLabel="Guardar Enlace">
        <FormField label="Plataforma / Nombre">
          <input value={linkFormData.platform} onChange={(e) => setLinkFormData(prev => ({ ...prev, platform: e.target.value }))} placeholder="Ej: Instagram, Mercado Libre..." className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
        </FormField>
        <FormField label="URL del sitio o perfil">
          <input value={linkFormData.url} onChange={(e) => setLinkFormData(prev => ({ ...prev, url: e.target.value }))} placeholder="https://..." className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Usuario (Opcional)">
            <input value={linkFormData.user} onChange={(e) => setLinkFormData(prev => ({ ...prev, user: e.target.value }))} placeholder="usuario@..." className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
          </FormField>
          <FormField label="Fecha Auditoría">
            <input type="date" value={linkFormData.lastAudit} onChange={(e) => setLinkFormData(prev => ({ ...prev, lastAudit: e.target.value }))} className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
          </FormField>
        </div>
      </Modal>

      {/* MODAL: PRODUCTOS */}
      <Modal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} title="Cargar Producto para la Web" onSubmit={handleAddProduct} submitLabel="Agregar al Catálogo">
        <FormField label="Nombre del Producto">
          <input value={productFormData.name} onChange={(e) => setProductFormData(prev => ({ ...prev, name: e.target.value }))} placeholder="Ej: Taza Cerámica Personalizada" className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
        </FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Precio de Venta ($)">
            <input type="number" value={productFormData.price} onChange={(e) => setProductFormData(prev => ({ ...prev, price: e.target.value }))} placeholder="0.00" className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
          </FormField>
          <FormField label="Stock para Web">
            <input type="number" value={productFormData.stock} onChange={(e) => setProductFormData(prev => ({ ...prev, stock: e.target.value }))} placeholder="0" className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
          </FormField>
        </div>
        <FormField label="URL de Imagen (Opcional)">
          <input value={productFormData.imageUrl} onChange={(e) => setProductFormData(prev => ({ ...prev, imageUrl: e.target.value }))} placeholder="https://..." className="w-full bg-slate-100 dark:bg-slate-800 border-transparent rounded-2xl p-4 text-sm font-bold text-slate-900 dark:text-white" />
        </FormField>
      </Modal>

      {/* MODAL: QR */}
      {qrCode && (
        <Modal isOpen={!!qrCode} onClose={() => setQrCode(null)} title="Código QR de Acceso">
          <div className="text-center space-y-4 p-4">
            <img src={qrCode} alt="Código QR" className="mx-auto rounded-xl shadow-md bg-white p-2" />
            <p className="text-xs text-slate-400">Escanea para ir al perfil o tienda.</p>
          </div>
        </Modal>
      )}
    </div>
  );
};
