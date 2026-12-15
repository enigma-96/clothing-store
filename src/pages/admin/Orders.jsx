import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../context/ThemeContext';
import { Search, Eye } from 'lucide-react';

const STATUS_STYLES = {
    pending:   { bg: 'rgba(245, 158, 11, 0.15)', color: '#d97706', border: 'rgba(252, 211, 77, 0.5)', lightBg: '#fef3c7', lightColor: '#92400e', lightBorder: '#fde68a' },
    shipped:   { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', border: 'rgba(147, 197, 253, 0.5)', lightBg: '#dbeafe', lightColor: '#1e40af', lightBorder: '#bfdbfe' },
    delivered: { bg: 'rgba(16, 185, 129, 0.15)', color: '#10b981', border: 'rgba(110, 231, 183, 0.5)', lightBg: '#d1fae5', lightColor: '#065f46', lightBorder: '#a7f3d0' },
    cancelled: { bg: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: 'rgba(252, 165, 165, 0.5)', lightBg: '#fee2e2', lightColor: '#991b1b', lightBorder: '#fecaca' },
};

function StatusBadge({ status, isDark }) {
    const defaultS = { bg: 'rgba(71, 85, 105, 0.15)', color: '#94a3b8', border: 'rgba(148, 163, 184, 0.5)', lightBg: '#f1f5f9', lightColor: '#475569', lightBorder: '#e2e8f0' };
    const s = STATUS_STYLES[status?.toLowerCase()] || defaultS;
    
    return (
        <span style={{
            padding: '0.25rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
            background: isDark ? s.bg : s.lightBg, 
            color: isDark ? s.color : s.lightColor, 
            border: `1px solid ${isDark ? s.border : s.lightBorder}`, 
            textTransform: 'capitalize',
            transition: 'all 0.3s ease'
        }}>
            {status || 'Pending'}
        </span>
    );
}

export default function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    // Theme Variables
    const bgApp = isDark ? '#0f172a' : '#f1f5f9';
    const bgPanel = isDark ? '#1e293b' : '#fff';
    const borderCol = isDark ? '#334155' : '#e2e8f0';
    const textBrand = isDark ? '#f8fafc' : '#0f172a';
    const textMuted = isDark ? '#94a3b8' : '#64748b';
    const bgHeader = isDark ? '#0f172a' : '#f8fafc';
    const textBase = isDark ? '#cbd5e1' : '#334155';
    const shadowClass = isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.06)';
    const rowHoverBg = isDark ? '#334155' : '#fafbff';
    const inputBg = isDark ? '#0f172a' : '#fff';
    const chipBg = isDark ? '#0f172a' : '#f1f5f9';

    useEffect(() => { fetchOrders(); }, []);

    const fetchOrders = async () => {
        try {
            const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
            if (error) throw error;
            setOrders(data || []);
        } catch (err) {
            console.error('Error fetching orders:', err);
        } finally {
            setLoading(false);
        }
    };

    const filteredOrders = orders.filter(order =>
        order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.status?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const pageStyle = {
        background: bgApp, minHeight: '100%', padding: '2rem 2.5rem',
        fontFamily: "'Inter', -apple-system, sans-serif", transition: 'background-color 0.3s ease'
    };
    const panelStyle = {
        background: bgPanel, border: `1px solid ${borderCol}`,
        borderRadius: 12, overflow: 'hidden',
        boxShadow: shadowClass, transition: 'background-color 0.3s ease, border-color 0.3s ease'
    };
    const thStyle = {
        padding: '0.9rem 1.25rem', fontSize: '0.7rem', fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: '0.07em', color: textMuted,
        background: bgHeader, borderBottom: `2px solid ${borderCol}`, textAlign: 'left', whiteSpace: 'nowrap',
        transition: 'background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease'
    };
    const tdStyle = { 
        padding: '0.875rem 1.25rem', borderBottom: `1px solid ${borderCol}`, color: textBase, fontSize: '0.875rem',
        transition: 'border-color 0.3s ease, color 0.3s ease'
    };

    return (
        <div style={pageStyle}>
            <div style={{ marginBottom: '2rem' }}>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em', color: textBrand, transition: 'color 0.3s ease' }}>Orders</h1>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: textMuted, transition: 'color 0.3s ease' }}>{orders.length} total orders</p>
            </div>

            {/* Search */}
            <div style={{ marginBottom: '1.25rem', position: 'relative', maxWidth: 380 }}>
                <Search size={16} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: textMuted }} />
                <input
                    type="text"
                    placeholder="Search by Order ID or Status..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    style={{
                        width: '100%', boxSizing: 'border-box', paddingLeft: '2.5rem', padding: '0.6rem 0.75rem 0.6rem 2.5rem',
                        background: inputBg, border: `1px solid ${borderCol}`, borderRadius: 8,
                        fontSize: '0.875rem', color: textBrand, fontFamily: 'inherit',
                        outline: 'none', boxShadow: isDark ? 'none' : '0 1px 2px rgba(0,0,0,0.04)',
                        transition: 'background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease'
                    }}
                />
            </div>

            <div style={panelStyle}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr>
                            <th style={thStyle}>Order ID</th>
                            <th style={thStyle}>Date</th>
                            <th style={thStyle}>Total</th>
                            <th style={thStyle}>Status</th>
                            <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredOrders.map(order => (
                            <tr key={order.id}
                                onMouseEnter={e => e.currentTarget.style.background = rowHoverBg}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                style={{ transition: 'background-color 0.2s' }}
                            >
                                <td style={tdStyle}>
                                    <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', background: chipBg, padding: '0.2rem 0.5rem', borderRadius: 4, color: textMuted, transition: 'background-color 0.3s ease, color 0.3s ease' }}>
                                        #{order.id.slice(0, 8)}
                                    </span>
                                </td>
                                <td style={tdStyle}>{new Date(order.created_at).toLocaleDateString()}</td>
                                <td style={{ ...tdStyle, fontWeight: 600, color: textBrand }}>${order.total?.toFixed(2)}</td>
                                <td style={tdStyle}><StatusBadge status={order.status} isDark={isDark} /></td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                    <button style={{ background: 'none', border: 'none', color: '#6366f1', cursor: 'pointer', padding: '0.25rem' }} title="View Details">
                                        <Eye size={17} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {loading && <div style={{ padding: '2rem', textAlign: 'center', color: textMuted, transition: 'color 0.3s' }}>Loading orders...</div>}
                {!loading && filteredOrders.length === 0 && (
                    <div style={{ padding: '2.5rem', textAlign: 'center', color: textMuted, fontSize: '0.9rem', transition: 'color 0.3s' }}>No orders found.</div>
                )}
            </div>
        </div>
    );
}
