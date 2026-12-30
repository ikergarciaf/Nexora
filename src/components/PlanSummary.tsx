import { Check } from 'lucide-react';
import { COMMERCIAL_PLANS, type CommercialPlanKey } from '../../shared/commercialPlans';

export function PlanSummary({ plan }: { plan: CommercialPlanKey }) {
  return (
    <section aria-label="Alcance del plan" className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h2 className="text-sm font-semibold text-slate-900">Qué incluye {COMMERCIAL_PLANS[plan].name}</h2>
      <p className="mt-1 text-sm text-slate-600">Todos los planes comparten el panel de gestión de la clínica.</p>
      <ul className="mt-3 space-y-2">
        {COMMERCIAL_PLANS[plan].features.map(feature => (
          <li key={feature} className="flex gap-2 text-sm text-slate-700">
            <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
