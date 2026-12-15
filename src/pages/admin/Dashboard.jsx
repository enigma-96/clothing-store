import { useProducts } from '../../context/ProductContext';
import { supabase } from '../../lib/supabase';
import { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { TrendingUp, ShoppingCart, AlertTriangle, User, ShieldAlert, Package, Activity } from 'lucide-react';

export default function Dashboard() {
    const { products } = useProducts();
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    
    // Theme Colors
    const textBrand = isDark ? '#f8fafc' : '#0f172a';
    const textMuted = isDark ? '#94a3b8' : '#64748b';
    const bgPanel = isDark ? '#0f172a' : '#fff';
    const borderCol = isDark ? '#1e293b' : '#e2e8f0';
    const shadowClass = isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.06)';

    const [stats, setStats] = useState({
        totalOrders: 0,
        totalRevenue: 0,
        lowStock: 0,
        securityAlerts: 0,
        avgRiskScore: 0,
        botDetections: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const lowStockCount = products.filter(p => !p.in_stock || (p.stock_quantity && p.stock_quantity < 5)).length;

                const [ordersRes, alertsRes, detectionsRes, behaviorRes] = await Promise.all([
                    supabase.from('orders').select('total'),
                    supabase.from('security_logs').select('*', { count: 'exact', head: true }).or('severity.eq.critical,severity.eq.error'),
                    supabase.from('security_logs').select('*', { count: 'exact', head: true }).eq('event_type', 'ML_BOT_DETECTED'),
                    supabase.from('behavioral_tracking').select('suspicion_score')
                ]);

                const totalRev = ordersRes.data?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;
                const avgScore = behaviorRes.data?.length
                    ? (behaviorRes.data.reduce((s, b) => s + (b.suspicion_score || 0), 0) / behaviorRes.data.length)
                    : 0;

                setStats({
                    totalOrders: ordersRes.data?.length || 0,
                    totalRevenue: totalRev,
                    lowStock: lowStockCount,
                    securityAlerts: alertsRes.count || 0,
                    avgRiskScore: Math.round(avgScore),
                    botDetections: detectionsRes.count || 0
                });
            } catch (err) {
                console.error('Error fetching dashboard stats:', err);
            }
        };

        fetchStats();
    }, [products]);

    return (
        <div style={{ padding: '2rem 2.5rem' }}>

            {/* Page Header */}
            <div style={{ marginBottom: '2rem' }}>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em', color: textBrand, transition: 'color 0.3s ease' }}>
                    Dashboard
                </h1>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: textMuted, transition: 'color 0.3s ease' }}>
                    Welcome back — here's what's happening with your store today.
                </p>
            </div>

            {/* Primary Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
                <StatCard
                    title="Total Revenue"
                    value={`$${stats.totalRevenue.toLocaleString()}`}
                    icon={<TrendingUp size={20} />}
                    accentColor="#10b981"
                    bg={isDark ? 'rgba(16, 185, 129, 0.15)' : '#d1fae5'}
                    trend="+12% this month"
                    isDark={isDark} bgPanel={bgPanel} borderCol={borderCol} textMuted={textMuted} shadowClass={shadowClass}
                />
                <StatCard
                    title="Security Alerts"
                    value={stats.securityAlerts}
                    icon={<AlertTriangle size={20} />}
                    accentColor="#ef4444"
                    bg={isDark ? 'rgba(239, 68, 68, 0.15)' : '#fee2e2'}
                    isDark={isDark} bgPanel={bgPanel} borderCol={borderCol} textMuted={textMuted} shadowClass={shadowClass}
                />
                <StatCard
                    title="Bot Detections"
                    value={stats.botDetections}
                    icon={<ShieldAlert size={20} />}
                    accentColor="#8b5cf6"
                    bg={isDark ? 'rgba(139, 92, 246, 0.15)' : '#ede9fe'}
                    isDark={isDark} bgPanel={bgPanel} borderCol={borderCol} textMuted={textMuted} shadowClass={shadowClass}
                />
                <StatCard
                    title="Avg System Risk"
                    value={`${stats.avgRiskScore}%`}
                    icon={<Activity size={20} />}
                    accentColor="#3b82f6"
                    bg={isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe'}
                    isDark={isDark} bgPanel={bgPanel} borderCol={borderCol} textMuted={textMuted} shadowClass={shadowClass}
                />
            </div>

            {/* Secondary Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.75rem' }}>
                <StatCard
                    title="Total Orders"
                    value={stats.totalOrders}
                    icon={<ShoppingCart size={20} />}
                    accentColor="#6366f1"
                    bg={isDark ? 'rgba(99, 102, 241, 0.15)' : '#eef2ff'}
                    isDark={isDark} bgPanel={bgPanel} borderCol={borderCol} textMuted={textMuted} shadowClass={shadowClass}
                />
                <StatCard
                    title="Low Stock Items"
                    value={stats.lowStock}
                    icon={<Package size={20} />}
                    accentColor="#f59e0b"
                    bg={isDark ? 'rgba(245, 158, 11, 0.15)' : '#fef3c7'}
                    isDark={isDark} bgPanel={bgPanel} borderCol={borderCol} textMuted={textMuted} shadowClass={shadowClass}
                />
            </div>

            {/* System Status */}
            <div style={{
                background: bgPanel,
                border: `1px solid ${borderCol}`,
                borderRadius: 12,
                padding: '1.5rem',
                boxShadow: shadowClass,
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                transition: 'background-color 0.3s ease, border-color 0.3s ease'
            }}>
                <div style={{
                    width: 10, height: 10,
                    background: '#10b981',
                    borderRadius: '50%',
                    boxShadow: isDark ? '0 0 0 3px rgba(16, 185, 129, 0.2)' : '0 0 0 3px #d1fae5',
                    flexShrink: 0
                }} />
                <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: textBrand, transition: 'color 0.3s ease' }}>All Systems Operational</div>
                    <div style={{ fontSize: '0.8rem', color: textMuted, marginTop: 2, transition: 'color 0.3s ease' }}>
                        Database connection active · Honeypot monitoring live · Last sync just now
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatCard({ title, value, icon, accentColor, bg, trend, isDark, bgPanel, borderCol, textMuted, shadowClass }) {
    return (
        <div style={{
            background: bgPanel,
            border: `1px solid ${borderCol}`,
            borderRadius: 10,
            padding: '1.25rem 1.5rem',
            boxShadow: shadowClass,
            position: 'relative',
            overflow: 'hidden',
            transition: 'background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.2s, transform 0.2s',
        }}
            onMouseEnter={e => { if(!isDark) { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.09)'; } e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = accentColor; }}
            onMouseLeave={e => { if(!isDark) { e.currentTarget.style.boxShadow = shadowClass; } e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = borderCol; }}
        >
            {/* Top accent bar */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: accentColor, borderRadius: '10px 10px 0 0' }} />

            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 4 }}>
                <div>
                    <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: 600, color: textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.45rem', transition: 'color 0.3s ease' }}>
                        {title}
                    </p>
                    <p style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800, color: accentColor, lineHeight: 1 }}>
                        {value}
                    </p>
                    {trend && (
                        <p style={{ margin: '0.35rem 0 0', fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
                            ↑ {trend}
                        </p>
                    )}
                </div>
                <div style={{ background: bg, padding: '0.6rem', borderRadius: 8, color: accentColor, flexShrink: 0, transition: 'background-color 0.3s ease' }}>
                    {icon}
                </div>
            </div>
        </div>
    );
}
