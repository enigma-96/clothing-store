import { Facebook, Twitter, Instagram, Mail, Phone, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Footer() {
    const navigate = useNavigate();

    return (
        <footer style={{
            background: 'var(--bg-secondary)',
            padding: '4rem 2rem 2rem',
            borderTop: '1px solid var(--border)',
            marginTop: 'auto'
        }}>
            <div style={{
                maxWidth: '1200px',
                margin: '0 auto',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '3rem'
            }}>
                {/* Brand */}
                <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: '800', letterSpacing: '4px', marginBottom: '1rem' }}>
                        AURA
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                        Defining the aesthetic of the modern era. Sustainable, high-vibe fashion for the conscious trendsetter.
                    </p>
                </div>

                {/* Quick Links */}
                <div>
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>Shop</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <span onClick={() => navigate('/#collection')} style={{ color: 'var(--text-secondary)', cursor: 'pointer', transition: 'color 0.3s' }} className="footer-link">New Arrivals</span>
                        <span onClick={() => navigate('/#collection')} style={{ color: 'var(--text-secondary)', cursor: 'pointer', transition: 'color 0.3s' }} className="footer-link">Best Sellers</span>
                        <span onClick={() => navigate('/#collection')} style={{ color: 'var(--text-secondary)', cursor: 'pointer', transition: 'color 0.3s' }} className="footer-link">Accessories</span>
                        <span onClick={() => navigate('/#collection')} style={{ color: 'var(--text-secondary)', cursor: 'pointer', transition: 'color 0.3s' }} className="footer-link">Active Wear</span>
                    </div>
                </div>

                {/* Support */}
                <div>
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>Support</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        <span style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>Order Status</span>
                        <span style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>Shipping & Returns</span>
                        <span style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>Size Guide</span>
                        <span style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}>FAQ</span>
                    </div>
                </div>

                {/* Contact */}
                <div>
                    <h3 style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>Contact</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <MapPin size={18} color="var(--accent)" />
                            <span>Aura Lifestyle Studio, Paris</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <Phone size={18} color="var(--accent)" />
                            <span>+1 (555) 098-2077</span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <Mail size={18} color="var(--accent)" />
                            <span>contact@aura-fashion.com</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                        <Facebook size={20} style={{ cursor: 'pointer' }} color="#a0a0a0" />
                        <Twitter size={20} style={{ cursor: 'pointer' }} color="#a0a0a0" />
                        <Instagram size={20} style={{ cursor: 'pointer' }} color="#a0a0a0" />
                    </div>
                </div>
            </div>

            <div style={{
                borderTop: '1px solid rgba(255,255,255,0.05)',
                marginTop: '3rem',
                paddingTop: '2rem',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem'
            }}>
                <p>&copy; 2026 AURA Fashion. All rights reserved. Crafted with high vibes.</p>
                {/* Ghost Link for Bots */}
                <a href="/admin-old" style={{ opacity: 0, position: 'absolute', pointerEvents: 'none' }} tabIndex="-1">Staff Login</a>
            </div>
        </footer>
    );
}
