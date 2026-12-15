import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { PRODUCTS as INITIAL_PRODUCTS } from '../data/products';

const ProductContext = createContext();

export function ProductProvider({ children }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .order('id', { ascending: true });

            if (error) throw error;

            if (data && data.length > 0) {
                setProducts(data);
            } else {
                // Fallback to initial data if DB is empty, or keep empty
                console.log('No products found in DB.');
                setProducts([]);
            }
        } catch (err) {
            console.error('Error fetching products:', err.message);
            setError(err.message);
            // Fallback for dev/demo if DB fails or is empty? 
            // setProducts(INITIAL_PRODUCTS); 
            // Better not to automatically fallback silently to static data if we want to enforce migration.
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    // Admin function to refresh data after edits
    const refreshProducts = () => fetchProducts();

    return (
        <ProductContext.Provider value={{ products, loading, error, refreshProducts }}>
            {children}
        </ProductContext.Provider>
    );
}

export const useProducts = () => useContext(ProductContext);
