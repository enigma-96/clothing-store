import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, User, ShoppingBag, Heart, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSecurity } from '../context/SecurityContext';

export default function MinimalNav() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { cart } = useCart();
    const { bridgeActive } = useSecurity();
    
    const isHome = location.pathname === '/';
    const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

    return (
        <div className="aura-nav-container">
            <div className="minimal-nav">
                {/* Logo - Always Visible */}
                <Link to="/" style={{ textDecoration: 'none' }}>
                    <span style={{ 
                        fontSize: '1.5rem', 
                        fontWeight: '900', 
                        background: 'linear-gradient(135deg, #ff6b6b, #ffd93d)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        letterSpacing: '3px',
                        marginLeft: '1.5rem'
                    }}>AURA</span>
                </Link>

                {/* Back Button - Only on non-home pages */}
                {!isHome && (
                    <button className="btn-arrow-back" onClick={() => navigate(-1)} title="Back" style={{ marginLeft: '1rem' }}>
                        <ArrowLeft size={24} />
                    </button>
                )}
            </div>

            {/* Floating Action Icons */}
            <div className="floating-actions">
                {bridgeActive && (
                    <Link to="/gateway/AURA_ADMIN_2026" className="action-icon-small" title="Security Console" style={{ color: 'var(--accent)' }}>
                        <Shield size={18} />
                    </Link>
                )}
                
                <Link to="/wishlist" className="action-icon-small" title="Wishlist">
                    <Heart size={18} />
                </Link>
                
                {user && (
                    <Link to="/profile" className="action-icon-small" title="Profile">
                        <User size={18} />
                    </Link>
                )}

                <Link to="/cart" className="action-icon-small" title="Cart" style={{ position: 'relative' }}>
                    <ShoppingBag size={18} />
                    {cartCount > 0 && (
                        <span style={{
                            position: 'absolute',
                            top: '-5px',
                            right: '-5px',
                            background: 'var(--accent)',
                            color: 'white',
                            fontSize: '10px',
                            fontWeight: 'bold',
                            padding: '2px 5px',
                            borderRadius: '50%',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
                        }}>{cartCount}</span>
                    )}
                </Link>

                {!user && (
                    <Link to="/login" className="action-icon-small" title="Login">
                        <User size={18} />
                    </Link>
                )}
            </div>
        </div>
    );
}
