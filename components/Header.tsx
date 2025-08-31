import React from 'react';
import { View, UserProfile } from '../types';
import { CalendarIcon, CalendarWeekIcon, TableCellsIcon, BriefcaseIcon, CreditCardIcon, ShieldCheckIcon } from './icons';
import { supabase } from '../utils/supabaseClient';

interface HeaderProps {
  setCurrentView: (view: View) => void;
  currentView: View;
  userRole?: UserProfile['role'];
}

const Header: React.FC<HeaderProps> = ({ setCurrentView, currentView, userRole }) => {
  const navItems = [
    { view: View.Schedule, icon: <CalendarWeekIcon />, label: 'Semana' },
    { view: View.Calendar, icon: <CalendarIcon />, label: 'Calendario' },
    { view: View.Workers, icon: <BriefcaseIcon />, label: 'Personal' },
    { view: View.Payroll, icon: <CreditCardIcon />, label: 'Pagos' },
    { view: View.Reports, icon: <TableCellsIcon />, label: 'Reporte General' },
  ];
  
  const adminNavItem = { view: View.AdminPanel, icon: <ShieldCheckIcon />, label: 'Admin' };

  if (userRole === 'proprietario') {
    navItems.push(adminNavItem);
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  }

  return (
    <header className="bg-white shadow-sm sticky top-0 z-40">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <div className="flex items-center">
            <span className="text-3xl font-extrabold text-primary-dark">Delav</span>
            <span className="text-3xl font-light text-primary">CRM</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <nav className="flex space-x-1 sm:space-x-2">
              {navItems.map(item => (
                <button
                  key={item.view}
                  onClick={() => setCurrentView(item.view)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    currentView === item.view
                      ? 'bg-primary-light/20 text-primary-dark shadow-inner'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              ))}
            </nav>
            <button
                onClick={handleSignOut}
                className="ml-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                title="Cerrar Sesión"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;