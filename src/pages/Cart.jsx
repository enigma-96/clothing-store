import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ArrowLeft, X } from 'lucide-react';

export default function Cart() {
    const navigate = useNavigate();
    const { cart, removeFromCart, updateQuantity, cartTotal } = useCart();
    const { user } = useAuth();
    const { addToast } = useToast();

    const handleCheckout = () => {
        if (!user) {
            addToast('Please sign in to proceed to checkout', 'error');
            navigate('/login');
            return;
        }
        navigate('/checkout');
    };

    return (
        <div className="page-container">
            <button className="btn-back" onClick={() => navigate('/')}><ArrowLeft size={20} /> Back</button>
            <h1>Your Cart</h1>
            {cart.length === 0 ? (
                <p>Your cart is empty. Go shopping!</p>
            ) : (
                <div className="cart-list">
                    {cart.map((item) => (
                        <div key={item.id} className="cart-item">
                            <img src={item.image} alt={item.name} />
                            <div style={{ flex: 1 }}>
                                <h3>{item.name}</h3>
                                <p style={{ color: 'var(--accent)', fontWeight: '600' }}>${item.price} each</p>
                                <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginTop: '10px' }}>
                                    <button 
                                        onClick={() => updateQuantity(item.id, -1)} 
                                        style={{ width: '30px', height: '30px', background: 'var(--accent)', border: 'none', borderRadius: '5px', color: 'white', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                    >-</button>
                                    <span style={{ fontSize: '1.1rem', fontWeight: '600' }}>{item.quantity}</span>
                                    <button 
                                        onClick={() => updateQuantity(item.id, 1)} 
                                        style={{ width: '30px', height: '30px', background: 'var(--accent)', border: 'none', borderRadius: '5px', color: 'white', cursor: 'pointer', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                    >+</button>
                                </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '15px' }}>
                                <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>${(item.price * item.quantity).toFixed(2)}</span>
                                <button className="btn-remove" onClick={() => removeFromCart(item.id)}><X size={20} /></button>
                            </div>
                        </div>
                    ))}
                    <div className="cart-total">
                        <h2>Total: ${cartTotal.toFixed(2)}</h2>
                        <button className="btn-primary" onClick={handleCheckout}>Checkout</button>
                    </div>
                </div>
            )}
        </div>
    );
}
