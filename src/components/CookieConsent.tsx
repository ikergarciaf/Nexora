import { useState, useEffect, memo } from 'react';
import { Link } from 'react-router-dom';

const COOKIE_CONSENT_KEY = 'nexora_cookie_consent';

const CookieConsent = memo(function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) setVisible(true);
  }, []);

  const accept = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-[200] p-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-2xl ring-1 ring-slate-200 p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <p className="text-[13px] text-slate-600 flex-1 leading-relaxed">
          Nexora utiliza almacenamiento necesario para la sesión y las preferencias. Consulta la{' '}
          <Link to="/cookies" className="font-semibold text-teal-700 underline">información sobre cookies</Link>.
        </p>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={accept}
            className="px-4 h-9 text-[13px] font-medium text-white rounded-lg bg-slate-900 hover:bg-[#008477] transition-colors"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
});

export default CookieConsent;
