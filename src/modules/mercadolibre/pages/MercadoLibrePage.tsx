/**
 * Mercado Libre Page
 *
 * Panel principal para la integración con Mercado Libre.
 * Muestra el estado de conexión, órdenes sincronizadas y acciones de sincronización.
 *
 * NOTA: Este es un componente placeholder/sintético.
 * La autenticación OAuth real y los calls a la API de Mercado Libre
 * requerirían credenciales de desarrollador configuradas en el store.
 */

import { useMercadoLibreStore } from '../store/useMercadoLibreStore';
import type { MercadoLibreOrderStatus } from '../types';
import { useEffect, useState } from 'react';

import { TrendingUp, Building2 } from 'lucide-react';

export const MercadoLibrePage: React.FC = () => {
  const {
    connection,
    orders: { list, loading, error },
    sync,
    setConnection,
    setOrders,
    setLoading,
    setError,
    setSync,
  } = useMercadoLibreStore();

  const [showConnectForm, setShowConnectForm] = useState(false);

  // Efecto al montar - simular sync inicial
  useEffect(() => {
    // En un setup real, aquí habría lógica para verificar
    // si ya hay una sesión activa o traer órdenes guardadas
    setSync(new Date().toISOString(), list.length, 0, null);
  }, [list.length, setSync]);

  const connectAccount = () => {
    setShowConnectForm(true);
  };

  const handleConnect = async (code: string) => {
    try {
      setLoading(true);
      setError(null);
      setConnection('connecting');

      const result = await fetch('/api/mercadolibre/exchange-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      if (!result.ok) {
        const errorData = await result.json();
        throw new Error(errorData.message || 'Error desconocido');
      }

      // tokenData no es usado directamente aquí; la respuesta se maneja en setSync
      setConnection('connected');
      setShowConnectForm(false);
      setLoading(false);

      // Sincronizar órdenes después de conectar
      await syncOrders();
    } catch (err) {
      console.error('Error al conectar cuenta Mercado Libre:', err);
      setError((err as Error).message || 'Error al conectar cuenta');
      setConnection('error');
      setLoading(false);
    }
  };

  const syncOrders = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await fetch('/api/mercadolibre/sync-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!result.ok) {
        const errorData = await result.json();
        throw new Error(errorData.message || 'Error al sincronizar');
      }

      const data = await result.json();
      setOrders(data.orders);
      setSync(data.last_sync, data.total_orders, data.new_orders, null);
      setLoading(false);
    } catch (err) {
      console.error('Error sincronizando órdenes:', err);
      setError((err as Error).message || 'Error al sincronizar órdenes');
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number | null | undefined, currency: string = 'ARS'): string => {
    if (amount == null || amount === undefined) return 'N/A';
    return `${currency} ${amount.toLocaleString()}`;
  };

  const orderStatusBadge = (status: MercadoLibreOrderStatus): string => {
    const map: Record<MercadoLibreOrderStatus, string> = {
      pending: 'Pendiente',
      paid: 'Pagada',
      shipped: 'Enviada',
      delivered: 'Entregada',
      cancelled: 'Cancelada',
    };
    return map[status] || status;
  };

  if (connection === 'disconnected') {
    return (
      <div className="p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
        <h2 className="text-2xl font-black mb-6 text-slate-400 tracking-widest">
          Integración Mercado Libre
        </h2>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm mb-8">
          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">
            Conexión requerida
          </h3>

          <p className="text-slate-500 dark:text-slate-400 mb-4">
            Para integrar tu cuenta de Mercado Libre y sincronizar órdenes, primero debes
            conectar tu cuenta.
          </p>

          <div className="flex gap-3">
            <button
              onClick={connectAccount}
              className="flex-1 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand/90"
            >
              Conectar Cuenta Mercado Libre
            </button>
          </div>

          <p className="text-[8px] text-slate-400 mt-4">
            Se abrirá una ventana para autorizar el acceso a tu cuenta de vendedor.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Conexión Status Card */}
          <div className="bg-amber-50 dark:bg-amber-900/20 rounded-2xl border border-amber-200 dark:border-amber-800/50 p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest">Estado de Conexión</p>
                <p className="text-xl font-black text-red-500 tabular-nums">Desconectado</p>
              </div>
            </div>
          </div>

          {/* Órdenes Recientes */}
          <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <Building2 className={`w-5 h-5 text-slate-400`} />
              <span className="text-[9px] font-black uppercase text-slate-500 tracking-widest">Órdenes Recientes</span>
            </div>
            <p className="text-[9px] text-slate-400 mt-2">
              {list.length > 1 ? `${list.length} órdens vistas` : `${list.length} orden vista`}
            </p>
            {loading && <p className="text-[9px] text-slate-500 mt-2">Sincronizando...</p>}
            {!loading && list.length === 0 && (
              <p className="text-[9px] text-slate-500 mt-2">No hay órdenes sincronizadas</p>
            )}
          </div>

          {/* Estadísticas de Sincronización */}
          <div className="bg-brand/10 dark:bg-brand/20 rounded-2xl border border-brand/20 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <TrendingUp className={`w-5 h-5 text-emerald-500`} />
              <span className="text-[9px] font-black uppercase text-emerald-400 tracking-widest">
                Total Sincronizado
              </span>
            </div>
            <p className="text-3xl font-black tabular-nums text-emerald-600 mt-1">
              {sync.total_orders}
            </p>
            <p className="text-[8px] text-emerald-400 mt-1">
              {sync.new_orders > 0 ? `${sync.new_orders} nuevas` : ''}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (connection === 'error') {
    return (
      <div className="p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
        <h2 className="text-2xl font-black mb-6 text-slate-400 tracking-widest">
          Integración Mercado Libre
        </h2>

        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm mb-8">
          <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">
            Error de Conexión
          </h3>

          <p className="text-red-500 dark:text-red-400 mb-4">
            No se pudo conectar con tu cuenta de Mercado Libre. Por favor, verifica tus
            credenciales e inténtalo de nuevo.
          </p>

          <p className="text-slate-500 dark:text-slate-400 mb-4">
            Error: {error}
          </p>

          <div className="flex gap-3">
            <button
              onClick={connectAccount}
              className="flex-1 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand/90"
            >
              Reintentar Conexión
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Estado conectado - mostrar órdenes
  return (
    <div className="p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
      <h2 className="text-2xl font-black mb-6 text-slate-400 tracking-widest">
        Integración Mercado Libre
      </h2>

      <div className="flex items-center gap-3 mb-6">
        <Building2 className={`w-5 h-5 text-emerald-500`} />
        <span className="text-[9px] font-black uppercase text-emerald-400 tracking-widest">Conectado</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Órdenes Sincronizadas */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-4">
            Órdenes Sincronizadas
          </h3>

          {loading ? (
            <p className="text-slate-500 dark:text-slate-400">Cargando órdenes...</p>
          ) : list.length === 0 ? (
            <p className="text-slate-400">
              No hay órdenes sincronizadas
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-0 text-left">
                <thead className="bg-slate-50 dark:bg-slate-900 text-[8px] font-black uppercase text-slate-400 tracking-wider">
                  <tr>
                    <th className="p-3">ID Orden</th>
                    <th className="p-3">Cliente</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3">Fecha</th>
                    <th className="p-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((order: any) => (
                    <tr key={order.id} className="dark:text-white hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                      <td className="p-3 font-black tabular-nums text-slate-500">
                        {order.id?.substring(0, 8)}...
                      </td>
                      <td className="p-3">
                        <p className="text-slate-400">{order.buyer?.nickname || 'N/A'}</p>
                        {order.buyer?.email && (
                          <p className="text-[8px] text-slate-500">{order.buyer.email}</p>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`text-emerald-500 font-black tabular-nums`}>
                          {formatCurrency(order.total_amount, order.currency || 'ARS')}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`text-[8px] font-black ${order.status === 'paid' ? 'text-emerald-500' : 'text-slate-400'} uppercase tracking-wider`}>
                          {orderStatusBadge(order.status)}
                        </span>
                      </td>
                      <td className="p-3">
                        <p className="text-[8px] text-slate-400">
                          {new Date(order.purchase_date).toLocaleDateString('es-AR')}
                        </p>
                      </td>
                      <td className="p-3">
                        <button
                          className="text-brand text-[8px] font-black uppercase hover:underline"
                        >
                          Ver Detalle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex gap-2">
            <button
              onClick={syncOrders}
              className="flex-1 py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand/90"
            >
              Sincronizar Órdenes
            </button>
            <button
              onClick={() => setShowConnectForm(true)}
              className="py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Conectar Otra Vez
            </button>
          </div>
        </div>

        {/* Panel de Estado */}
        <div className="bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
          <h3 className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-4">
            Estado de Sincronización
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Última Sincronización</p>
              <p className="text-xl font-black tabular-nums">
                {sync.last_sync ? new Date(sync.last_sync).toLocaleString('es-AR') : 'Nunca'}
              </p>
            </div>
            <div>
              <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Total Órdenes</p>
              <p className="text-2xl font-black tabular-nums text-emerald-600">
                {sync.total_orders}
              </p>
            </div>
            <div>
              <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Nuevas</p>
              <p className="text-xl font-black tabular-nums text-red-500">
                {sync.new_orders}
              </p>
            </div>
            <div>
              <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest">Estado</p>
              <p className={`text-xl font-black ${sync.error ? 'text-red-500' : 'text-emerald-500'}`}>
                {sync.error || 'OK'}
              </p>
            </div>
          </div>

          {sync.error && (
            <p className="mt-3 text-[8px] text-red-500 dark:text-red-400">
              {sync.error}
            </p>
          )}
        </div>
      </div>

      {showConnectForm && (
        <div className="modal overlay-center">
          <div className="modal-content max-w-lg">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">
              Conectar Cuenta Mercado Libre
            </h3>

            <p className="text-slate-500 dark:text-slate-400 mb-6">
              Ingresa el código de autorización que recibió después de permitir el acceso.
            </p>

            <div className="mb-4">
              <label htmlFor="auth-code" className="block text-[9px] font-black uppercase text-slate-500 tracking-widest mb-2">
                Código de Autorización
              </label>
              <input
                id="auth-code"
                type="text"
                placeholder="Ingresa el código aquí..."
                className="w-full py-3 px-4 rounded-xl text-slate-900 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-brand focus:border-brand transition-colors"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowConnectForm(false)}
                className="flex-1 py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  const code = (document.getElementById('auth-code') as HTMLInputElement).value;
                  if (code.trim()) {
                    await handleConnect(code);
                  }
                }}
                className="flex-1 py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-colors bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand/90"
              >
                Conectar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};