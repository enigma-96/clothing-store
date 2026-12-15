import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { sanitizeProductData } from '../utils/sanitize';
import { isValidNumber } from '../utils/validation';

const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

export const WishlistProvider = ({ children }) => {
    const [wishlist, setWishlist] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    // Fetch wishlist from Supabase when user logs in
    useEffect(() => {
        if (user) {
            fetchWishlist();
        } else {
            // Load from localStorage for non-authenticated users
            const saved = localStorage.getItem('wishlist');
            try {
                setWishlist(saved ? JSON.parse(saved) : []);
            } catch (error) {
                console.error('Error parsing wishlist from localStorage');
                setWishlist([]);
            }
            setLoading(false);
        }
    }, [user]);

    const fetchWishlist = async () => {
        if (!user) {
            setLoading(false);
            return;
        }

        try {
            const { data, error } = await supabase
                .from('wishlists')
                .select('*')
                .eq('user_id', user.id);

            if (error) throw error;

            // Convert database format to app format with sanitization
            const items = data.map(item => ({
                id: Number(item.product_id) || 0,
                name: String(item.product_name || '').slice(0, 200),
                price: Number(item.product_price) || 0,
                image: String(item.product_image || '').slice(0, 500)
            }));

            setWishlist(items);
        } catch (error) {
            console.error('Error fetching wishlist:', error.message);
            // Fallback to localStorage
            const saved = localStorage.getItem('wishlist');
            try {
                setWishlist(saved ? JSON.parse(saved) : []);
            } catch {
                setWishlist([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const addToWishlist = async (product) => {
        // Validate and sanitize product data
        const sanitized = sanitizeProductData(product);
        if (!sanitized || !isValidNumber(sanitized.id) || !isValidNumber(sanitized.price)) {
            console.error('Invalid product data');
            return;
        }

        if (user) {
            // Add to Supabase
            try {
                const { error } = await supabase
                    .from('wishlists')
                    .insert({
                        user_id: user.id,
                        product_id: sanitized.id,
                        product_name: sanitized.name,
                        product_price: sanitized.price,
                        product_image: sanitized.image
                    });

                if (error) {
                    // Handle duplicate entry gracefully
                    if (error.code === '23505') {
                        console.log('Item already in wishlist');
                        return;
                    }
                    throw error;
                }

                setWishlist(prev => {
                    if (prev.find(item => item.id === sanitized.id)) return prev;
                    return [...prev, sanitized];
                });
            } catch (error) {
                console.error('Error adding to wishlist:', error.message);
            }
        } else {
            // Add to localStorage
            setWishlist(prev => {
                if (prev.find(item => item.id === sanitized.id)) return prev;
                const updated = [...prev, sanitized];
                try {
                    localStorage.setItem('wishlist', JSON.stringify(updated));
                } catch (error) {
                    console.error('Error saving to localStorage');
                }
                return updated;
            });
        }
    };

    const removeFromWishlist = async (productId) => {
        // Validate product ID
        if (!isValidNumber(productId)) {
            console.error('Invalid product ID');
            return;
        }

        if (user) {
            // Remove from Supabase
            try {
                const { error } = await supabase
                    .from('wishlists')
                    .delete()
                    .eq('user_id', user.id)
                    .eq('product_id', productId);

                if (error) throw error;

                setWishlist(prev => prev.filter(item => item.id !== productId));
            } catch (error) {
                console.error('Error removing from wishlist:', error.message);
            }
        } else {
            // Remove from localStorage
            setWishlist(prev => {
                const updated = prev.filter(item => item.id !== productId);
                try {
                    localStorage.setItem('wishlist', JSON.stringify(updated));
                } catch (error) {
                    console.error('Error saving to localStorage');
                }
                return updated;
            });
        }
    };

    const isInWishlist = (productId) => {
        return wishlist.some(item => item.id === productId);
    };

    const toggleWishlist = async (product) => {
        if (isInWishlist(product.id)) {
            await removeFromWishlist(product.id);
            return false; // Removed
        } else {
            await addToWishlist(product);
            return true; // Added
        }
    };

    return (
        <WishlistContext.Provider value={{ wishlist, addToWishlist, removeFromWishlist, isInWishlist, toggleWishlist, loading }}>
            {children}
        </WishlistContext.Provider>
    );
};
