import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import { escapeHtml } from '../utils/sanitize';
import { ArrowLeft, User, Mail, LogOut, Package, ChevronRight, Clock } from 'lucide-react';

export default function Profile() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { orders, loading: ordersLoading } = useOrders();

    const recentOrders = orders?.slice(0, 2) || [];

    if (!user) {
        navigate('/login');
        return null;
    }

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    // Safely display user data
    const displayName = escapeHtml(user.user_metadata?.full_name || user.email?.split('@')[0] || 'User');
    const displayEmail = escapeHtml(user.email || '');

    return (
        <div className="page-container">
            <button className="btn-back" onClick={() => navigate('/')}>
                <ArrowLeft size={20} /> Back
            </button>

            <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>Your Profile</h1>

                <div className="login-card" style={{ textAlign: 'left' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                        <div style={{
                            width: '80px',
                            height: '80px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, var(--accent), var(--accent-secondary))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <User size={40} color="white" />
                        </div>
                        <div>
                            <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'var(--text-primary)' }}>{displayName}</h2>
                            <p style={{ margin: '0.5rem 0 0', color: 'var(--text-secondary)' }}>Member since {new Date(user.created_at).getFullYear()}</p>
                        </div>
                    </div>

                    <div style={{ marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)' }}>
                                <Package size={20} color="var(--accent)" /> Recent Orders
                            </h3>
                            <Link to="/orders" style={{ color: 'var(--accent)', fontSize: '0.9rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 'bold' }}>
                                View All <ChevronRight size={16} />
                            </Link>
                        </div>

                        {ordersLoading ? (
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading orders...</p>
                        ) : recentOrders.length === 0 ? (
                            <div style={{ background: 'var(--bg-primary)', padding: '1.5rem', borderRadius: '10px', textAlign: 'center', border: '1px dashed var(--border)' }}>
                                <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No orders yet</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {recentOrders.map(order => (
                                    <div key={order.id} style={{ background: 'var(--bg-primary)', padding: '1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                            <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>Order #${order.id.toString().substring(0, 8)}</span>
                                            <span style={{ fontSize: '0.9rem', color: 'var(--accent)', fontWeight: 'bold' }}>${order.total}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                                            <Clock size={14} />
                                            {new Date(order.created_at).toLocaleDateString()}
                                            <span style={{
                                                marginLeft: 'auto',
                                                background: 'var(--accent-glow)',
                                                color: 'var(--accent)',
                                                padding: '2px 8px',
                                                borderRadius: '10px',
                                                fontSize: '0.7rem',
                                                textTransform: 'uppercase',
                                                fontWeight: 'bold'
                                            }}>{order.status}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div style={{
                        background: 'var(--bg-primary)',
                        padding: '1.5rem',
                        borderRadius: '10px',
                        marginBottom: '1.5rem',
                        border: '1px solid var(--border)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                            <Mail size={20} color="var(--accent)" />
                            <div>
                                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Email</p>
                                <p style={{ margin: '0.25rem 0 0', fontSize: '1rem', color: 'var(--text-primary)' }}>{displayEmail}</p>
                            </div>
                        </div>
                    </div>

                    <button
                        className="btn-primary"
                        style={{
                            width: '100%',
                            background: 'rgba(255, 68, 68, 0.1)',
                            borderColor: '#ff4444',
                            color: '#ff4444',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem'
                        }}
                        onClick={handleLogout}
                    >
                        <LogOut size={20} /> Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}
