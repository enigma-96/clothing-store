import { useNavigate } from 'react-router-dom';
import { useOrders } from '../context/OrderContext';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Package, Calendar, DollarSign } from 'lucide-react';

export default function OrderHistory() {
    const navigate = useNavigate();
    const { orders, loading } = useOrders();
    const { user } = useAuth();

    if (!user) {
        navigate('/login');
        return null;
    }

    if (loading) {
        return (
            <div className="page-container centered">
                <p>Loading orders...</p>
            </div>
        );
    }

    return (
        <div className="page-container">
            <button className="btn-back" onClick={() => navigate('/profile')}>
                <ArrowLeft size={20} /> Back to Profile
            </button>

            <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>Order History</h1>

            {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem' }}>
                    <Package size={80} color="var(--text-secondary)" style={{ marginBottom: '1rem' }} />
                    <h2 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>No orders yet</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Start shopping to see your orders here!</p>
                    <button className="btn-primary" onClick={() => navigate('/')}>Browse Products</button>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {orders.map(order => (
                        <div
                            key={order.id}
                            className="login-card"
                            style={{
                                textAlign: 'left',
                                margin: '0 auto',
                                width: '100%',
                                maxWidth: '800px'
                            }}
                        >
                            {/* Order Header */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '1.5rem',
                                paddingBottom: '1rem',
                                borderBottom: '1px solid var(--border)'
                            }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                        <Calendar size={16} color="var(--accent)" />
                                        <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                            {new Date(order.created_at).toLocaleDateString('en-US', {
                                                year: 'numeric',
                                                month: 'long',
                                                day: 'numeric'
                                            })}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <DollarSign size={16} color="var(--accent)" />
                                        <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                                            ${order.total}
                                        </span>
                                    </div>
                                </div>
                                <div style={{
                                    background: 'var(--accent-glow)',
                                    padding: '0.5rem 1rem',
                                    borderRadius: '20px',
                                    border: '1px solid var(--accent)',
                                    fontSize: '0.85rem',
                                    textTransform: 'uppercase',
                                    fontWeight: 'bold',
                                    color: 'var(--accent)'
                                }}>
                                    {order.status}
                                </div>
                            </div>

                            {/* Order Items */}
                            <div>
                                <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>Items</h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    {order.order_items?.map((item, idx) => (
                                        <div
                                            key={idx}
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                padding: '0.75rem',
                                                background: 'var(--bg-primary)',
                                                borderRadius: '8px',
                                                border: '1px solid var(--border)'
                                            }}
                                        >
                                            <div>
                                                <p style={{ margin: 0, fontWeight: '500', color: 'var(--text-primary)' }}>{item.product_name}</p>
                                                <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                                    Qty: {item.quantity}
                                                </p>
                                            </div>
                                            <p style={{ margin: 0, fontWeight: 'bold', color: 'var(--accent)' }}>
                                                ${item.price}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
