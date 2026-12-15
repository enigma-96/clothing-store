import { useState } from 'react';
import { ShoppingBag, Menu, Search, User, X, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { sanitizeText } from '../utils/sanitize';
import { isValidLength } from '../utils/validation';

export default function Navbar() {
    const navigate = useNavigate();
    const { cart } = useCart();
    const { user, logout } = useAuth();
    const { wishlist } = useWishlist();
    const { addToast } = useToast();
    const [showSearch, setShowSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const handleSearch = (e) => {
        if (e.key === 'Enter') {
            // Validate and sanitize search query
            if (!searchQuery.trim()) return;

            if (!isValidLength(searchQuery, 100)) {
                addToast('Search query is too long', 'error');
                return;
            }

            // Sanitize and encode the search query
            const sanitized = sanitizeText(searchQuery.trim());
            const encoded = encodeURIComponent(sanitized);

            navigate(`/?search=${encoded}`);
            setShowSearch(false);
        }
    };

    const navLinks = [
        { name: 'Home', path: '/' },
        { name: 'New Arrivals', path: '/#collection' },
        { name: 'Profile', path: user ? '/profile' : '/login' },
        { name: 'Cart', path: '/cart' },
    ];

    return (
        <>
            <nav className="navbar">
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div className="menu-icon">
                        <Menu color="var(--text-primary)" size={28} style={{ cursor: 'pointer' }} onClick={() => setIsMenuOpen(true)} />
                    </div>

                    <h1 className="nav-logo" onClick={() => navigate('/')} style={{ 
                        cursor: 'pointer', 
                        margin: 0, 
                        background: 'linear-gradient(135deg, #e85d75, #f5a623, #e85d75)',
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        color: 'transparent',
                        fontSize: '2rem',
                        fontWeight: '800',
                        letterSpacing: '6px'
                    }}>
                        AURA
                    </h1>
                </div>

                {/* Desktop Links */}
                <div className="desktop-links">
                    {navLinks.map(link => (
                        <a key={link.name} className="nav-link" href={link.path} onClick={(e) => { e.preventDefault(); navigate(link.path); }}>{link.name}</a>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>

                    {showSearch ? (
                        <div className="search-bar-container">
                            <input
                                autoFocus
                                type="text"
                                placeholder="Search..."
                                className="search-input"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={handleSearch}
                                onBlur={() => !searchQuery && setShowSearch(false)}
                            />
                            <X size={20} style={{ cursor: 'pointer' }} onClick={() => { setSearchQuery(''); setShowSearch(false) }} />
                        </div>
                    ) : (
                        <div className="icon-circle" onClick={() => setShowSearch(true)}>
                            <Search size={22} />
                        </div>
                    )}
                    
                    <div className="icon-circle" onClick={() => navigate('/wishlist')}>
                        <Heart 
                            size={22} 
                            color={wishlist.length > 0 ? "var(--accent)" : "var(--text-primary)"} 
                            fill={wishlist.length > 0 ? "var(--accent)" : "none"} 
                        />
                        {wishlist.length > 0 && (
                            <span className="cart-badge">{wishlist.length}</span>
                        )}
                    </div>

                    <div className="icon-circle" onClick={() => navigate(user ? '/profile' : '/login')}>
                        <User size={22} color={user ? "var(--accent)" : "var(--text-primary)"} />
                    </div>

                    <div className="icon-circle" onClick={() => navigate('/cart')}>
                        <ShoppingBag size={22} />
                        {cart.length > 0 && (
                            <span className="cart-badge">{cart.reduce((total, item) => total + item.quantity, 0)}</span>
                        )}
                    </div>
                </div>
            </nav>

            {/* Mobile Menu Drawer & Overlay */}
            {isMenuOpen && (
                <>
                    <div className="mobile-menu-overlay" onClick={() => setIsMenuOpen(false)}></div>
                    <div className="mobile-menu">
                        <X size={32} color="var(--text-primary)" style={{ position: 'absolute', top: '2rem', right: '2rem', cursor: 'pointer' }} onClick={() => setIsMenuOpen(false)} />

                        {navLinks.map(link => (
                            <span
                                key={link.name}
                                className="mobile-nav-link"
                                onClick={() => {
                                    navigate(link.path);
                                    setIsMenuOpen(false);
                                }}
                                style={{ cursor: 'pointer' }}
                            >
                                {link.name}
                            </span>
                        ))}
                        {user && (
                            <span className="mobile-nav-link" onClick={() => { logout(); setIsMenuOpen(false); }} style={{ color: 'red', fontSize: '1.2rem' }}>
                                Logout
                            </span>
                        )}
                    </div>
                </>
            )}
        </>
    );
}
