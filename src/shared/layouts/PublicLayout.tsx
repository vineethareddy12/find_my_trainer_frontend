import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Button } from '../components/Button';
import { Logo } from '../components/Logo';
import { useAuthStore } from '../stores/authStore';

const PUBLIC_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Find Trainers', to: '/trainers' },
  { label: 'Skill Demos', to: '/demos' },
  { label: 'Corporate', to: '/corporate-training' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'FAQ', to: '/faq' },
];

export const PublicLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const portalPath = user?.roles.includes('ADMIN')
    ? '/admin/dashboard'
    : user?.roles.includes('TRAINER')
      ? '/trainer/dashboard'
      : '/applicant/dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-white text-brand-text">
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-brand-border shadow-[0_1px_8px_rgba(85,0,0,0.04)]">
        <div className="max-w-[1320px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Logo to="/" />

          <nav className="hidden lg:flex items-center gap-6">
            {PUBLIC_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors whitespace-nowrap py-1 border-b-2 ${
                    isActive
                      ? 'text-brand-primary font-semibold border-brand-primary'
                      : 'text-brand-text border-transparent hover:text-brand-secondary'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <Button size="sm" onClick={() => navigate(portalPath)}>
                Go to Portal
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Register
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-control border border-brand-border text-brand-text hover:bg-brand-light"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-brand-border shadow-xl flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-brand-border shrink-0">
              <Logo to="/" compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-control text-brand-muted hover:bg-brand-light"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 flex flex-col gap-1">
              {PUBLIC_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `min-h-[44px] px-3 flex items-center rounded-control text-sm font-medium ${
                      isActive ? 'bg-brand-primary text-white' : 'text-brand-text hover:bg-brand-light'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="pt-4 border-t border-brand-border flex flex-col gap-2 shrink-0">
              {user ? (
                <Button
                  fullWidth
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(portalPath);
                  }}
                >
                  Go to Portal
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/login');
                    }}
                  >
                    Login
                  </Button>
                  <Button
                    fullWidth
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/register');
                    }}
                  >
                    Register
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0">
        <Outlet />
      </main>

      <footer className="bg-brand-light border-t border-brand-border py-10 px-4 sm:px-6 mt-12">
        <div className="max-w-[1320px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <Logo to="/" />
            <p className="text-sm text-brand-muted max-w-xs">
              Discover Trainers. Learn Skills. Grow Together. A centrally managed marketplace for
              individual, batch, and corporate training.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-brand-text">Marketplace</h4>
            <ul className="space-y-1.5 text-sm text-brand-muted">
              <li>
                <Link to="/trainers" className="hover:text-brand-primary">
                  Find Trainers
                </Link>
              </li>
              <li>
                <Link to="/demos" className="hover:text-brand-primary">
                  Verified Skill Demos
                </Link>
              </li>
              <li>
                <Link to="/corporate-training" className="hover:text-brand-primary">
                  Corporate Training
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-brand-text">Company &amp; Support</h4>
            <ul className="space-y-1.5 text-sm text-brand-muted">
              <li>
                <Link to="/about" className="hover:text-brand-primary">
                  About Platform
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-brand-primary">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-brand-primary">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-brand-text">Portal Access</h4>
            <ul className="space-y-1.5 text-sm text-brand-muted">
              <li>
                <Link to="/login" className="hover:text-brand-primary">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-primary">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="max-w-[1320px] mx-auto mt-8 pt-6 border-t border-brand-border text-xs text-brand-muted">
          © {new Date().getFullYear()} Find My Trainer. All rights reserved.
        </div>
      </footer>
    </div>
  );
};
