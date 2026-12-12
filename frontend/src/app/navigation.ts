import { Activity, BarChart3, FlaskConical, House, Info } from 'lucide-react';

export const navigation = [
  { path: '/', label: 'home', icon: House },
  { path: '/prediction', label: 'prediction', icon: Activity },
  { path: '/results', label: 'results', icon: BarChart3 },
  { path: '/experiments', label: 'experiments', icon: FlaskConical },
  { path: '/about', label: 'about', icon: Info },
] as const;
