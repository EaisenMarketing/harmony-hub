import type { LucideIcon } from 'lucide-react';

export interface NavItem { name: string; href: string; icon: LucideIcon; /** Nombre corto para la barra de abajo. */ short?: string }

/** El inicio de cada panel solo está activo en su ruta exacta. */
export const isNavActive = (pathname: string, href: string) =>
  /^\/[^/]*$/.test(href) ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

/** La sección abierta: la ruta más específica que coincide. */
export const activeItem = (pathname: string, items: NavItem[]) =>
  items.filter((i) => isNavActive(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0];

/** Las cuatro secciones fijas de cada panel en el teléfono. */
export const PHONE_TABS = {
  portal: ['/portal', '/portal/cursos', '/portal/practica', '/portal/calendario'],
  estudio: ['/estudio', '/estudio/alumnos', '/estudio/tareas', '/estudio/clases'],
  instructor: ['/instructor', '/instructor/alumnos', '/instructor/cursos', '/instructor/clases'],
  admin: ['/admin', '/admin/cursos', '/admin/clases', '/admin/estudiantes'],
};

/** Las secciones de "Más" enseñan la flecha para volver; las de la barra no. */
export const backTo = (panel: keyof typeof PHONE_TABS, pathname: string) =>
  PHONE_TABS[panel].includes(pathname.replace(/\/$/, '')) ? undefined : `/${panel}`;
