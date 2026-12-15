import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { PRODUCTS } from '../data/products';
import ProductCard from '../components/ProductCard';

export default function Category() {
    const { id } = useParams(); // 'men', 'women', 'outerwear', 'tops', 'bottoms', 'footwear', 'accessories'
    
    // Derived raw un-filtered list from URL parameter
    const baseProducts = useMemo(() => {
        if (!id) return PRODUCTS;
        const normalized = id.toLowerCase();
        if (normalized === 'men') return PRODUCTS.filter(p => p.gender === 'Men');
        if (normalized === 'women') return PRODUCTS.filter(p => p.gender === 'Women');
        if (['outerwear', 'tops', 'bottoms', 'footwear', 'accessories'].includes(normalized)) {
            return PRODUCTS.filter(p => p.category.toLowerCase() === normalized);
        }
        return PRODUCTS; // fallback to all
    }, [id]);

    // Extract available filter options securely
    const availableBrands = [...new Set(baseProducts.map(p => p.brand).filter(Boolean))];
    const availableSubCategories = [...new Set(baseProducts.map(p => p.subCategory).filter(Boolean))];

    // Filter states
    const [selectedBrands, setSelectedBrands] = useState([]);
    const [selectedSubCats, setSelectedSubCats] = useState([]);
    const [maxPrice, setMaxPrice] = useState(1500);

    // Reset filters when changing main category
    useEffect(() => {
        setSelectedBrands([]);
        setSelectedSubCats([]);
        setMaxPrice(1500);
        window.scrollTo(0, 0);
    }, [id]);

    const handleFilterChange = (state, setState, value, isChecked) => {
        if (isChecked) {
            setState([...state, value]);
        } else {
            setState(state.filter(v => v !== value));
        }
    };

    // Final filtered list
    const filteredProducts = useMemo(() => {
        let list = baseProducts;
        
        if (selectedBrands.length > 0) {
            list = list.filter(p => selectedBrands.includes(p.brand));
        }
        if (selectedSubCats.length > 0) {
            list = list.filter(p => selectedSubCats.includes(p.subCategory));
        }
        list = list.filter(p => p.price <= maxPrice);

        return list;
    }, [baseProducts, selectedBrands, selectedSubCats, maxPrice]);

    return (
        <div className="page-container" style={{ paddingTop: '80px', minHeight: '100vh', background: 'var(--bg-primary)' }}>
            <div style={{ padding: '3rem 4%', borderBottom: '1px solid var(--border)', background: 'var(--bg-secondary)' }}>
                <h1 style={{ fontSize: '3rem', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--text-primary)' }}>
                    {id ? id.replace('-', ' ') : 'All Products'}
                </h1>
                <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1.1rem' }}>
                    Showing {filteredProducts.length} items
                </p>
            </div>

            <div style={{ display: 'flex', gap: '3rem', padding: '3rem 4%' }}>
                {/* Sidebar Filters */}
                <aside style={{ width: '250px', flexShrink: 0 }} className="category-sidebar">
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', borderBottom: '2px solid var(--accent)', paddingBottom: '0.5rem' }}>Filters</h3>
                    
                    {/* Price Filter */}
                    <div style={{ marginBottom: '2rem' }}>
                        <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Max Price: ${maxPrice}</h4>
                        <input 
                            type="range" 
                            min="10" 
                            max="1500" 
                            value={maxPrice} 
                            onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                            style={{ width: '100%', accentColor: 'var(--accent)' }}
                        />
                    </div>

                    {/* Sub-Category Filter */}
                    {availableSubCategories.length > 0 && (
                        <div style={{ marginBottom: '2rem' }}>
                            <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Categories</h4>
                            {availableSubCategories.map(sub => (
                                <label key={sub} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={selectedSubCats.includes(sub)}
                                        onChange={(e) => handleFilterChange(selectedSubCats, setSelectedSubCats, sub, e.target.checked)}
                                        style={{ accentColor: 'var(--accent)', width: '18px', height: '18px' }}
                                    />
                                    <span style={{ fontSize: '0.95rem' }}>{sub}</span>
                                </label>
                            ))}
                        </div>
                    )}

                    {/* Brand Filter */}
                    {availableBrands.length > 0 && (
                        <div style={{ marginBottom: '2rem' }}>
                            <h4 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Brands</h4>
                            {availableBrands.map(brand => (
                                <label key={brand} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={selectedBrands.includes(brand)}
                                        onChange={(e) => handleFilterChange(selectedBrands, setSelectedBrands, brand, e.target.checked)}
                                        style={{ accentColor: 'var(--accent)', width: '18px', height: '18px' }}
                                    />
                                    <span style={{ fontSize: '0.95rem' }}>{brand}</span>
                                </label>
                            ))}
                        </div>
                    )}

                    <button 
                        className="btn-secondary" 
                        style={{ width: '100%' }}
                        onClick={() => { setSelectedBrands([]); setSelectedSubCats([]); setMaxPrice(1500); }}
                    >
                        Clear Filters
                    </button>
                </aside>

                {/* Product Grid */}
                <div style={{ flex: 1 }}>
                    {filteredProducts.length === 0 ? (
                        <div style={{ padding: '5rem', textAlign: 'center', background: 'var(--bg-secondary)', borderRadius: '15px' }}>
                            <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>No products found</h3>
                            <p style={{ color: 'var(--text-secondary)' }}>Try adjusting your filters to find what you're looking for.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '2rem' }}>
                            {filteredProducts.map(product => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
            
            <style>{`
                @media (max-width: 900px) {
                    .category-sidebar { display: none; } /* On mobile, we would use a slide-out drawer, but ignoring for brevity */
                }
            `}</style>
        </div>
    );
}
