import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, CheckCircle, CreditCard, Lock } from 'lucide-react';
import { api, setTokens } from '../../services/httpClient';

const CLINIC_TYPES = [
  { value: 'Fisioterapia', label: 'Fisioterapia', desc: 'Nexora Fisioterapia' },
  { value: 'Odontología', label: 'Odontología / Dental', desc: 'Nexora Dental' },
  { value: 'Nutrición', label: 'Nutrición / Dietética', desc: 'Nexora Nutrición' },
  { value: 'Psicología', label: 'Psicología', desc: 'Nexora Psicología' },
  { value: 'Estética', label: 'Medicina Estética', desc: 'Nexora Estética' },
  { value: 'Medicina General', label: 'Medicina General', desc: 'Nexora Clinical' },
];

interface DemoFormProps {
  onSuccess: () => void;
  initialData?: Record<string, string>;
}

const SPECIALTY_TO_CLINIC_TYPE: Record<string, string> = {
  dental: 'Odontología',
  fisioterapia: 'Fisioterapia',
  nutricion: 'Nutrición',
  psicologos: 'Psicología',
  estetica: 'Estética',
  general: 'Medicina General',
};

const PLAN_LABELS: Record<string, string> = {
  STARTER: 'Starter',
  PRO: 'Pro',
  PREMIUM: 'Premium',
};

const PLAN_PRICES: Record<string, { monthly: number; yearly: number }> = {
  STARTER: { monthly: 29, yearly: 24 },
  PRO: { monthly: 59, yearly: 49 },
  PREMIUM: { monthly: 89, yearly: 75 },
};

