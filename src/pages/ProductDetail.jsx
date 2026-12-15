import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, Shield, Zap, Truck, Heart } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSecurity } from '../context/SecurityContext';
import { sanitizeReview } from '../utils/sanitize';
import { detectSQLInjection, detectXSS } from '../utils/behaviorScoring';
import { isValidLength, isValidNumber } from '../utils/validation';
import { useState, useEffect } from 'react';

export default function ProductDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { cart, addToCart, updateQuantity } = useCart();
    const { toggleWishlist, isInWishlist, removeFromWishlist } = useWishlist();
    const { user } = useAuth();
    const { addToast } = useToast();
    const { trackBehavior } = useSecurity();
    const [activeTab, setActiveTab] = useState('details');
    const [selectedSize, setSelectedSize] = useState('M');
    const [view, setView] = useState('front');
    const [showSizeChart, setShowSizeChart] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    const productId = parseInt(id);
    const product = PRODUCTS.find(p => p.id === productId);

    if (!product) return <div className="page-container center">Product not found</div>;

    // High-vibe image logic for unique views
    // Curated Pexels IDs for alternative views (Strictly single models)
    const PEXELS_POOL = {
        Men: ['20451619', '16785833', '10471897', '12944556', '18843515'],
        Women: ['897313', '28369041', '12116027', '5372409', '1477437']
    };

    const getAuraImage = (category, gender, seed, type) => {
        const pool = PEXELS_POOL[gender] || PEXELS_POOL.Women;
        const offset = type === 'side' ? 0 : 1;
        const photoId = pool[(seed + offset) % pool.length];
        return `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?auto=compress&cs=tinysrgb&w=800`;
    };

    const images = {
        front: product.image,
        side: getAuraImage(product.category, product.gender, product.id, 'side'),
        back: getAuraImage(product.category, product.gender, product.id, 'back')
    };

    const handleAdd = () => {
        addToCart({ ...product, selectedSize });
        addToast(`Added ${product.name} (Size ${selectedSize}) to cart!`, 'success');
    };

    const handleToggleWishlist = () => {
        if (!user) {
            addToast('Please sign in to add items to your wishlist', 'error');
            navigate('/login');
            return;
        }
        const added = toggleWishlist(product);
        addToast(added ? 'Added to Wishlist' : 'Removed from Wishlist', 'info');
    };

    return (
        <div className="page-container" style={{ paddingTop: '10rem', background: 'var(--bg)' }}>
            <div className="product-layout" style={{ maxWidth: '1400px', margin: '0 auto' }}>
                {/* Left Column: Premium Gallery */}
                <div className="pdp-gallery">
                    <div className="pdp-main-img-container shadow-vibrant">
                        <img 
                            src={images[view]} 
                            alt={product.name} 
                            className="pdp-main-img" 
                        />
                        <div className="tag" style={{ position: 'absolute', top: '2rem', left: '2rem', padding: '0.8rem 2rem', fontSize: '1rem' }}>{product.tag}</div>
                    </div>
                    <div className="pdp-thumbnails">
                        {['front', 'side', 'back'].map((v) => (
                            <div 
                                key={v}
                                className={`pdp-thumb ${view === v ? 'active' : ''}`} 
                                onClick={() => setView(v)}
                                style={{ boxShadow: view === v ? '0 0 0 2px var(--accent)' : 'none' }}
                            >
                                <img src={images[v]} alt={`${v} view`} />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right Column: Info */}
                <div className="product-info-section" style={{ padding: '0 2rem' }}>
                    <div className="product-header">
                        <span className="category-inline" style={{ color: 'var(--accent)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '2px' }}>{product.gender || 'Unisex'} • {product.category}</span>
                    </div>

                    <h1 className="product-title" style={{ fontSize: '3.5rem', fontWeight: '900', color: 'var(--text-primary)', lineHeight: '1.1', margin: '1rem 0' }}>{product.name}</h1>

                    <div className="rating-row">
                        <div className="stars">
                            {[...Array(5)].map((_, i) => <Star key={i} size={18} fill="var(--accent)" color="var(--accent)" />)}
                        </div>
                        <span className="review-count">(124 Verified Reviews)</span>
                    </div>

                    <p className="product-price" style={{ fontSize: '2.5rem', fontWeight: '900', color: 'var(--accent)', margin: '1.5rem 0' }}>${product.price}</p>

                    {/* Stock Indicator Banner */}
                    <div style={{ marginBottom: '2rem', fontSize: '0.95rem', fontWeight: 'bold' }}>
                        {product.stock === 0 ? (
                            <span style={{ color: '#ff4e50', padding: '0.6rem 1.2rem', background: 'rgba(255, 78, 80, 0.1)', borderRadius: '8px', border: '1px solid rgba(255, 78, 80, 0.3)' }}>Out of Stock</span>
                        ) : product.stock <= 5 ? (
                            <span style={{ color: '#f9d423', padding: '0.6rem 1.2rem', background: 'rgba(249, 212, 35, 0.1)', borderRadius: '8px', border: '1px solid rgba(249, 212, 35, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f9d423', display: 'inline-block', boxShadow: '0 0 8px #f9d423' }}></span>
                                Hurry! Only {product.stock} items remaining
                            </span>
                        ) : (
                            <span style={{ color: '#4caf50', padding: '0.6rem 1.2rem', background: 'rgba(76, 175, 80, 0.1)', borderRadius: '8px', border: '1px solid rgba(76, 175, 80, 0.3)' }}>In Stock ({product.stock})</span>
                        )}
                    </div>

                    <div className="tabs">
                        <button className={`tab-btn ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Story</button>
                        <button className={`tab-btn ${activeTab === 'specs' ? 'active' : ''}`} onClick={() => setActiveTab('specs')}>Fabric</button>
                    </div>

                    <div className="tab-content" style={{ margin: '2rem 0' }}>
                        {activeTab === 'details' && <p className="description-text" style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#444' }}>{product.description}</p>}
                        {activeTab === 'specs' && (
                            <ul className="specs-list" style={{ color: '#444' }}>
                                <li><strong>Composition:</strong> 100% Organic Aura Cotton</li>
                                <li><strong>Weight:</strong> Breathable Lightweight (180gsm)</li>
                                <li><strong>Finish:</strong> Sun-washed soft touch</li>
                                <li><strong>Origin:</strong> Handcrafted in Paris Studio</li>
                            </ul>
                        )}
                    </div>

                    {/* Size Selector */}
                    <div style={{ margin: '2.5rem 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h4 style={{ fontWeight: '800', textTransform: 'uppercase' }}>Select Size</h4>
                            <button 
                                onClick={() => setShowSizeChart(!showSizeChart)}
                                style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem', textDecoration: 'underline' }}
                            >
                                Size Guide
                            </button>
                        </div>
                        <div className="size-selector">
                            {['S', 'M', 'L', 'XL', 'XXL', 'XXXL'].map((size) => (
                                <button
                                    key={size}
                                    className={`size-btn ${selectedSize === size ? 'active' : ''}`}
                                    onClick={() => setSelectedSize(size)}
                                >
                                    {size}
                                </button>
                            ))}
                        </div>

                        {showSizeChart && (
                            <div className="reveal-on-scroll is-visible" style={{ background: '#f8f9fa', padding: '1.5rem', borderRadius: '20px', marginTop: '1rem', border: '1px solid var(--border)' }}>
                                <table style={{ width: '100%', fontSize: '0.85rem', textAlign: 'center' }}>
                                    <thead>
                                        <tr style={{ color: 'var(--accent)' }}>
                                            <th>Size</th>
                                            <th>US</th>
                                            <th>India</th>
                                            <th>UK</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr><td>S</td><td>36</td><td>M</td><td>36</td></tr>
                                        <tr><td>M</td><td>38</td><td>L</td><td>38</td></tr>
                                        <tr><td>L</td><td>40</td><td>XL</td><td>40</td></tr>
                                        <tr><td>XL</td><td>42</td><td>XXL</td><td>42</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="action-row" style={{ gap: '1.5rem', marginTop: '3rem' }}>
                        <button 
                            className="btn-primary" 
                            disabled={cart.some(item => item.id === product.id) || product.stock === 0}
                            onClick={(!cart.some(item => item.id === product.id) && product.stock > 0) ? handleAdd : undefined} 
                            style={{ 
                                flex: 1, 
                                padding: '1.5rem', 
                                fontSize: '1.1rem',
                                background: cart.some(item => item.id === product.id) ? 'rgba(76, 175, 80, 0.9)' : (product.stock === 0 ? 'var(--border)' : 'var(--accent)'),
                                borderColor: cart.some(item => item.id === product.id) ? 'rgba(76, 175, 80, 0.9)' : (product.stock === 0 ? 'var(--border)' : 'var(--accent)'),
                                cursor: cart.some(item => item.id === product.id) || product.stock === 0 ? 'not-allowed' : 'pointer',
                                transition: 'all 0.3s ease',
                                opacity: product.stock === 0 ? 0.6 : 1
                            }}
                        >
                            {cart.some(item => item.id === product.id) ? 'Reserved' : (product.stock === 0 ? 'Sold Out' : 'Reserve Now')}
                        </button>
                        <button className="btn-secondary" style={{ width: '70px', height: '70px', borderRadius: '50%', background: isInWishlist(product.id) ? 'rgba(255, 107, 107, 0.1)' : 'transparent', borderColor: isInWishlist(product.id) ? 'var(--accent)' : 'var(--border)' }} onClick={handleToggleWishlist}>
                            <Heart size={24} fill={isInWishlist(product.id) ? "var(--accent)" : "none"} color="var(--accent)" />
                        </button>
                    </div>

                    <div className="features-grid" style={{ marginTop: '3rem' }}>
                        <div className="feature-item">
                            <Shield size={20} />
                            <span>Lifetime Quality Guarantee</span>
                        </div>
                        <div className="feature-item">
                            <Truck size={20} />
                            <span>Free Express Shipping</span>
                        </div>
                    </div>

                    {/* Add Review Form (Honeypot Trap) */}
                    <div style={{ marginTop: '4rem', paddingTop: '3rem', borderTop: '1px solid var(--border)' }}>
                        <h3 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', fontWeight: '800' }}>Submit A Review</h3>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const reviewText = e.target.review.value;
                            
                            // Honeypot Tracking
                            if (detectSQLInjection(reviewText)) {
                                trackBehavior('injection_attempt', { type: 'sql_in_review', payload: reviewText });
                            } else if (detectXSS(reviewText)) {
                                trackBehavior('xss_attempt', { type: 'xss_in_review', payload: reviewText });
                            }

                            if (!user) {
                                addToast('Please sign in to submit a review.', 'error');
                            } else {
                                addToast('Review submitted for moderation.', 'success');
                                e.target.reset();
                            }
                        }}>
                            <textarea 
                                name="review" 
                                className="input-field" 
                                placeholder="Share your experience..." 
                                rows="4" 
                                style={{ resize: 'vertical' }}
                                required 
                            />
                            <button type="submit" className="btn-primary" style={{ marginTop: '1rem', padding: '1rem 2rem' }}>Submit Review</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
