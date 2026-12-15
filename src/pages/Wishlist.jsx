import { useNavigate } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Trash2, ShoppingBag } from 'lucide-react';

export default function Wishlist() {
    const { wishlist, removeFromWishlist } = useWishlist();
    const { addToCart } = useCart();
    const { addToast } = useToast();
    const navigate = useNavigate();

    const handleAddToCart = (product) => {
        addToCart(product);
        addToast('Added to cart!', 'success');
    };

    return (
        <div className="page-container">
            <h1 className="hero-title" style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>Your Wishlist</h1>

            {wishlist.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem' }}>
                    <h2 style={{ marginBottom: '1rem' }}>Your wishlist is empty</h2>
                    <button className="btn-primary" onClick={() => navigate('/')}>Continue Shopping</button>
                </div>
            ) : (
                <div className="grid">
                    {wishlist.map(product => (
                        <div key={product.id} className="card">
                            <div style={{ position: 'relative', height: '200px', overflow: 'hidden' }}>
                                <img
                                    src={product.image}
                                    alt={product.name}
                                    className="card-img"
                                    onClick={() => navigate(`/product/${product.id}`)}
                                    style={{ cursor: 'pointer' }}
                                />
                                <button
                                    onClick={() => removeFromWishlist(product.id)}
                                    style={{
                                        position: 'absolute',
                                        top: '1rem',
                                        right: '1rem',
                                        background: 'rgba(0,0,0,0.7)',
                                        border: 'none',
                                        borderRadius: '50%',
                                        width: '35px',
                                        height: '35px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        backdropFilter: 'blur(5px)'
                                    }}
                                >
                                    <Trash2 size={16} color="#ff4444" />
                                </button>
                            </div>

                            <div className="card-info">
                                <h3 className="card-title">{product.name}</h3>
                                <p className="card-price">${product.price}</p>

                                <button
                                    className="btn-primary"
                                    style={{ width: '100%', marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                    onClick={() => handleAddToCart(product)}
                                >
                                    <ShoppingBag size={18} /> Add to Cart
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
