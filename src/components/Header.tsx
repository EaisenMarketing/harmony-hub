import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import logo from '@/assets/logo.webp';

const navItems = [
  { label: 'Cursos', to: '/cursos' },
  { label: 'Clases en Vivo', to: '/clases-en-vivo' },
  { label: 'Precios', to: '/precios' },
  { label: 'Maestros', to: '/maestros' },
  { label: 'Para maestros', to: '/maestros/planes' },
  { label: 'FAQ', to: '/preguntas-frecuentes' },
];

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`app-bar fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-black lg:bg-premium-dark/95 lg:backdrop-blur-xl lg:shadow-lg'
          : 'bg-black lg:bg-transparent'
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14 lg:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <span className="brand-mark h-9 w-9 rounded-lg lg:h-10 lg:w-10"><img decoding="async" src={logo} alt="" width="40" height="40" /></span>
            <span className="text-lg lg:text-xl font-bold text-white">
              Acorde Live
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="px-4 py-2 text-sm font-medium text-white/80 hover:text-white transition-colors rounded-lg hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            <Link to="/auth" className="inline-flex h-9 items-center justify-center rounded-md border border-white/20 bg-white/10 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/20">
              Acceso
            </Link>
            <Link to="/ser-maestro">
              <span className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white">
                Ser instructor
              </span>
            </Link>
            <Link to="/precios">
              <span className="inline-flex h-9 items-center justify-center rounded-md bg-gradient-to-r from-indigo-600 to-emerald-500 px-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105">
                Ver planes
              </span>
            </Link>
          </div>

          {/* En el teléfono, el resto está en la barra de abajo */}
          <Link to="/auth" className="phone-login lg:hidden inline-flex h-9 items-center rounded-full bg-[#7ce38b] px-4 text-sm font-bold text-black active:opacity-70">
            Entrar
          </Link>
        </div>
      </div>
    </header>
  );
}
