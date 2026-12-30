import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlanSummary } from '../../components/PlanSummary';
import { COMMERCIAL_PLANS, COMMERCIAL_PLAN_KEYS } from '../../../shared/commercialPlans';

describe('resumen comercial del plan', () => {
  it.each(COMMERCIAL_PLAN_KEYS)('muestra el alcance de %s', plan => {
    render(<PlanSummary plan={plan} />);
    expect(screen.getByRole('heading', { name: `Qué incluye ${COMMERCIAL_PLANS[plan].name}` })).toBeTruthy();
    expect(screen.getByText('Todos los planes comparten el panel de gestión de la clínica.')).toBeTruthy();
    for (const feature of COMMERCIAL_PLANS[plan].features) {
      expect(screen.getByText(feature)).toBeTruthy();
    }
  });
});
