import { lazy, Suspense, Component, ReactNode, ErrorInfo, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { Loader2, RefreshCw, AlertTriangle } from 'lucide-react';
import CookieConsent from './components/CookieConsent';
import { ModalProvider } from './components/ModalContext';
import SubscribeModal from './components/SubscribeModal';
import { api } from './services/httpClient';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const SpecialtyLanding = lazy(() => import('./pages/SpecialtyLanding'));
const TenantSelector = lazy(() => import('./pages/TenantSelector'));
const WhatsAppDemo = lazy(() => import('./pages/WhatsAppDemo'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ClinicWebsite = lazy(() => import('./pages/ClinicWebsite'));
const PublicBooking = lazy(() => import('./pages/PublicBooking'));
const PatientPortal = lazy(() => import('./pages/PatientPortal'));
const DemoRegisterPage = lazy(() => import('./pages/DemoRegisterPage'));
const TrialPage = lazy(() => import('./pages/TrialPage'));
const InteractiveDemo = lazy(() => import('./pages/InteractiveDemo'));
const SubscriptionPage = lazy(() => import('./pages/SubscriptionPage'));
const ContractPage = lazy(() => import('./pages/ContractPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const CookiesPage = lazy(() => import('./pages/CookiesPage'));
const LegalNoticePage = lazy(() => import('./pages/LegalNoticePage'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white" role="status" aria-label="Cargando">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#008477]" />
        <span className="text-sm text-slate-500">Cargando...</span>
      </div>
    </div>
  );
}

function AuthGuard() {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'unauthorized'>('checking');

  useEffect(() => {
    api.get('/api/auth/me')
      .then(() => setStatus('authenticated'))
      .catch(() => setStatus('unauthorized'));
  }, []);

  if (status === 'checking') return <PageLoader />;
  if (status === 'unauthorized') return <Navigate to="/login" replace />;
  return <Outlet />;
}

function GuestGuard() {
  const [status, setStatus] = useState<'checking' | 'authenticated' | 'unauthorized'>('checking');

  useEffect(() => {
    api.get('/api/auth/me')
      .then(() => setStatus('authenticated'))
      .catch(() => setStatus('unauthorized'));
  }, []);

  if (status === 'checking') return <PageLoader />;
  if (status === 'authenticated') return <Navigate to="/tenants" replace />;
  return <Outlet />;
}

function AuthListener() {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const handler = () => {
      if (location.pathname !== '/login') {
        navigate('/login', { replace: true });
      }
    };
    window.addEventListener('auth:unauthorized', handler);
    return () => window.removeEventListener('auth:unauthorized', handler);
  }, [navigate, location.pathname]);
  return null;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ErrorBoundary] Uncaught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white p-8">
          <div className="text-center max-w-md">
            <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Algo salió mal</h1>
            <p className="text-slate-500 mb-6">
              Ha ocurrido un error inesperado. Por favor, recarga la página.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-lg font-medium hover:bg-[#008477] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Recargar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function SubscriptionGuard() {
  const [showSubscribe, setShowSubscribe] = useState(false);
  const [subscribeMessage, setSubscribeMessage] = useState('');

  useEffect(() => {
    const handler = (e: CustomEvent) => {
      setSubscribeMessage(e.detail?.error || '');
      setShowSubscribe(true);
    };
    window.addEventListener('subscription:required', handler as EventListener);
    return () => window.removeEventListener('subscription:required', handler as EventListener);
  }, []);

  return <SubscribeModal open={showSubscribe} onClose={() => setShowSubscribe(false)} message={subscribeMessage} />;
}

export default function App() {
  const routerContent = (
    <BrowserRouter>
      <AuthListener />
      <SubscriptionGuard />
        <ModalProvider>
          <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[300] focus:px-4 focus:py-2 focus:bg-white focus:text-blue-700 focus:rounded-lg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            Saltar al contenido principal
          </a>
          <div id="main-content" tabIndex={-1}>
          <Suspense fallback={<PageLoader />}>
            <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/soluciones/:specialty" element={<SpecialtyLanding />} />
            <Route path="/whatsapp-demo" element={<WhatsAppDemo />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/clinica/:slug" element={<ClinicWebsite />} />
            <Route path="/book/:slug" element={<PublicBooking />} />
            <Route path="/portal/:slug/:patientId" element={<PatientPortal />} />
            <Route path="/demo" element={<DemoRegisterPage />} />
            <Route path="/prueba" element={<TrialPage />} />
            <Route path="/explorar" element={<InteractiveDemo />} />
            <Route path="/suscripcion" element={<SubscriptionPage />} />
            <Route path="/contratar/:specialty" element={<ContractPage />} />
            <Route path="/privacidad" element={<PrivacyPage />} />
            <Route path="/terminos" element={<TermsPage />} />
            <Route path="/cookies" element={<CookiesPage />} />
            <Route path="/aviso-legal" element={<LegalNoticePage />} />

            <Route element={<GuestGuard />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
            </Route>

            <Route element={<AuthGuard />}>
              <Route path="/tenants" element={<TenantSelector />} />
              <Route path="/dashboard/*" element={<Dashboard />} />
              <Route path="/admin/*" element={<AdminPanel />} />
              <Route path="/billing" element={<Navigate to="/dashboard" replace />} />
            </Route>

            <Route
              path="*"
              element={
                <div className="min-h-screen flex items-center justify-center bg-white">
                  <div className="text-center">
                    <h1 className="text-6xl font-bold text-slate-200 mb-4">404</h1>
                    <p className="text-slate-500 mb-6">Página no encontrada</p>
                    <a
                      href="/"
                      className="inline-flex items-center gap-2 text-[#008477] font-medium hover:underline"
                    >
                      Volver al inicio
                    </a>
                  </div>
                </div>
              }
            />
          </Routes>
        </Suspense>
        </div>
        <CookieConsent />
      </ModalProvider>
    </BrowserRouter>
  );

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const content = googleClientId ? (
    <GoogleOAuthProvider clientId={googleClientId}>
      {routerContent}
    </GoogleOAuthProvider>
  ) : routerContent;

  return (
    <ErrorBoundary>
      {content}
    </ErrorBoundary>
  );
}
