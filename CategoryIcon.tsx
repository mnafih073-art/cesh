import React from 'react';
import {
  Utensils,
  ShoppingBag,
  GraduationCap,
  Car,
  Film,
  Receipt,
  HeartPulse,
  Plane,
  Tag,
  Briefcase,
  Building2,
  Wallet,
  Gift,
  Laptop,
  PlusCircle,
  Home,
  Coffee,
  Smartphone,
  Zap,
  ShieldCheck,
  Music,
  BookOpen,
  Dumbbell,
  Coins,
  LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Utensils,
  ShoppingBag,
  GraduationCap,
  Car,
  Film,
  Receipt,
  HeartPulse,
  Plane,
  Tag,
  Briefcase,
  Building2,
  Wallet,
  Gift,
  Laptop,
  PlusCircle,
  Home,
  Coffee,
  Smartphone,
  Zap,
  ShieldCheck,
  Music,
  BookOpen,
  Dumbbell,
  Coins,
};

interface CategoryIconProps {
  name: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  className = 'h-4 w-4',
}) => {
  const Icon = ICON_MAP[name] || Tag;
  return <Icon className={className} />;
};
