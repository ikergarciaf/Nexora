import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import LegalNoticePage from '../../pages/LegalNoticePage';
import PrivacyPage from '../../pages/PrivacyPage';
import TermsPage from '../../pages/TermsPage';
import CookiesPage from '../../pages/CookiesPage';
import CookieConsent from '../../components/CookieConsent';

vi.mock('../../components/FrontendNavbar', () => ({ FrontendNavbar: () => null }));

describe('Documentos legales provisionales', () => {
  it.each([
    [LegalNoticePage, 'Aviso legal'],
    [PrivacyPage, 'Información de privacidad'],
    [TermsPage, 'Condiciones del servicio'],
    [CookiesPage, 'Cookies y almacenamiento local'],
  ] as const)('muestra %s como borrador y enlaza los documentos', (Page, title) => {
    render(<MemoryRouter><Page /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.getByText('Borrador pendiente de aprobación')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Aviso legal' })).toHaveAttribute('href', '/aviso-legal');
  });

  it('permite cerrar la información de almacenamiento', () => {
    localStorage.removeItem('nexora_cookie_consent');
    render(<MemoryRouter><CookieConsent /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    expect(localStorage.getItem('nexora_cookie_consent')).toBe('accepted');
    expect(screen.queryByRole('button', { name: 'Entendido' })).not.toBeInTheDocument();
    localStorage.removeItem('nexora_cookie_consent');
  });
});
