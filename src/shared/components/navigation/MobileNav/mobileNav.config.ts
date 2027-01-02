import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  BarChart,
  Truck,
  Wrench,
  Boxes,
  Palette,
  Building2,
  } from "lucide-react";
import type { NavItem } from "./mobileNav.types";

export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Inicio", href: "/inicio", icon: LayoutDashboard },
  { label: "Ventas", href: "/ventas", icon: ShoppingCart },
  { label: "Stock", href: "/inventario", icon: Package, module: "inventory" },
  { label: "Clientes", href: "/clientes", icon: Users, module: "crm" },
  { label: "Impresión 3D", href: "/impresiones-3d", icon: Boxes, module: "printjobs" },
  { label: "Piezas", href: "/piezas", icon: Package, module: "pieces" },
  { label: "Sublimación", href: "/sublimacion", icon: Palette, module: "sublimation" },
  { label: "Servicios", href: "/servicios", icon: Wrench },
  { label: "Remitos", href: "/remitos", icon: Truck },
  { label: "Finanzas", href: "/finanzas", icon: BarChart, module: "finance" },
  { label: "Mercado Libre", href: "/mercadolibre", icon: Building2, module: "mercadolibre" },
];
