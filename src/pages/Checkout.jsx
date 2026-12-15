import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrderContext';
import { useSecurity } from '../context/SecurityContext';
import { useCoupon } from '../context/CouponContext';
import { useToast } from '../context/ToastContext';
import { ArrowLeft, CheckCircle, Tag } from 'lucide-react';
import { detectSQLInjection } from '../utils/behaviorScoring';
import { tokenizePayment } from '../lib/paymentGateway';

export default function Checkout() {
    const navigate = useNavigate();
    const { cart, cartTotal, clearCart } = useCart();
    const { user } = useAuth();
    const { createOrder } = useOrders();
    const { trackBehavior } = useSecurity();
    const { validateCoupon, coupons } = useCoupon();
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [complete, setComplete] = useState(false);
    const [cardNumber, setCardNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [cvc, setCvc] = useState('');
    const [paypalEmail, setPaypalEmail] = useState('');
    const [cryptoHash, setCryptoHash] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('card');
    const [promoCode, setPromoCode] = useState('');
    const [activeCoupon, setActiveCoupon] = useState(null);
    const [showOffers, setShowOffers] = useState(false);
    
    // Filter currently active and valid coupons for display
    const activeOffers = coupons.filter(c => {
        const now = new Date();
        const from = new Date(c.valid_from);
        const until = new Date(c.valid_until);
        return c.is_active && now >= from && now <= until && (!c.usage_limit || c.usage_count < c.usage_limit);
    });

    const discountAmount = activeCoupon ? (cartTotal * (activeCoupon.discount_percent / 100)) : 0;
    const finalTotal = cartTotal - discountAmount;

    // Redirect to login if not authenticated
    if (!user) {
        navigate('/login');
        return null;
    }

    const [isProcessing, setIsProcessing] = useState(false);
    const [cooldown, setCooldown] = useState(false);

    const handlePayment = async (e) => {
        if (e) e.preventDefault();
        if (isProcessing || cooldown || !paymentMethod) return;

        setIsProcessing(true);
        setLoading(true);

        try {
            // 1. PCI DSS Simulation: Tokenization Step
            let paymentDetails = {};
            if (paymentMethod === 'card') {
                paymentDetails = { cardNumber, expiry, cvc };
            } else if (paymentMethod === 'paypal') {
                paymentDetails = { email: paypalEmail };
            } else if (paymentMethod === 'crypto') {
                paymentDetails = { txHash: cryptoHash };
            }

            const tokenResult = await tokenizePayment(paymentDetails, paymentMethod);
            
            if (!tokenResult.success) {
                alert('Payment verification failed. Access Restricted.');
                setCooldown(true);
                setTimeout(() => setCooldown(false), 5000); // 5s lockout after failure
                return;
            }

            // 2. Submit order with the verified token
            const result = await createOrder(cart, finalTotal, tokenResult.token);
            
            if (result.success) {
                clearCart();
                setComplete(true);
            } else {
                alert('Order Error: ' + result.error);
                setCooldown(true);
                setTimeout(() => setCooldown(false), 3000); // 3s lockout after logic error
            }
        } catch (err) {
            console.error('Payment flow failed:', err);
            alert('A system error occurred during payment processing.');
        } finally {
            setLoading(false);
            setIsProcessing(false);
            // Always set a small cooldown to prevent accidental double-clicks
            if (!cooldown) {
                setCooldown(true);
                setTimeout(() => setCooldown(false), 2000);
            }
        }
    };

    if (complete) {
        return (
            <div className="page-container centered" style={{ textAlign: 'center' }}>
                <CheckCircle size={100} color="#b829e3" style={{ marginBottom: '2rem' }} />
                <h1>Order Confirmed!</h1>
                <p style={{ color: '#a0a0a0', marginBottom: '2rem' }}>Your cyber-gear is being synthesized. Detection ID: #X99-22</p>
                <button className="btn-primary" onClick={() => navigate('/')}>Return to Base</button>
            </div>
        );
    }

    if (cart.length === 0) {
        return (
            <div className="page-container centered">
                <h2>Your cart is empty. Nothing to checkout.</h2>
                <button className="btn-primary" onClick={() => navigate('/')} style={{ marginTop: '1rem' }}>Go Shopping</button>
            </div>
        )
    }

    return (
        <div className="page-container">
            <button className="btn-back" onClick={() => navigate('/cart')}><ArrowLeft size={20} /> Back to Cart</button>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '3rem', marginTop: '2rem' }}>

                {/* Form */}
                <div>
                    <h2 className="section-header" style={{ fontSize: '1.8rem' }}>Shipping Protocols</h2>
                    <form onSubmit={handlePayment}>
                        <input type="text" placeholder="Sector / Address" className="input-field" required />
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <input type="text" placeholder="City" className="input-field" required />
                            <input type="text" placeholder="Zip Code" className="input-field" required />
                        </div>

                        <h2 className="section-header" style={{ fontSize: '1.8rem', marginTop: '2rem' }}>Secure Payment Gateway</h2>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>🛡️ All transactions are tokenized and processed via encrypted channels (PCI DSS Compliant Simulation).</p>
                        
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
                            <div 
                                onClick={() => setPaymentMethod('card')}
                                style={{ flex: '1 1 100px', padding: '1rem', border: `2px solid ${paymentMethod === 'card' ? 'var(--accent)' : 'var(--border)'}`, borderRadius: '10px', cursor: 'pointer', textAlign: 'center', background: paymentMethod === 'card' ? 'rgba(0,0,0,0.02)' : 'transparent', transition: 'all 0.2s' }}
                            >
                                <strong style={{ color: paymentMethod === 'card' ? 'var(--accent)' : 'inherit' }}>Credit Card</strong>
                            </div>
                            <div 
                                onClick={() => setPaymentMethod('paypal')}
                                style={{ flex: '1 1 100px', padding: '1rem', border: `2px solid ${paymentMethod === 'paypal' ? 'var(--accent)' : 'var(--border)'}`, borderRadius: '10px', cursor: 'pointer', textAlign: 'center', background: paymentMethod === 'paypal' ? 'rgba(0,0,0,0.02)' : 'transparent', transition: 'all 0.2s' }}
                            >
                                <strong style={{ color: paymentMethod === 'paypal' ? 'var(--accent)' : 'inherit' }}>PayPal</strong>
                            </div>
                            <div 
                                onClick={() => setPaymentMethod('crypto')}
                                style={{ flex: '1 1 100px', padding: '1rem', border: `2px solid ${paymentMethod === 'crypto' ? 'var(--accent)' : 'var(--border)'}`, borderRadius: '10px', cursor: 'pointer', textAlign: 'center', background: paymentMethod === 'crypto' ? 'rgba(0,0,0,0.02)' : 'transparent', transition: 'all 0.2s' }}
                            >
                                <strong style={{ color: paymentMethod === 'crypto' ? 'var(--accent)' : 'inherit' }}>Crypto</strong>
                            </div>
                        </div>

                        {paymentMethod === 'card' && (
                            <div className="payment-details-card" style={{ animation: 'fadeIn 0.3s ease-out' }}>
                                <input type="text" placeholder="Card Number (4242...)" className="input-field" required value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} />
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <input type="text" placeholder="MM/YY" className="input-field" required value={expiry} onChange={(e) => setExpiry(e.target.value)} />
                                    <input type="text" placeholder="CVC" className="input-field" required value={cvc} onChange={(e) => setCvc(e.target.value)} />
                                </div>
                            </div>
                        )}

                        {paymentMethod === 'paypal' && (
                            <div style={{ padding: '2rem', border: '1px solid var(--border)', borderRadius: '10px', animation: 'fadeIn 0.3s ease-out', background: 'rgba(0,0,0,0.02)' }}>
                                <input type="email" placeholder="PayPal Email" className="input-field" required value={paypalEmail} onChange={(e) => setPaypalEmail(e.target.value)} />
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>You will be prompted for secure mock-authorization upon clicking buy.</p>
                            </div>
                        )}

                        {paymentMethod === 'crypto' && (
                            <div style={{ padding: '1.5rem', border: '1px solid var(--border)', borderRadius: '10px', animation: 'fadeIn 0.3s ease-out', background: 'rgba(0,0,0,0.02)' }}>
                                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem' }}>Send <strong>{(cartTotal / 65000).toFixed(5)} BTC</strong> to the address below, then provide the TX Hash:</p>
                                <code style={{ display: 'block', padding: '1rem', background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: '5px', wordBreak: 'break-all', fontSize: '0.8rem', marginBottom: '1rem' }}>
                                    1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa
                                </code>
                                <input type="text" placeholder="Transaction Hash (TxID)" className="input-field" required value={cryptoHash} onChange={(e) => setCryptoHash(e.target.value)} />
                            </div>
                        )}

                        <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '2.5rem', padding: '1.2rem', fontSize: '1.1rem', fontWeight: 'bold' }} disabled={loading}>
                            {loading ? '🔐 Verifying Transaction...' : `Complete Payment - $${cartTotal}`}
                        </button>
                    </form>
                </div>

                {/* Order Summary */}
                <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '15px', height: 'fit-content', border: '1px solid var(--border)' }}>
                    <h3 style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>Order Summary</h3>
                    {cart.map((item, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>{item.name}</span>
                            <span>${item.price}</span>
                        </div>
                    ))}
                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                            <span>Subtotal</span>
                            <span>${cartTotal.toFixed(2)}</span>
                        </div>
                        {activeCoupon && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', marginBottom: '0.5rem' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Tag size={14} /> Discount ({activeCoupon.code})</span>
                                <span>-${discountAmount.toFixed(2)}</span>
                            </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--accent)', marginTop: '0.5rem' }}>
                            <span>Total</span>
                            <span>${finalTotal.toFixed(2)}</span>
                        </div>
                    </div>

                    {/* Promo Code Section */}
                    <div style={{ marginTop: '2rem', borderTop: '1px dashed var(--border)', paddingTop: '1.5rem' }}>
                        <h4 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--text-primary)' }}>Promo Code or Gift Card</h4>
                        {activeCoupon ? (
                            <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '1rem', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #10b981' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#10b981' }}>
                                    <Tag size={18} />
                                    <span style={{ fontWeight: '600' }}>{activeCoupon.code} Applied!</span>
                                </div>
                                <button 
                                    onClick={() => setActiveCoupon(null)}
                                    style={{ background: 'none', border: 'none', color: '#10b981', cursor: 'pointer', fontWeight: 'bold' }}
                                >
                                    Remove
                                </button>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input 
                                    type="text" 
                                    placeholder="Enter code" 
                                    className="input-field" 
                                    style={{ margin: 0, padding: '0.8rem' }}
                                    value={promoCode}
                                    onChange={(e) => setPromoCode(e.target.value)}
                                />
                                <button 
                                    type="button" 
                                    className="btn-primary" 
                                    style={{ padding: '0 1.5rem', background: '#333', borderColor: '#333' }}
                                    onClick={async () => {
                                        if (detectSQLInjection(promoCode)) {
                                            trackBehavior('injection_attempt', { type: 'sql_in_promo', payload: promoCode });
                                        }
                                        
                                        const result = await validateCoupon(promoCode);
                                        if (result.valid) {
                                            setActiveCoupon(result.coupon);
                                            addToast(`Coupon ${result.coupon.code} applied!`, 'success');
                                            setPromoCode('');
                                        } else {
                                            addToast(result.message, 'error');
                                        }
                                    }}
                                >
                                    Apply
                                </button>
                            </div>
                        )}

                        {/* View Active Offers */}
                        {activeOffers.length > 0 && (
                            <div style={{ marginTop: '1rem' }}>
                                <button 
                                    type="button"
                                    onClick={() => setShowOffers(!showOffers)}
                                    style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.85rem', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                                >
                                    {showOffers ? 'Hide available offers' : 'View active offers'}
                                </button>
                                
                                {showOffers && (
                                    <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', animation: 'fadeIn 0.2s ease-out' }}>
                                        {activeOffers.map(offer => (
                                            <div 
                                                key={offer.id}
                                                onClick={() => {
                                                    setActiveCoupon(offer);
                                                    setShowOffers(false);
                                                    addToast(`Offer ${offer.code} applied!`, 'success');
                                                }}
                                                style={{ 
                                                    padding: '0.75rem', 
                                                    border: '1px dashed var(--accent)', 
                                                    borderRadius: '8px', 
                                                    cursor: 'pointer', 
                                                    background: 'rgba(184, 41, 227, 0.05)',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center'
                                                }}
                                            >
                                                <div>
                                                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-primary)' }}>{offer.code}</div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{offer.discount_percent}% Discount</div>
                                                </div>
                                                <Tag size={14} color="var(--accent)" />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
