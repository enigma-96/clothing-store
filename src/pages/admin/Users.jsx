import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../context/ThemeContext';
import { Users as UsersIcon, Shield, User } from 'lucide-react';

export default function Users() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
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

    useEffect(() => {
        const fetchUsers = async () => {
            const { data, error } = await supabase
                .from('profiles').select('*').order('created_at', { ascending: false });
            if (error) console.error('Error fetching users:', error);
            else setUsers(data || []);
            setLoading(false);
        };
        fetchUsers();
    }, []);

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
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em', color: textBrand, transition: 'color 0.3s ease' }}>User Management</h1>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: textMuted, transition: 'color 0.3s ease' }}>{users.length} registered accounts</p>
            </div>

            <div style={panelStyle}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr>
                            <th style={thStyle}>User</th>
                            <th style={thStyle}>Role</th>
                            <th style={thStyle}>Joined</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id}
                                onMouseEnter={e => e.currentTarget.style.background = rowHoverBg}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                style={{ transition: 'background-color 0.2s' }}
                            >
                                <td style={tdStyle}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{
                                            width: 34, height: 34, borderRadius: '50%',
                                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            color: '#fff', fontWeight: 700, fontSize: '0.8rem', flexShrink: 0
                                        }}>
                                            {(user.email?.[0] || 'U').toUpperCase()}
                                        </div>
                                        <span style={{ fontWeight: 600, color: textBrand, transition: 'color 0.3s ease' }}>{user.email}</span>
                                    </div>
                                </td>
                                <td style={tdStyle}>
                                    <span style={{
                                        padding: '0.25rem 0.7rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
                                        background: (user.role || 'user') === 'admin' ? (isDark ? 'rgba(139, 92, 246, 0.2)' : '#ede9fe') : (isDark ? '#334155' : '#f1f5f9'),
                                        color: (user.role || 'user') === 'admin' ? (isDark ? '#c4b5fd' : '#7c3aed') : (isDark ? '#cbd5e1' : '#475569'),
                                        display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                                        border: (user.role || 'user') === 'admin' ? `1px solid ${isDark ? '#8b5cf6' : '#c4b5fd'}` : `1px solid ${isDark ? '#475569' : '#e2e8f0'}`,
                                        transition: 'all 0.3s ease'
                                    }}>
                                        {(user.role || 'user') === 'admin' && <Shield size={11} />}
                                        {(user.role || 'user').charAt(0).toUpperCase() + (user.role || 'user').slice(1)}
                                    </span>
                                </td>
                                <td style={{ ...tdStyle, color: textMuted }}>
                                    {new Date(user.created_at).toLocaleDateString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {loading && <div style={{ padding: '2rem', textAlign: 'center', color: textMuted, transition: 'color 0.3s' }}>Loading users...</div>}
                {!loading && users.length === 0 && (
                    <div style={{ padding: '2.5rem', textAlign: 'center', color: textMuted, fontSize: '0.9rem', transition: 'color 0.3s' }}>No users found.</div>
                )}
            </div>
        </div>
    );
}
