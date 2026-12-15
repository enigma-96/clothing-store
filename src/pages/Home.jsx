import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Star, Heart } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { sanitizeText } from '../utils/sanitize';
import { isValidLength } from '../utils/validation';
import { useSecurity } from '../context/SecurityContext';
import { useWishlist } from '../context/WishlistContext';

const HERO_SLIDES = [
    {
        image: "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&q=80&w=2000",
        title: "Effortless \n Style",
        subtitle: "Breathe life into your wardrobe with our latest curated essentials.",
        category: "All"
    },
    {
        image: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&q=80&w=2000",
        title: "Vibrant \n Outerwear",
        subtitle: "Layer up with colors that reflect your inner light.",

        category: "Outerwear"
    },
    {
        image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&q=80&w=2000",
        title: "Spirit \n Footwear",
        subtitle: "Step into comfort with shoes designed for the adventurous soul.",
        category: "Footwear"
    }
];

export default function Home() {
    const { shadowLevel } = useSecurity();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { isInWishlist, toggleWishlist } = useWishlist();
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    // Fixed image utility to ensure variety and loading
    const getProductImage = (product, type = 'front') => {
        if (type === 'side') return `https://images.unsplash.com/photo-${1600000000000 + (product.id * 1000) + 1}?auto=format&fit=crop&q=80&w=800`;
        if (type === 'back') return `https://images.unsplash.com/photo-${1600000000000 + (product.id * 1000) + 2}?auto=format&fit=crop&q=80&w=800`;
        return product.image;
    };

    const mensCollection = PRODUCTS.filter(p => p.gender === 'Men').slice(0, 4);
    const womensCollection = PRODUCTS.filter(p => p.gender === 'Women').slice(0, 4);
    const accessories = PRODUCTS.filter(p => p.category === 'Accessories').slice(0, 4);
    const footwear = PRODUCTS.filter(p => p.category === 'Footwear').slice(0, 4);
    const tops = PRODUCTS.filter(p => p.category === 'Tops').slice(0, 4);
    
    // VERSION: AURA_MODERN_PREMIUM_V5
    const SliderRow = ({ title, products, linkId }) => (
        <div className="slider-row-wrap" id={title.toLowerCase().replace(/\s+/g, '-')}>
            <div className="slider-blur-bg" style={{ backgroundImage: `url(${products[0]?.image})` }}></div>
            <div className="slider-container">
                <div className="slider-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem', padding: '0 4%', position: 'relative', zIndex: 10 }}>
                    <div>
                        <h3 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--accent)', letterSpacing: '-1px', textTransform: 'uppercase', margin: 0 }}>{title}</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                            <div style={{ height: '2px', width: '40px', background: 'var(--accent)', borderRadius: '2px' }}></div>
                        </div>
                    </div>
                    {linkId && (
                        <button 
                            className="btn-primary" 
                            style={{ padding: '0.6rem 1.5rem', fontSize: '0.9rem' }}
                            onClick={() => navigate(`/category/${linkId}`)}
                        >
                            See More
                        </button>
                    )}
                </div>
                
                <div className="horizontal-slider-modern">
                    {products.map((product, index) => {
                        const testId = `product-card-${product.id}`;
                        return (
                            <div 
                                key={product.id} 
                                id={testId}
                                className="modern-card reveal-on-scroll" 
                                onClick={() => navigate(`/product/${product.id}`)}
                                style={{ animationDelay: `${index * 0.05}s`, position: 'relative' }}
                            >
                                <img src={product.image} alt={product.name} className="modern-card-img" style={{ display: 'block' }} />
                                
                                <div className="modern-card-icons">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleWishlist(product);
                                        }}
                                        className="icon-action-btn"
                                        title="Wishlist"
                                    >
                                        <Heart
                                            size={18}
                                            fill={isInWishlist(product.id) ? "var(--accent)" : "none"}
                                            color={isInWishlist(product.id) ? "var(--accent)" : "currentColor"}
                                        />
                                    </button>
                                </div>

                                <div className="modern-card-overlay" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
                                    <div className="modern-card-info">
                                        {product.tag && <span className="modern-card-tag" style={{ fontSize: '0.7rem', padding: '0.4rem 0.8rem', marginBottom: '0.8rem' }}>{product.tag}</span>}
                                        <h3 className="modern-card-title" style={{ fontSize: '1.1rem', marginBottom: '0.2rem' }}>{product.name}</h3>
                                        <p className="modern-card-price" style={{ fontSize: '1rem' }}>${product.price}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );

    return (
        <div style={{ background: 'var(--bg-primary)', minHeight: '100vh', paddingBottom: '5rem', paddingTop: '80px' }}>
            
            {/* Top Promotional Announcement Banner */}
            <div style={{ 
                background: 'linear-gradient(90deg, #ff4e50, #f9d423)', 
                color: '#fff', 
                textAlign: 'center', 
                padding: '0.75rem', 
                fontWeight: '700',
                letterSpacing: '0.5px',
                fontSize: '0.9rem',
                textTransform: 'uppercase',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
            }}>
                🔥 Spring Sale! Use code <span style={{ background: 'rgba(0,0,0,0.2)', padding: '0.2rem 0.6rem', borderRadius: '4px', margin: '0 0.4rem', border: '1px dashed rgba(255,255,255,0.5)' }}>AURA20</span> for 20% off all Outerwear!
            </div>

            <section className="hero-section" style={{ height: '70vh', borderRadius: '0', overflow: 'hidden', background: '#1a1a1a', position: 'relative' }}>
                <div className="hero-overlay" style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    right: 0, 
                    bottom: 0, 
                    background: 'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.6))',
                    zIndex: 1
                }}></div>
                {HERO_SLIDES.map((slide, idx) => (
                    <img 
                        key={idx}
                        src={slide.image} 
                        alt={slide.title} 
                        className="hero-image" 
                        style={{ 
                            opacity: currentSlide === idx ? 1 : 0, 
                            transition: 'opacity 1.2s ease-in-out',
                            backgroundColor: '#1a1a1a',
                            objectFit: 'cover',
                            width: '100%',
                            height: '100%',
                            position: 'absolute',
                            top: 0,
                            left: 0
                        }} 
                    />
                ))}
                <div className="hero-content" style={{ bottom: '15%', zIndex: 2, padding: '0 4%' }}>
                    <h1 className="hero-title" style={{ 
                        whiteSpace: 'pre-line', 
                        fontSize: 'clamp(2.5rem, 8vw, 4rem)',
                        textShadow: '0 10px 30px rgba(0,0,0,0.5)',
                        color: '#ffffff',
                        fontWeight: '800',
                        letterSpacing: '-1px',
                        marginBottom: '1rem'
                    }}>{HERO_SLIDES[currentSlide].title}</h1>
                    <p className="hero-subtitle" style={{ 
                        color: 'rgba(255,255,255,0.9)', 
                        fontSize: '1.1rem', 
                        maxWidth: '500px',
                        fontWeight: '400',
                        textShadow: '0 4px 10px rgba(0,0,0,0.5)'
                    }}>{HERO_SLIDES[currentSlide].subtitle}</p>
                    <button className="btn-primary" style={{ marginTop: '1.5rem', padding: '1rem 2.5rem', fontSize: '0.9rem' }} onClick={() => {
                        const el = document.getElementById('latest-trends');
                        el?.scrollIntoView({ behavior: 'smooth' });
                    }}>View Trends</button>
                </div>
            </section>

            <div id="collection" style={{ marginTop: '2rem' }}>
                <SliderRow title="Women's Collection" products={womensCollection} linkId="women" />
                <SliderRow title="Men's Collection" products={mensCollection} linkId="men" />
                
                {/* Mid-Page Huge Discount Banner */}
                <div style={{ 
                    margin: '4rem 4%', 
                    background: 'url(https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&q=80&w=2000) center/cover', 
                    borderRadius: '20px', 
                    padding: '5rem 2rem',
                    textAlign: 'center',
                    color: 'white',
                    boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(to right, rgba(0,0,0,0.8), rgba(0,0,0,0.4))' }}></div>
                    <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px', margin: '0 auto' }}>
                        <span style={{ display: 'inline-block', background: 'var(--accent)', color: 'white', padding: '0.4rem 1rem', borderRadius: '20px', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '2px' }}>Limited Time Offer</span>
                        <h2 style={{ fontSize: '3rem', marginBottom: '1rem', fontWeight: '800', lineHeight: '1.2', letterSpacing: '-1px' }}>Exclusive Member Discounts</h2>
                        <p style={{ fontSize: '1.2rem', marginBottom: '2.5rem', color: 'rgba(255,255,255,0.9)', fontWeight: '400' }}>Join the AURA Vanguard and receive up to 40% off your first luxury street-wear purchase. Elevate your presence.</p>
                        <button className="btn-primary" onClick={() => navigate('/signup')} style={{ background: 'white', color: 'black', padding: '1.2rem 3rem', fontSize: '1.1rem', border: 'none' }}>Claim Offer Now</button>
                    </div>
                </div>

                <SliderRow title="Aura Accessories" products={accessories} linkId="accessories" />
                <SliderRow title="Vibrant Footwear" products={footwear} linkId="footwear" />
                <SliderRow title="Essential Tops" products={tops} linkId="tops" />
            </div>

            {/* Reviews / Testimonials Section */}
            <section style={{ margin: '6rem 4% 2rem', textAlign: 'center' }}>
                <div style={{ marginBottom: '3rem' }}>
                    <h2 style={{ fontSize: '2.8rem', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-1px' }}>What the Vanguard Says</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginTop: '0.5rem' }}>Real reviews from verified AURA members.</p>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
                    {[
                        { name: "Sarah J.", rating: 5, text: "The quality is simply unmatched. The Vibrant Outerwear keeps me warm while turning heads. It feels completely custom-tailored.", item: "Coral Cloud Puffer" },
                        { name: "Marcus T.", rating: 5, text: "Perfect fit, fast shipping, and the packaging is absolute luxury. Highly recommend the new season combat cargos.", item: "Vibe Cargo Pants" },
                        { name: "Elena R.", rating: 4, text: "Absolutely in love with the aesthetics. The fabric feels like a second skin and it bridges the gap between streetwear and high fashion.", item: "Cloud Cotton Tee" }
                    ].map((review, idx) => (
                        <div key={idx} className="modern-card" style={{ background: 'var(--bg-secondary)', padding: '2.5rem 2rem', borderRadius: '20px', border: '1px solid var(--border)', textAlign: 'left', boxShadow: '0 10px 30px rgba(0,0,0,0.03)' }}>
                            <div style={{ display: 'flex', gap: '0.3rem', marginBottom: '1.5rem' }}>
                                {[...Array(5)].map((_, i) => <Star key={i} size={18} fill={i < review.rating ? "var(--accent)" : "none"} color={i < review.rating ? "var(--accent)" : "var(--border)"} />)}
                            </div>
                            <p style={{ fontSize: '1.1rem', fontStyle: 'italic', marginBottom: '2rem', color: 'var(--text-primary)', lineHeight: '1.6' }}>"{review.text}"</p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                                <div>
                                    <span style={{ fontWeight: 'bold', color: 'var(--text-primary)', display: 'block', marginBottom: '0.2rem' }}>{review.name}</span>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Verified Buyer</span>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--accent)', fontWeight: '600', textTransform: 'uppercase' }}>{review.item}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
