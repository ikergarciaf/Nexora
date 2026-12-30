import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, getToken } from '../services/httpClient';
import { FrontendNavbar } from '../components/FrontendNavbar';
import { PlanSummary } from '../components/PlanSummary';
import { COMMERCIAL_PLAN_KEYS } from '../../shared/commercialPlans';

type Interval = 'month' | 'year';
type Price = { amount: number; currency: string };
type Plan = { key: string; name: string; features: string[]; prices: Record<Interval, Price | null> };
type Clinic = { id: string; name: string; subscriptionStatus?: string };
type Subscription = { subscriptionStatus: string; subscriptionPlan: string; trialEndsAt: string | null };

function formatPrice(price: Price) {
  const formatter = new Intl.NumberFormat('es-ES', { style: 'currency', currency: price.currency });
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(price.amount / 10 ** digits);
}

export default function SubscriptionPage() {
  const [params] = useSearchParams();
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [clinicId, setClinicId] = useState('');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plan, setPlan] = useState(params.get('plan') || 'STARTER');
  const [interval, setInterval] = useState<Interval>(params.get('interval') === 'year' ? 'year' : 'month');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const loggedIn = Boolean(getToken());

  useEffect(() => {
    if (!loggedIn) { setLoading(false); return; }
    let active = true;
    api.get<Clinic[]>('/api/auth/tenants').then(data => {
      if (!active) return;
      const list = data || [];
      setClinics(list);
      const current = localStorage.getItem('active_tenant_id');
      setClinicId(list.find(item => item.id === current)?.id || list[0]?.id || '');
      if (!list.length) setLoading(false);
    }).catch(err => {
      if (active) { setError(err instanceof Error ? err.message : 'No se pudieron cargar las clínicas.'); setLoading(false); }
    });
    return () => { active = false; };
  }, [loggedIn]);

  useEffect(() => {
    if (!clinicId) return;
    let active = true;
    setLoading(true);
    setError('');
    setSubscription(null);
    setEnabled(false);
    localStorage.setItem('active_tenant_id', clinicId);
    Promise.all([
      api.get<{ checkoutEnabled: boolean; plans: Plan[] }>('/api/billing/plans'),
      api.get<Subscription>('/api/billing/subscription'),
    ]).then(([catalog, current]) => {
      if (!active) return;
      if (!catalog || !current) throw new Error('No se pudo consultar la suscripción.');
      setPlans(catalog.plans);
      setEnabled(catalog.checkoutEnabled);
      setSubscription(current);
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : 'No se pudo cargar la contratación.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [clinicId, refresh]);

  const selected = plans.find(item => item.key === plan);
  const commercialPlan = COMMERCIAL_PLAN_KEYS.find(key => key === plan);
  const price = selected?.prices[interval];
  const startCheckout = async () => {
    if (!clinicId || !enabled || !price) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.post<{ url: string }>('/api/billing/checkout', { planKey: plan, interval });
      if (!result?.url) throw new Error('No se recibió el enlace de pago.');
      window.location.assign(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar la contratación.');
      setBusy(false);
    }
  };
  const openPortal = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await api.post<{ url: string }>('/api/billing/portal', {});
      if (!result?.url) throw new Error('No se recibió el enlace del portal.');
      window.location.assign(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir el portal.');
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <FrontendNavbar />
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-28">
        <p className="text-sm font-semibold text-teal-700">Suscripción de clínica</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Contratar Nexora</h1>
        <p className="mt-3 text-slate-600">Selecciona la clínica y revisa el plan antes de continuar al pago.</p>
        {!loggedIn ? <Link to="/login" state={{ subscriptionSelection: { plan, interval } }} className="mt-6 inline-block rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white">Iniciar sesión para continuar</Link> : (
          <div className="mt-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {loading ? <p role="status">Cargando contratación…</p> : clinics.length === 0 ? <p>No hay clínicas disponibles para esta cuenta.</p> : <>
              <label className="block text-sm font-semibold">Clínica
                <select value={clinicId} onChange={event => setClinicId(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3">
                  {clinics.map(clinic => <option key={clinic.id} value={clinic.id}>{clinic.name}</option>)}
                </select>
              </label>
              {subscription && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                Estado {subscription.subscriptionStatus === 'active' ? 'activo' : subscription.subscriptionStatus === 'trialing' ? 'de prueba' : subscription.subscriptionStatus}
                {subscription.trialEndsAt && subscription.subscriptionStatus === 'trialing' && ` · Fin de prueba ${new Date(subscription.trialEndsAt).toLocaleDateString('es-ES')}`}
              </p>}
              {params.get('purchase') === 'success' && <p role="status" className="text-sm text-teal-800">Has vuelto del proceso de pago. Actualiza el estado para consultar si la suscripción está confirmada.</p>}
              {params.get('purchase') === 'canceled' && <p role="status" className="text-sm text-slate-600">Has vuelto del pago. Puedes revisar tu selección.</p>}
              {!enabled && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">La contratación automática aún no está disponible en este entorno.</p>}
              {plans.length > 0 && <>
                <label className="block text-sm font-semibold">Plan
                  <select value={plan} onChange={event => setPlan(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 p-3">
                    {plans.map(item => <option key={item.key} value={item.key}>{item.name}</option>)}
                  </select>
                </label>
                <label className="block text-sm font-semibold">Periodo
                  <select value={interval} onChange={event => setInterval(event.target.value as Interval)} className="mt-2 w-full rounded-lg border border-slate-300 p-3">
                    <option value="month">Mensual</option><option value="year">Anual</option>
                  </select>
                </label>
                <p className="text-lg font-semibold">{price ? `${formatPrice(price)} / ${interval === 'month' ? 'mes' : 'año'}` : 'Precio no disponible'}</p>
                {commercialPlan && <PlanSummary plan={commercialPlan} />}
                {plan !== 'STARTER' && <p className="text-sm text-slate-600">Los servicios de acompañamiento o diseño web requieren acordar su alcance y entrega con Nexora.</p>}
                <p className="text-sm text-slate-600">Al confirmar el pago, la suscripción comienza de inmediato y se renueva según el periodo elegido. Revisa las condiciones en el proveedor de pago.</p>
                <button disabled={!enabled || !price || busy || subscription?.subscriptionStatus === 'active'} onClick={startCheckout} className="w-full rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white disabled:opacity-50">
                  {busy ? 'Abriendo pago…' : 'Continuar al pago'}
                </button>
              </>}
              {subscription?.subscriptionStatus === 'active' && <button disabled={busy} onClick={openPortal} className="w-full rounded-xl border border-teal-700 px-5 py-3 font-semibold text-teal-800">Gestionar suscripción</button>}
              <button onClick={() => setRefresh(value => value + 1)} className="text-sm font-semibold text-teal-700 underline">Actualizar estado</button>
            </>}
          </div>
        )}
      </main>
    </div>
  );
}
