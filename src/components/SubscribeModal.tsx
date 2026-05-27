import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Lock, Loader2, Check, ShieldCheck, Banknote, Smartphone, Globe, ChevronRight } from 'lucide-react';

const PLANS = [
  {
    key: 'STARTER', name: 'Starter', monthly: 29, yearly: 24,
    features: ['1 Profesional', 'Agenda inteligente', 'Historial clínico digital', 'Facturación básica', 'Dashboard básico'],
    popular: false,
  },
  {
    key: 'PRO', name: 'Pro', monthly: 59, yearly: 49,
    features: ['5 Profesionales', 'IA generativa', 'WhatsApp Automation', 'Firma digital', 'Gestión inventario', 'Campañas email'],
    popular: true,
  },
  {
    key: 'PREMIUM', name: 'Premium', monthly: 89, yearly: 75,
    features: ['Profesionales ilimitados', 'Portal paciente', 'Análisis avanzado', 'Soporte 24/7'],
    popular: false,
  },
];

const PAYMENT_METHODS = [
  { id: 'card', label: 'Tarjeta (Visa/Mastercard)', icon: CreditCard },
  { id: 'paypal', label: 'PayPal', icon: Globe },
  { id: 'bizum', label: 'Bizum', icon: Smartphone },
  { id: 'sepa_debit', label: 'Cuenta bancaria (SEPA)', icon: Banknote },
];

interface SubscribeModalProps {
  open: boolean;
  onClose: () => void;
  message?: string;
}

export default function SubscribeModal({ open, onClose, message }: SubscribeModalProps) {
  const navigate = useNavigate();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [step, setStep] = useState<'plans' | 'payment'>('plans');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [billingForm, setBillingForm] = useState({ name: '', email: '' });

  if (!open) return null;

  const selectedPlanData = PLANS.find(p => p.key === selectedPlan);
  const price = selectedPlanData
    ? (billing === 'yearly' ? selectedPlanData.yearly : selectedPlanData.monthly)
    : 0;

  const handleSelectPlan = (key: string) => {
    setSelectedPlan(key);
    setStep('payment');
    const userInfo = JSON.parse(localStorage.getItem('user_info') || '{}');
    setBillingForm({ name: userInfo.name || '', email: userInfo.email || '' });
  };

  const handlePay = async () => {
    if (!selectedPlan) return;
    setLoading(true);
    setError('');

    try {
      const tenantId = localStorage.getItem('active_tenant_id');
      if (!tenantId) {
        navigate(`/demo?plan=${selectedPlan}&interval=${billing === 'yearly' ? 'year' : 'month'}`);
        return;
      }

      const interval = billing === 'yearly' ? 'year' : 'month';

      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': tenantId,
        },
        body: JSON.stringify({ planKey: selectedPlan, interval, paymentMethod }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al iniciar pago');

      if (data.url && !data.portal) {
        window.location.href = data.url;
      } else if (data.portal && data.url) {
        window.location.href = data.url;
      } else {
        onClose();
        navigate('/dashboard?purchase=success');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => step === 'plans' && onClose()}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {step === 'plans' ? (
          <div className="p-8">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-7 h-7 text-amber-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">
                {message || 'Tu prueba ha terminado'}
              </h2>
              <p className="text-gray-500 mt-1">
                {message ? 'Selecciona un plan para continuar usando Nexora' : 'Elige el plan perfecto para tu clínica'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 bg-gray-100 rounded-xl p-1 mb-6 w-fit mx-auto">
              <button
                onClick={() => setBilling('monthly')}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${billing === 'monthly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Mensual
              </button>
              <button
                onClick={() => setBilling('yearly')}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${billing === 'yearly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Anual <span className="text-emerald-600 text-xs ml-1 font-normal">-20%</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PLANS.map(plan => (
                <button
                  key={plan.key}
                  onClick={() => handleSelectPlan(plan.key)}
                  className={`relative text-left p-5 rounded-xl border-2 transition-all hover:shadow-md ${
                    selectedPlan === plan.key
                      ? 'border-[#008477] bg-[#008477]/5'
                      : plan.popular
                        ? 'border-[#5469d4] bg-[#5469d4]/5'
                        : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 bg-[#5469d4] text-white text-[10px] font-bold rounded-full">
                      MÁS POPULAR
                    </span>
                  )}
                  <div className="font-bold text-gray-900 text-lg">{plan.name}</div>
                  <div className="mt-2">
                    <span className="text-2xl font-bold text-gray-900">{billing === 'yearly' ? plan.yearly : plan.monthly}€</span>
                    <span className="text-sm text-gray-400 ml-1">/{billing === 'yearly' ? 'mes' : 'mes'}</span>
                  </div>
                  {billing === 'yearly' && (
                    <div className="text-xs text-emerald-600 font-medium">
                      {plan.yearly * 12}€ facturados al año
                    </div>
                  )}
                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Check className="w-3 h-3 text-emerald-500 shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 w-full py-2 rounded-lg bg-[#008477] text-white text-sm font-bold text-center hover:bg-[#007066] transition-colors">
                    {selectedPlan === plan.key ? 'Seleccionado' : 'Contratar'}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-gray-400">
              <ShieldCheck className="w-3.5 h-3.5" /> Pago seguro vía Stripe · Cancela cuando quieras
            </div>
          </div>
        ) : (
          <div className="p-8">
            <button
              onClick={() => { setStep('plans'); setError(''); }}
              className="text-sm text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1"
            >
              <ChevronRight className="w-4 h-4 rotate-180" /> Volver a planes
            </button>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Finalizar contratación</h2>
              <p className="text-gray-500 mt-1">Completa los datos y elige tu método de pago</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-center justify-between">
              <div>
                <div className="font-semibold text-gray-900">{selectedPlanData?.name}</div>
                <div className="text-sm text-gray-500">Plan {billing === 'yearly' ? 'anual' : 'mensual'}</div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-gray-900">{price}€</div>
                <div className="text-xs text-gray-400">/{billing === 'yearly' ? 'mes' : 'mes'}</div>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre completo</label>
                <input
                  type="text" value={billingForm.name}
                  onChange={e => setBillingForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008477] text-sm"
                  placeholder="Tu nombre"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Correo electrónico</label>
                <input
                  type="email" value={billingForm.email}
                  onChange={e => setBillingForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#008477] text-sm"
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">Método de pago</label>
              <div className="space-y-2">
                {PAYMENT_METHODS.map(method => (
                  <button
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all ${
                      paymentMethod === method.id
                        ? 'border-[#008477] bg-[#008477]/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      paymentMethod === method.id ? 'bg-[#008477] text-white' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <method.icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-medium text-gray-900">{method.label}</span>
                    {paymentMethod === method.id && (
                      <Check className="w-4 h-4 text-[#008477] ml-auto" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm font-medium border border-red-100">{error}</div>
            )}

            <button
              onClick={handlePay}
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#008477] text-white font-bold text-base hover:bg-[#007066] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Procesando...</>
              ) : (
                <><Lock className="w-4 h-4" /> Pago Seguro — {price}€/{billing === 'yearly' ? 'mes' : 'mes'}</>
              )}
            </button>

            <p className="text-center text-xs text-gray-400 mt-3 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Pago seguro vía Stripe. Tus datos están protegidos.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
