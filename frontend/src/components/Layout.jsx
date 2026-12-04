import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3, Boxes, ChevronDown, CircleDollarSign, LayoutDashboard,
  ClipboardCheck, ScanLine, Shirt, ShoppingBag, UsersRound,
} from 'lucide-react';

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/products', label: 'Products', icon: Shirt },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/barcode', label: 'Barcode lookup', icon: ScanLine },
  { to: '/pos', label: 'Point of sale', icon: ShoppingBag },
  { to: '/customers', label: 'Customers', icon: UsersRound },
  { to: '/discounts', label: 'Discounts', icon: CircleDollarSign },
  { to: '/reports', label: 'Sales reports', icon: BarChart3 },
  { to: '/testing', label: 'Testing report', icon: ClipboardCheck },
];

const titleByPath = Object.fromEntries(navigation.map((item) => [item.to, item.label]));

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <span className="brand-mark"><Shirt size={21} /></span>
          <span><strong>THREAD & CO.</strong><small>STORE MANAGEMENT</small></span>
        </NavLink>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">TC</div>
          <div className="user-copy"><strong>Store Admin</strong><small>Administrator</small></div>
          <ChevronDown size={16} className="muted" />
        </div>
      </aside>
      <main className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{titleByPath[pathname] || 'Store'}</strong></div>
          <div className="topbar-status"><span className="status-dot" />Store is open</div>
        </header>
        <div className="mobile-nav">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={17} /><span>{label}</span>
            </NavLink>
          ))}
        </div>
        <div className="page-content"><Outlet /></div>
        <footer className="footer">Thread & Co. Store Management <span>•</span> Demo environment</footer>
      </main>
    </div>
  );
}

