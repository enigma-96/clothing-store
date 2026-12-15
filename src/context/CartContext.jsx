import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export function CartProvider({ children }) {
    const [cart, setCart] = useState(() => {
        try {
            const storedCart = localStorage.getItem('cyberwear_cart');
            if (storedCart) {
                const parsedCart = JSON.parse(storedCart);
                return parsedCart.map(item => ({...item, quantity: item.quantity || 1}));
            }
        } catch (e) {
            console.error('Failed to parse cart from storage', e);
        }
        return [];
    });
    const { user, loading: authLoading } = useAuth();
    const [isCartOpen, setIsCartOpen] = useState(false);

    // Persist cart ONLY for logged-in users
    useEffect(() => {
        if (!authLoading && user) {
            localStorage.setItem('cyberwear_cart', JSON.stringify(cart));
        } else if (!authLoading && !user) {
            localStorage.removeItem('cyberwear_cart');
        }
    }, [cart, user, authLoading]);

    // Clear cart on logout
    useEffect(() => {
        if (!authLoading && !user) {
            setCart([]);
        }
    }, [user, authLoading]);

    const addToCart = (product) => {
        setCart(prev => {
            const existingIndex = prev.findIndex(item => item.id === product.id);
            if (existingIndex >= 0) {
                const newCart = [...prev];
                newCart[existingIndex].quantity += 1;
                return newCart;
            }
            return [...prev, { ...product, quantity: 1 }];
        });
        setIsCartOpen(true);
    };

    const removeFromCart = (productId) => {
        setCart(prev => prev.filter(item => item.id !== productId));
    };

    const updateQuantity = (productId, delta) => {
        setCart(prev => {
            return prev.map(item => {
                if (item.id === productId) {
                    const newQty = item.quantity + delta;
                    if (newQty <= 0) return null;
                    return { ...item, quantity: newQty };
                }
                return item;
            }).filter(Boolean);
        });
    };

    const clearCart = () => setCart([]);

    const toggleCart = () => setIsCartOpen(!isCartOpen);

    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    return (
        <CartContext.Provider value={{
            cart,
            addToCart,
            removeFromCart,
            updateQuantity,
            clearCart,
            cartTotal,
            isCartOpen,
            setIsCartOpen,
            toggleCart
        }}>
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);
