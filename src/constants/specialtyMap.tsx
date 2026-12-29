import { Building2 } from 'lucide-react';

export interface SpecialtyConfig {
  productName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  icon: React.ReactNode;
  specializedItems: { id: string; label: string; icon: React.ReactNode }[];
  kpis: { label: string; key: string; prefix?: string; suffix?: string }[];
  patientModule: string;
}

export const SPECIALTY_MAP: Record<string, SpecialtyConfig> = {
  'Odontología': {
    productName: 'Nexora',
    primaryColor: '#0f766e',
    secondaryColor: 'bg-teal-700',
    accentColor: 'text-teal-700',
    icon: <CheckCircle2 className="w-5 h-5" />,
    specializedItems: [],
    kpis: [],
    patientModule: 'Administrative'
  },
  'Nutrición': {
    productName: 'Nexora',
    primaryColor: '#0f766e',
    secondaryColor: 'bg-teal-700',
    accentColor: 'text-teal-700',
    icon: <Building2 className="w-5 h-5" />,
    specializedItems: [],
    kpis: [],
    patientModule: 'Administrative'
  },
  'Fisioterapia': {
    productName: 'Nexora',
    primaryColor: '#0f766e',
    secondaryColor: 'bg-teal-700',
    accentColor: 'text-teal-700',
    icon: <Building2 className="w-5 h-5" />,
    specializedItems: [],
    kpis: [],
    patientModule: 'Administrative'
  },
  'Psicología': {
    productName: 'Nexora',
    primaryColor: '#0f766e',
    secondaryColor: 'bg-teal-700',
    accentColor: 'text-teal-700',
    icon: <Building2 className="w-5 h-5" />,
    specializedItems: [],
    kpis: [],
    patientModule: 'Administrative'
  },
  'Estética': {
    productName: 'Nexora',
    primaryColor: '#0f766e',
    secondaryColor: 'bg-teal-700',
    accentColor: 'text-teal-700',
    icon: <Building2 className="w-5 h-5" />,
    specializedItems: [],
    kpis: [],
    patientModule: 'Administrative'
  },
  'Medicina General': {
    productName: 'Nexora',
    primaryColor: '#0f766e',
    secondaryColor: 'bg-teal-700',
    accentColor: 'text-teal-700',
    icon: <Building2 className="w-5 h-5" />,
    specializedItems: [],
    kpis: [],
    patientModule: 'Administrative'
  }
};
