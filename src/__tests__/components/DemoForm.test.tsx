import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DemoForm from '../../components/forms/DemoForm';

vi.mock('../../services/httpClient', () => ({ api: { post: vi.fn() }, setTokens: vi.fn() }));
afterEach(cleanup);

describe('Formulario de alta', () => {
  it('identifica los campos de la prueba mediante sus etiquetas', () => {
    render(<MemoryRouter><DemoForm onSuccess={() => {}} initialData={{ type: 'trial' }} /></MemoryRouter>);
    expect(screen.getByLabelText(/nombre completo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/teléfono/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/tipo de clínica/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre de tu clínica/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /empezar prueba gratis/i })).toBeInTheDocument();
  });

  it('explica cuándo se contratará el plan elegido', () => {
    render(<MemoryRouter><DemoForm onSuccess={() => {}} initialData={{ type: 'trial', plan: 'STARTER' }} /></MemoryRouter>);
    expect(screen.getByText(/podrás contratar el plan desde tu cuenta/i)).toBeInTheDocument();
  });
});
