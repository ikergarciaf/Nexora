export interface DashboardViewProps {
  isDarkMode: boolean;
  onNavigate: (view: string) => void;
}

export interface ClinicConfig {
  specialty: string;
  name?: string;
  slug?: string;
  openingHours?: Record<string, { open: string; close: string }>;
  [key: string]: unknown;
}

export interface SpecialtyKpi {
  label: string;
  prefix?: string;
  suffix?: string;
  key: string;
}

export interface SpecialtyConfig {
  kpis: SpecialtyKpi[];
}

export interface DashboardViewWithConfigProps extends DashboardViewProps {
  clinicConfig: ClinicConfig;
  onUpdateConfig: (config: Partial<ClinicConfig>) => void;
  tenantConfig?: Record<string, unknown>;
}
