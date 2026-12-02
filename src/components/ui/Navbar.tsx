import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Briefcase,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Radar,
  Settings,
  Shield,
  Sun,
  Trophy,
  User as UserIcon,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { NotificationItem } from '../../types';
import { BrandLogo } from './BrandLogo';

export function Navbar() {
  const { user, language, theme, t, setLanguage, setTheme, logout, refreshUser } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{ notifications: NotificationItem[] }>('/notifications');
      setNotifications(res.notifications);
    } catch {
      // ignore
    }
  };

  const toggleNotifs = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) loadNotifications();
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    refreshUser();
  };

  const navLinkClass = (path: string) =>
    `px-3 py-1.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
      location.pathname === path || (path !== '/' && location.pathname.startsWith(path))
        ? 'bg-[#C8F169]/20 text-[#4D7200] dark:text-[#C8F169] font-semibold'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
    }`;

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'employer'
      ? '/employer/dashboard'
      : '/worker/dashboard';

  return (
    <header className="sticky top-0 z-40 sf-glass">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <BrandLogo />
          <nav className="hidden lg:flex items-center gap-1">
            <Link to="/jobs" className={navLinkClass('/jobs')}>
              {t.nav.findShifts}
            </Link>
            <Link to="/radar" className={`${navLinkClass('/radar')} inline-flex items-center gap-1.5`}>
              <Radar className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
              {t.nav.radar}
            </Link>
            {(!user || user.role === 'worker') && (
              <Link to="/worker/quests" className={`${navLinkClass('/worker/quests')} inline-flex items-center gap-1.5`}>
                <Trophy className="w-4 h-4" />
                {t.nav.quests}
              </Link>
            )}
            <Link to="/pricing" className={navLinkClass('/pricing')}>
              {t.nav.pricing}
            </Link>
            {user?.role === 'employer' && (
              <Link to="/employer/jobs/new" className={`${navLinkClass('/employer/jobs/new')} inline-flex items-center gap-1.5`}>
                <PlusCircle className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
                {t.nav.postShift}
              </Link>
            )}
            {user?.role === 'admin' && (
              <Link to="/admin" className={`${navLinkClass('/admin')} inline-flex items-center gap-1.5`}>
                <Shield className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" />
                {t.nav.admin}
              </Link>
            )}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <button
            type="button"
            onClick={() => setLanguage(language === 'uk' ? 'en' : 'uk')}
            className="sf-elevated px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 hover:border-[var(--border-strong)] transition-colors whitespace-nowrap shrink-0"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-[#5D8700] dark:text-[#C8F169]" />
            <span>{language === 'uk' ? '🇺🇦 УКР' : '🇬🇧 ENG'}</span>
          </button>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="sf-elevated p-2 rounded-xl hover:border-[var(--border-strong)] transition-colors"
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#C8F169]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--text-primary)]" />
            )}
          </button>

          {user ? (
            <>
              {/* Messages */}
              <Link
                to="/messages"
                className="relative sf-elevated p-2 rounded-xl hover:border-[var(--border-strong)] hidden sm:inline-flex"
                title={t.nav.messages}
              >
                <MessageSquare className="w-4 h-4" />
                {user.unreadMessages > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C8F169] text-[#090D04] text-[10px] font-extrabold flex items-center justify-center">
                    {user.unreadMessages}
                  </span>
                )}
              </Link>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleNotifs}
                  className="relative sf-elevated p-2 rounded-xl hover:border-[var(--border-strong)]"
                  title={t.nav.notifications}
                >
                  <Bell className="w-4 h-4" />
                  {user.unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C8F169] text-[#090D04] text-[10px] font-extrabold flex items-center justify-center">
                      {user.unreadNotifications}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      className="absolute right-0 mt-2 w-80 sf-surface rounded-2xl p-3 shadow-2xl border border-[var(--border-strong)] z-50"
                    >
                      <div className="flex items-center justify-between pb-2 mb-2 border-b">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          {t.nav.notifications}
                        </span>
                        <button
                          onClick={markAllRead}
                          className="text-[11px] font-semibold text-[#5D8700] dark:text-[#C8F169] hover:underline"
                        >
                          {t.nav.markAllRead}
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto space-y-1.5">
                        {notifications.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                            {t.nav.noNotifications}
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              onClick={() => {
                                setNotifOpen(false);
                                if (n.link) navigate(n.link);
                              }}
                              className={`w-full text-left p-2.5 rounded-xl text-xs transition-colors ${
                                n.is_read
                                  ? 'hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                                  : 'bg-[#C8F169]/12 border border-[#C8F169]/30'
                              }`}
                            >
                              <div className="font-semibold text-[var(--text-primary)]">
                                {language === 'uk' ? n.title_uk : n.title_en}
                              </div>
                              <div className="text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                                {language === 'uk' ? n.body_uk : n.body_en}
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Dashboard Button */}
              <Link
                to={dashboardPath}
                className="hidden md:inline-flex items-center gap-2 sf-elevated pl-2 pr-3 py-1.5 rounded-xl hover:border-[var(--border-strong)]"
              >
                <img
                  src={user.avatar_url || `https://api.dicebear.com/9.x/notionists/svg?seed=${user.id}`}
                  alt={user.full_name}
                  className="w-6 h-6 rounded-lg object-cover"
                />
                <span className="text-xs font-semibold max-w-[110px] truncate">{user.full_name}</span>
              </Link>

              <Link
                to="/settings"
                className="hidden sm:inline-flex sf-elevated p-2 rounded-xl hover:border-[var(--border-strong)]"
                title={t.nav.settings}
              >
                <Settings className="w-4 h-4" />
              </Link>

              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="hidden sm:inline-flex sf-elevated p-2 rounded-xl hover:text-rose-500 hover:border-rose-500/40"
                title={t.nav.logout}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/auth?mode=login"
                className="px-3.5 py-2 rounded-xl text-xs font-semibold sf-elevated hover:border-[var(--border-strong)]"
              >
                {t.nav.signIn}
              </Link>
              <Link to="/auth?mode=register&role=worker" className="sf-btn-lime px-4 py-2 rounded-xl text-xs">
                {t.nav.signUp}
              </Link>
            </div>
          )}

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden sf-elevated p-2 rounded-xl"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden border-t bg-[var(--bg-surface)]"
          >
            <div className="px-4 py-4 space-y-2">
              <Link to="/jobs" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                <Briefcase className="w-4 h-4" /> {t.nav.findShifts}
              </Link>
              <Link to="/radar" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                <Radar className="w-4 h-4 text-[#5D8700] dark:text-[#C8F169]" /> {t.nav.radar}
              </Link>
              {(!user || user.role === 'worker') && (
                <Link to="/worker/quests" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                  <Trophy className="w-4 h-4" /> {t.nav.quests}
                </Link>
              )}
              <Link to="/pricing" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                {t.nav.pricing}
              </Link>

              {user ? (
                <div className="pt-2 border-t space-y-2">
                  <Link to={dashboardPath} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#C8F169]/15 text-sm font-semibold">
                    <LayoutDashboard className="w-4 h-4" /> {t.nav.dashboard}
                  </Link>
                  <Link to="/messages" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                    <MessageSquare className="w-4 h-4" /> {t.nav.messages} ({user.unreadMessages})
                  </Link>
                  {user.role === 'worker' && (
                    <>
                      <Link to="/worker/applications" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                        {t.nav.applications}
                      </Link>
                      <Link to="/worker/profile" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                        <UserIcon className="w-4 h-4" /> {t.nav.profile}
                      </Link>
                    </>
                  )}
                  {user.role === 'employer' && (
                    <>
                      <Link to="/employer/jobs/new" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                        <PlusCircle className="w-4 h-4" /> {t.nav.postShift}
                      </Link>
                      <Link to="/employer/billing" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                        {t.nav.billing}
                      </Link>
                    </>
                  )}
                  <Link to="/settings" className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-sm font-medium">
                    <Settings className="w-4 h-4" /> {t.nav.settings}
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      navigate('/');
                    }}
                    className="w-full text-left flex items-center gap-2.5 p-2.5 rounded-xl text-rose-500 text-sm font-medium"
                  >
                    <LogOut className="w-4 h-4" /> {t.nav.logout}
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t grid grid-cols-2 gap-2">
                  <Link to="/auth?mode=login" className="text-center py-2.5 rounded-xl sf-elevated text-sm font-semibold">
                    {t.nav.signIn}
                  </Link>
                  <Link to="/auth?mode=register" className="text-center py-2.5 rounded-xl sf-btn-lime text-sm">
                    {t.nav.signUp}
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
