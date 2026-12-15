import { useEffect } from 'react';
import { Link, Outlet, useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSecurity } from '../context/SecurityContext';
import { LayoutDashboard, Package, ShoppingBag, Users, LogOut, ShieldCheck, ShieldAlert, ChevronRight, Moon, Sun } from 'lucide-react';

export default function AdminLayout({ children }) {
    const { user, logout, loading: authLoading } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const { token } = useParams();
    const location = useLocation();

    const { bridgeActive } = useSecurity();
    
    // Failsafe: If we are on the secret gateway path, we are authorized
    const isSecretPath = location.pathname.includes('AURA_ADMIN_2026');
    const isAdmin = (user?.user_metadata?.role === 'admin') || bridgeActive || isSecretPath;
    const isDark = theme === 'dark';

    useEffect(() => {
        // If bridge is active or on secret path, we bypass auth requirements
        if (bridgeActive || isSecretPath) return;

        if (!authLoading && (!user || !isAdmin)) {
            navigate(`/gateway/sysadmin-login`, { replace: true });
        }
    }, [user, isAdmin, authLoading, navigate, bridgeActive, isSecretPath]);

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    if (authLoading || !isAdmin) {
        return (
            <div style={{ minHeight: '100vh', background: isDark ? '#0f172a' : '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center', color: isDark ? '#94a3b8' : '#64748b' }}>
                    <ShieldCheck size={48} style={{ color: '#6366f1', margin: '0 auto 1rem', display: 'block' }} />
                    <p style={{ fontSize: '0.95rem', fontWeight: 500 }}>Securing Administrative Session...</p>
                </div>
            </div>
        );
    }

    const navItems = [
        { to: `/gateway/${token}`, icon: <LayoutDashboard size={18} />, label: 'Dashboard', end: true },
        { to: `/gateway/${token}/products`, icon: <Package size={18} />, label: 'Products' },
        { to: `/gateway/${token}/orders`, icon: <ShoppingBag size={18} />, label: 'Orders' },
        { to: `/gateway/${token}/users`, icon: <Users size={18} />, label: 'Users' },
        { to: `/gateway/${token}/security`, icon: <ShieldAlert size={18} />, label: 'Security' },
    ];

    // Theme Variables
    const bgApp = isDark ? '#020617' : '#f1f5f9'; // Main content area background (darker slate in dark mode)
    const bgSidebar = isDark ? '#0f172a' : '#fff'; // Sidebar background
    const borderCol = isDark ? '#1e293b' : '#e2e8f0'; // Divider borders
    const textBrand = isDark ? '#f8fafc' : '#0f172a'; // Main headings
    const textMuted = isDark ? '#94a3b8' : '#64748b'; // Subtext
    const bgUserBadge = isDark ? '#1e293b' : '#f8fafc'; // User badge
    
    // Nav specific
    const navText = isDark ? '#cbd5e1' : '#475569';
    const navActiveBg = isDark ? '#1e1b4b' : '#eef2ff'; // Dark indigo for dark mode active
    const navActiveText = '#818cf8'; // Lighter indigo for dark mode
    const navHoverBg = isDark ? '#1e293b' : '#f8fafc';

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: bgApp, fontFamily: "'Inter', -apple-system, sans-serif", transition: 'background-color 0.3s ease' }}>
            {/* Sidebar */}
            <aside style={{
                width: '240px',
                background: bgSidebar,
                borderRight: `1px solid ${borderCol}`,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: isDark ? 'none' : '2px 0 8px rgba(0,0,0,0.04)',
                flexShrink: 0,
                position: 'sticky',
                top: 0,
                height: '100vh',
                overflowY: 'auto',
                transition: 'background-color 0.3s ease, border-color 0.3s ease'
            }}>
                {/* Logo */}
                <div style={{
                    padding: '1.5rem 1.75rem',
                    borderBottom: `1px solid ${borderCol}`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                }}>
                    <div style={{
                        width: 36, height: 36,
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        borderRadius: 10,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <ShieldCheck size={20} color="#fff" />
                    </div>
                    <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: textBrand, letterSpacing: '-0.02em', transition: 'color 0.3s ease' }}>AURA Admin</div>
                        <div style={{ fontSize: '0.7rem', color: textMuted, fontWeight: 500, transition: 'color 0.3s ease' }}>Control Center</div>
                    </div>
                </div>

                {/* User Badge */}
                <div style={{ padding: '1rem 1.25rem', borderBottom: `1px solid ${borderCol}` }}>
                    <div style={{
                        background: bgUserBadge,
                        borderRadius: 8,
                        padding: '0.6rem 0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        transition: 'background-color 0.3s ease'
                    }}>
                        <div style={{
                            width: 28, height: 28,
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            borderRadius: '50%',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '0.7rem', color: '#fff', fontWeight: 700
                        }}>
                            {(user?.email?.[0] || 'A').toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: isDark ? '#f1f5f9' : '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {user?.email?.split('@')[0]}
                            </div>
                            <div style={{ fontSize: '0.65rem', color: '#10b981', fontWeight: 600 }}>● Administrator</div>
                        </div>
                    </div>
                </div>

                {/* Nav Links */}
                <nav style={{ flex: 1, padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0.5rem 0.75rem 0.25rem', marginBottom: '0.25rem' }}>
                        Navigation
                    </div>
                    {navItems.map(item => {
                        const isActive = item.end
                            ? location.pathname === item.to
                            : location.pathname.startsWith(item.to);
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.65rem',
                                    padding: '0.65rem 0.75rem',
                                    borderRadius: 8,
                                    textDecoration: 'none',
                                    fontWeight: isActive ? 600 : 500,
                                    fontSize: '0.875rem',
                                    color: isActive ? (isDark ? navActiveText : '#6366f1') : navText,
                                    background: isActive ? navActiveBg : 'transparent',
                                    transition: 'all 0.15s ease',
                                    position: 'relative'
                                }}
                                onMouseEnter={e => {
                                    if (!isActive) {
                                        e.currentTarget.style.background = navHoverBg;
                                    }
                                }}
                                onMouseLeave={e => {
                                    if (!isActive) {
                                        e.currentTarget.style.background = 'transparent';
                                    }
                                }}
                            >
                                <span style={{ color: isActive ? (isDark ? navActiveText : '#6366f1') : textMuted }}>{item.icon}</span>
                                {item.label}
                                {isActive && (
                                    <ChevronRight size={14} style={{ marginLeft: 'auto', color: isDark ? navActiveText : '#6366f1' }} />
                                )}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer Controls (Theme & Logout) */}
                <div style={{ padding: '1rem 1.25rem', borderTop: `1px solid ${borderCol}` }}>
                    
                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.65rem',
                            width: '100%', background: isDark ? '#1e293b' : '#f8fafc', 
                            border: `1px solid ${borderCol}`,
                            padding: '0.65rem 0.75rem', borderRadius: 8,
                            color: textBrand, cursor: 'pointer', fontWeight: 600,
                            fontSize: '0.875rem', transition: 'all 0.15s ease',
                            marginBottom: '0.75rem',
                            justifyContent: 'space-between'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            {isDark ? <Moon size={16} color="#8b5cf6" /> : <Sun size={16} color="#f59e0b" />}
                            {isDark ? 'Dark Mode' : 'Light Mode'}
                        </div>
                        <div style={{
                            width: 32, height: 18, background: isDark ? '#6366f1' : '#cbd5e1',
                            borderRadius: 16, position: 'relative', transition: 'background 0.3s ease'
                        }}>
                            <div style={{
                                width: 14, height: 14, background: '#fff', borderRadius: '50%',
                                position: 'absolute', top: 2, left: isDark ? 16 : 2,
                                transition: 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                            }} />
                        </div>
                    </button>

                    {/* Logout */}
                    <button
                        onClick={handleLogout}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.65rem',
                            width: '100%', background: 'none', border: isDark ? '1px solid currentColor' : '1px solid #fee2e2',
                            padding: '0.65rem 0.75rem', borderRadius: 8,
                            color: isDark ? '#fca5a5' : '#ef4444', cursor: 'pointer', fontWeight: 600,
                            fontSize: '0.875rem', transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = isDark ? 'rgba(239, 68, 68, 0.1)' : '#fef2f2'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                {children}
            </main>
        </div>
    );
}
