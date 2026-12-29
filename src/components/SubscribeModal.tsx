import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Lock, Loader2, Check, ChevronRight } from 'lucide-react';
import { apiFetch, apiHeaders } from '../services/httpClient';

const PLANS = [
  {
    key: 'STARTER', name: 'Starter', monthly: 29, yearly: 24,
    features: ['Agenda y gestión de citas', 'Datos administrativos de pacientes', 'Configuración básica del centro', 'Panel de actividad', 'Acceso desde navegador'],
    popular: false,
  },
  {
    key: 'PRO', name: 'Pro', monthly: 59, yearly: 49,
    features: ['Todo lo incluido en Starter', 'Gestión de equipo y permisos', 'Herramientas de seguimiento administrativo', 'Solicitudes online con revisión manual', 'Acompañamiento de puesta en marcha'],
    popular: true,
  },
  {
    key: 'PREMIUM', name: 'Premium', monthly: 89, yearly: 75,
    features: ['Todo lo incluido en Pro', 'Configuración ampliada bajo propuesta', 'Web de clínica bajo proyecto', 'Configuración asistida', 'Alcance y soporte definidos en propuesta'],
    popular: false,
  },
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const selectedPlanData = PLANS.find(plan => plan.key === selectedPlan);
  const referencePrice = selectedPlanData
    ? (billing === 'yearly' ? selectedPlanData.yearly : selectedPlanData.monthly)
    : 0;

  const handleSelectPlan = (key: string) => {
    setSelectedPlan(key);
    setError('');
    setStep('payment');
  };

  const handlePay = async () => {
    if (!selectedPlan) return;
    const tenantId = localStorage.getItem('active_tenant_id');
    if (!tenantId) {
      navigate(`/demo?plan=${selectedPlan}&interval=${billing === 'yearly' ? 'year' : 'month'}`);
      onClose();
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await apiFetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...apiHeaders() },
        body: JSON.stringify({
          planKey: selectedPlan,
          interval: billing === 'yearly' ? 'year' : 'month',
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo iniciar el proceso de pago.');
      if (typeof data.url !== 'string' || !data.url) {
        throw new Error('La pasarela no ha devuelto un enlace de pago válido.');
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de conexión al procesar el pago.');
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    if (loading) return;
    setError('');
    setSelectedPlan(null);
    setStep('plans');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={close}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
        onClick={event => event.stopPropagation()}
      >
        {step === 'plans' ? (
          <div className="p-8">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-7 h-7 text-amber-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">
                {message || 'Tu periodo de prueba ha terminado'}
              </h2>
              <p className="text-gray-500 mt-1">
                Selecciona un plan para consultar las condiciones de continuidad de tu clínica.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 bg-gray-100 rounded-xl p-1 mb-6 w-fit mx-auto">
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${billing === 'monthly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Mensual
              </button>
              <button
                type="button"
                onClick={() => setBilling('yearly')}
                className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${billing === 'yearly' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Anual
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PLANS.map(plan => (
                <button
                  type="button"
                  key={plan.key}
                  onClick={() => handleSelectPlan(plan.key)}
                  className={`relative text-left p-5 rounded-xl border-2 transition-all hover:shadow-md ${plan.popular ? 'border-[#5469d4] bg-[#5469d4]/5' : 'border-gray-200 hover:border-gray-300'}`}
                >
                  {plan.popular && (
                    <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 bg-[#5469d4] text-white text-[10px] font-bold rounded-full">
                      MÁS POPULAR
                    </span>
                  )}
                  <div className="font-bold text-gray-900 text-lg">{plan.name}</div>
                  <div className="mt-2">
                    <span className="text-2xl font-bold text-gray-900">{billing === 'yearly' ? plan.yearly : plan.monthly}€</span>
                    <span className="text-sm text-gray-400 ml-1">/mes</span>
                  </div>
                  {billing === 'yearly' && (
                    <div className="text-xs text-gray-500 font-medium">
                      {plan.yearly * 12}€ al año · referencia
                    </div>
                  )}
                  <ul className="mt-3 space-y-1.5">
                    {plan.features.map(feature => (
                      <li key={feature} className="flex items-start gap-1.5 text-xs text-gray-500">
                        <Check className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" /> {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 w-full py-2 rounded-lg bg-[#008477] text-white text-sm font-bold text-center hover:bg-[#007066] transition-colors">
                    Seleccionar plan
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-5 text-center text-xs text-gray-400">
              Los importes son orientativos. El precio definitivo y las condiciones se mostrarán antes de confirmar el pago.
            </p>
          </div>
        ) : (
          <div className="p-8">
            <button
              type="button"
              onClick={() => { setStep('plans'); setError(''); }}
              disabled={loading}
              className="text-sm text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1 disabled:opacity-50"
            >
              <ChevronRight className="w-4 h-4 rotate-180" /> Volver a planes
            </button>

            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Continuar con Stripe</h2>
              <p className="text-gray-500 mt-1">Revisa la selección. No se realizará ningún cargo hasta que confirmes en la pasarela.</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-center justify-between">
              <div>
                <div className="font-semibold text-gray-900">{selectedPlanData?.name}</div>
                <div className="text-sm text-gray-500">Modalidad {billing === 'yearly' ? 'anual' : 'mensual'}</div>
                <div className="text-xs text-gray-400 mt-1">Importe orientativo, sujeto al precio configurado en Stripe.</div>
              </div>
              <div className="text-right">
                <div className="text-xl font-bold text-gray-900">{referencePrice}€</div>
                <div className="text-xs text-gray-400">/mes</div>
              </div>
            </div>

            {error && (
              <div role="alert" className="mb-4 bg-amber-50 text-amber-800 p-3 rounded-lg text-sm border border-amber-200">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handlePay}
              disabled={loading || !selectedPlan}
              className="w-full py-3.5 rounded-xl bg-[#008477] text-white font-bold text-base hover:bg-[#007066] transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Preparando pago...</>
              ) : (
                <><CreditCard className="w-4 h-4" /> Continuar al pago seguro</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