export default function DemoForm({ onSuccess, initialData = {} }: DemoFormProps) {
  const navigate = useNavigate();
  const isQuote = initialData.type === 'quote' || (initialData.type !== 'trial' && Boolean(initialData.plan));
  const plan = (initialData.plan || '').toUpperCase();
  const intervalParam = initialData.interval || 'month';
  const isAnnual = intervalParam === 'year';
  const planLabel = PLAN_LABELS[plan] || '';
  const planPrice = PLAN_PRICES[plan];
  const price = planPrice ? (isAnnual ? planPrice.yearly : planPrice.monthly) : 0;

  const [step, setStep] = useState<'form' | 'success'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationSent, setVerificationSent] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    clinicType: CLINIC_TYPES.some(type => type.value === initialData.specialty)
      ? initialData.specialty!
      : SPECIALTY_TO_CLINIC_TYPE[initialData.specialty || ''] || 'Fisioterapia',
    clinicName: '',
    password: '',
    acceptTerms: false,
    acceptPrivacy: false,
  });

  const handleChange = (field: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isQuote) {
        if (!formData.acceptPrivacy) {
          setError('Debes aceptar la política de privacidad para enviar la solicitud.');
          return;
        }
        const response = await fetch('/api/public/demo-request', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            clinicType: formData.clinicType,
            clinicName: formData.clinicName,
            ...(plan ? { plan } : {}),
            ...(plan ? { interval: intervalParam } : {}),
            acceptPrivacy: true,
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'No se pudo enviar la solicitud.');
        setStep('success');
        return;
      }

      if (!formData.acceptTerms) {
        setError('Debes aceptar los términos y condiciones');
        return;
      }

      const data = await api.post<{
        accessToken: string; user: unknown; tenant: { id: string; name: string };
        emailVerificationSent?: boolean;
      }>('/api/auth/demo-register', formData);
      if (!data) throw new Error('No se pudo completar el registro.');
      setVerificationSent(data.emailVerificationSent !== false);

      const accessToken = data.accessToken;
      const tenantId = data.tenant?.id;
      if (!accessToken || !tenantId) throw new Error('Error al crear la cuenta');
      setTokens(accessToken);
      localStorage.setItem('user_info', JSON.stringify(data.user));
      localStorage.setItem('active_tenant_id', tenantId);
      localStorage.setItem('clinic-name', data.tenant.name);

      setStep('success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'success') {
    return (
      <div className="p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="mt-6 text-2xl font-bold text-gray-900">
          {isQuote ? '¡Solicitud enviada!' : '¡Registro completado!'}
        </h2>
        <p className="mt-2 text-gray-500">
          {isQuote
            ? 'Hemos recibido tu solicitud. Revisaremos la información y te contactaremos para concretar una demostración y el alcance del servicio.'
            : verificationSent
              ? 'Tu clínica de prueba se ha creado. Revisa tu correo y confirma tu dirección para completar la activación.'
              : 'Tu clínica se ha creado, pero no se pudo enviar el correo de verificación. Contacta con el administrador de Nexora antes de intentar registrarte de nuevo.'}
        </p>
        <button
          onClick={() => {
            onSuccess();
            if (!isQuote) navigate(verificationSent ? '/login' : '/');
          }}
          className="mt-8 bg-[#008477] text-white px-8 py-3 rounded-xl font-bold hover:bg-[#007066] transition-colors"
        >
          {isQuote || !verificationSent ? 'Cerrar' : 'Ir al inicio de sesión'}
        </button>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          {isQuote
            ? 'Solicita tu presupuesto'
            : plan
              ? `Contratar ${planLabel}`
              : 'Prueba Nexora gratis 14 días'}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {isQuote
            ? 'Te contactaremos para revisar las necesidades de tu centro.'
            : plan
              ? 'Empieza con la prueba de 14 días. Podrás contratar el plan desde tu cuenta.'
              : 'Sin compromiso. Sin tarjeta.'}
        </p>
        {plan && (
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#008477]/10 text-[#008477] text-sm font-medium">
            <CreditCard className="w-4 h-4" />
            {planLabel} · Precio de referencia: {price}€/{isAnnual ? 'mes (equivalente anual)' : 'mes'}
            {isAnnual && <span className="text-xs opacity-75">(facturado anualmente)</span>}
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm font-medium border border-red-100">
          {error}
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="demo-name" className="block text-sm font-bold text-gray-700">
            Nombre completo <span className="text-red-500">*</span>
          </label>
          <input
            id="demo-name" autoComplete="name" type="text" required value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-[#008477] focus:border-[#008477] sm:text-sm font-medium"
            placeholder="Dr. García" minLength={2} maxLength={100}
          />
        </div>

        <div>
          <label htmlFor="demo-email" className="block text-sm font-bold text-gray-700">
            Correo electrónico <span className="text-red-500">*</span>
          </label>
          <input
            id="demo-email" autoComplete="email" type="email" required value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-[#008477] focus:border-[#008477] sm:text-sm font-medium"
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label htmlFor="demo-phone" className="block text-sm font-bold text-gray-700">
            Teléfono <span className="text-red-500">*</span>
          </label>
          <input
            id="demo-phone" autoComplete="tel" type="tel" required value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-[#008477] focus:border-[#008477] sm:text-sm font-medium"
            placeholder="+34 600 000 000"
          />
        </div>

        <div>
          <label htmlFor="demo-type" className="block text-sm font-bold text-gray-700">
            Tipo de clínica <span className="text-red-500">*</span>
          </label>
          <select
            id="demo-type" required value={formData.clinicType}
            onChange={(e) => handleChange('clinicType', e.target.value)}
            className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-[#008477] focus:border-[#008477] sm:text-sm font-medium bg-white"
          >
            {CLINIC_TYPES.map((ct) => (
              <option key={ct.value} value={ct.value}>{ct.label} — {ct.desc}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="demo-clinic" className="block text-sm font-bold text-gray-700">
            Nombre de tu clínica <span className="text-red-500">*</span>
          </label>
          <input
            id="demo-clinic" autoComplete="organization" type="text" required value={formData.clinicName}
            onChange={(e) => handleChange('clinicName', e.target.value)}
            className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-[#008477] focus:border-[#008477] sm:text-sm font-medium"
            placeholder="Ej. Clínica Fisioterapia Salud" minLength={2} maxLength={200}
          />
        </div>

        {!isQuote && (
          <div>
            <label htmlFor="demo-password" className="block text-sm font-bold text-gray-700">
              Contraseña <span className="text-red-500">*</span>
            </label>
            <input
              id="demo-password" type="password" required minLength={8} value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              className="mt-1 block w-full px-3 py-2.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-[#008477] focus:border-[#008477] sm:text-sm font-medium"
              placeholder="Mínimo 8 caracteres"
            />
          </div>
        )}

        {isQuote ? (
          <div className="flex items-start gap-2">
            <input
              type="checkbox" id="acceptPrivacy" required
              checked={formData.acceptPrivacy}
              onChange={(e) => handleChange('acceptPrivacy', e.target.checked)}
              className="mt-1 h-4 w-4 text-[#008477] border-gray-300 rounded focus:ring-[#008477]"
            />
            <label htmlFor="acceptPrivacy" className="text-xs text-gray-500">
              He leído la <Link to="/privacidad" target="_blank" className="text-[#008477] hover:underline">política de privacidad</Link> y autorizo a Nexora a utilizar estos datos para responder a esta solicitud.
            </label>
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <input
              type="checkbox" id="acceptTerms" required
              checked={formData.acceptTerms}
              onChange={(e) => handleChange('acceptTerms', e.target.checked)}
              className="mt-1 h-4 w-4 text-[#008477] border-gray-300 rounded focus:ring-[#008477]"
            />
            <label htmlFor="acceptTerms" className="text-xs text-gray-500">
              Acepto los{' '}
              <Link to="/terminos" target="_blank" className="text-[#008477] hover:underline">términos y condiciones</Link>
              {' '}y la{' '}
              <Link to="/privacidad" target="_blank" className="text-[#008477] hover:underline">política de privacidad</Link>
              . Autorizo el tratamiento de mis datos para la gestión de la cuenta.
            </label>
          </div>
        )}

        <button
          type="submit" disabled={loading}
          className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-black text-white bg-[#008477] hover:bg-[#007066] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#008477] disabled:opacity-70 transition-colors"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isQuote ? (
            'Enviar solicitud'
          ) : (
            'Empezar prueba gratis'
          )}
        </button>

        {!isQuote && <p className="text-center text-xs text-gray-400 flex items-center justify-center gap-1">
          <Lock className="w-3 h-3" />
          Registro de prueba. No se realiza ningún cargo al crear la cuenta.
        </p>}

        <div className="text-center pt-2 border-t border-gray-100">
          <span className="text-sm text-gray-500">¿Ya tienes cuenta? </span>
          <Link to="/login" className="text-sm font-bold text-[#008477] hover:text-[#007066]">Inicia sesión</Link>
        </div>
      </form>
    </div>
  );
}
