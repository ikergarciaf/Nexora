import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { api, ApiError } from '../services/httpClient';
import { NexoraLogo } from '../components/NexoraLogo';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMsg('Token inválido o expirado');
      return;
    }

    api.get('/api/auth/verify-email?token=' + encodeURIComponent(token))
      .then(() => setStatus('success'))
      .catch((err: ApiError) => {
        setStatus('error');
        setErrorMsg(err.message || 'Token inválido o expirado');
      });
  }, [token]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <NexoraLogo size={48} />
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-slate-900">
          Verificación de email
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500">
          Confirmando tu dirección de correo electrónico
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-lg sm:rounded-xl sm:px-10 border border-slate-200">
          {status === 'loading' && (
            <div className="text-center py-8">
              <Loader2 className="w-12 h-12 text-[#008477] animate-spin mx-auto mb-4" />
              <p className="text-sm text-slate-500">Verificando tu email...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center py-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                ¡Email verificado con éxito!
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                Tu cuenta ha sido verificada correctamente.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#008477] text-white rounded-xl font-medium hover:bg-[#007066] transition-colors"
              >
                Iniciar sesión
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center py-4">
              <XCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {errorMsg}
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                El enlace de verificación no es válido o ha expirado. Vuelve al inicio de sesión o contacta con soporte para solicitar ayuda.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-2.5 border border-[#008477] text-[#008477] rounded-xl font-medium hover:bg-[#008477] hover:text-white transition-colors"
              >
                Volver al inicio de sesión
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
