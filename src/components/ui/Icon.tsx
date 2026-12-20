import {
  Apple, Bandage, Bug, Citrus, ClipboardList, Droplet, HeartPulse, Microscope, Pill, Scale, ShieldPlus, Stethoscope, Thermometer, Wind,
  type LucideIcon, Tablets, Syringe, SprayCan, Package, Eye, FlaskConical, Box,
} from 'lucide-react';
import type { DosageForm } from '../../types';

const ICONS: Record<string, LucideIcon> = {
  Apple, Bandage, Bug, Citrus, ClipboardList, Droplet, HeartPulse, Microscope, Pill, Scale, ShieldPlus, Stethoscope, Thermometer, Wind,
};

/** Render a lucide icon by name (names come from JSON seed data). */
export function Icon({ name, className }: { name: string; className?: string }) {
  const C = ICONS[name] ?? Pill;
  return <C className={className} aria-hidden />;
}

export const FORM_ICON: Record<DosageForm, LucideIcon> = {
  tablet: Tablets,
  capsule: Pill,
  syrup: FlaskConical,
  suspension: FlaskConical,
  cream: Package,
  ointment: Package,
  drops: Eye,
  injection: Syringe,
  inhaler: SprayCan,
  sachet: Box,
  device: Stethoscope,
};

export const FORM_LABEL: Record<DosageForm, string> = {
  tablet: 'Tablet',
  capsule: 'Capsule',
  syrup: 'Syrup',
  suspension: 'Suspension',
  cream: 'Cream',
  ointment: 'Ointment',
  drops: 'Drops',
  injection: 'Injection',
  inhaler: 'Inhaler',
  sachet: 'Sachet',
  device: 'Device',
};
