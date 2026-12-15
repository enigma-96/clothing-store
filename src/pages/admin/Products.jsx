import { useState } from 'react';
import { useProducts } from '../../context/ProductContext';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { Plus, Pencil, Trash2, X, Search, Package } from 'lucide-react';

export default function Products() {
    const { products, refreshProducts } = useProducts();
    const { addToast } = useToast();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    // Theme Variables
    const bgApp = isDark ? '#0f172a' : '#f1f5f9';
    const bgPanel = isDark ? '#1e293b' : '#fff';
    const borderCol = isDark ? '#334155' : '#e2e8f0';
    const textBrand = isDark ? '#f8fafc' : '#0f172a';
    const textMuted = isDark ? '#94a3b8' : '#64748b';
    const bgHeader = isDark ? '#0f172a' : '#f8fafc';
    const textBase = isDark ? '#cbd5e1' : '#334155';
    const shadowClass = isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.06)';
    const rowHoverBg = isDark ? '#334155' : '#fafbff';
    const inputBg = isDark ? '#0f172a' : '#f8fafc';

    const pageStyle = {
        background: bgApp, minHeight: '100%', padding: '2rem 2.5rem',
        fontFamily: "'Inter', -apple-system, sans-serif", transition: 'background-color 0.3s ease'
    };
    const panelStyle = {
        background: bgPanel, border: `1px solid ${borderCol}`,
        borderRadius: 12, overflow: 'hidden',
        boxShadow: shadowClass, transition: 'background-color 0.3s ease, border-color 0.3s ease'
    };
    const thStyle = {
        padding: '0.9rem 1.25rem', fontSize: '0.7rem', fontWeight: 700,
        textTransform: 'uppercase', letterSpacing: '0.07em', color: textMuted,
        background: bgHeader, borderBottom: `2px solid ${borderCol}`, textAlign: 'left', whiteSpace: 'nowrap',
        transition: 'background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease'
    };
    const tdStyle = { 
        padding: '0.875rem 1.25rem', borderBottom: `1px solid ${borderCol}`, color: textBase, fontSize: '0.875rem',
        transition: 'border-color 0.3s ease, color 0.3s ease'
    };

    const inputStyle = {
        width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.875rem',
        background: inputBg, border: `1px solid ${borderCol}`, borderRadius: 8,
        fontSize: '0.875rem', color: textBrand, fontFamily: 'inherit',
        outline: 'none', transition: 'border-color 0.18s, background-color 0.3s ease, color 0.3s ease'
    };

    const filteredProducts = products.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this product?')) return;
        try {
            const { error } = await supabase.from('products').delete().eq('id', id);
            if (error) throw error;
            addToast('Product deleted', 'success');
            refreshProducts();
        } catch (err) {
            addToast('Error deleting product', 'error');
        }
    };

    return (
        <div style={pageStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.03em', color: textBrand, transition: 'color 0.3s ease' }}>Products</h1>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.875rem', color: textMuted, transition: 'color 0.3s ease' }}>{products.length} items in catalog</p>
                </div>
                <button
                    onClick={() => { setEditingProduct(null); setIsModalOpen(true); }}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        color: '#fff', border: 'none', borderRadius: 8,
                        padding: '0.65rem 1.25rem', fontWeight: 600, fontSize: '0.875rem',
                        cursor: 'pointer', boxShadow: '0 2px 6px rgba(99,102,241,0.35)',
                        fontFamily: 'inherit'
                    }}
                >
                    <Plus size={18} /> Add Product
                </button>
            </div>

            {/* Search */}
            <div style={{ marginBottom: '1.25rem', position: 'relative', maxWidth: 380 }}>
                <Search size={16} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: textMuted }} />
                <input
                    type="text" placeholder="Search products..." value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    style={{ ...inputStyle, paddingLeft: '2.5rem', boxShadow: isDark ? 'none' : '0 1px 2px rgba(0,0,0,0.04)' }}
                />
            </div>

            <div style={panelStyle}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr>
                            <th style={thStyle}>Image</th>
                            <th style={thStyle}>Name</th>
                            <th style={thStyle}>Category</th>
                            <th style={thStyle}>Price</th>
                            <th style={{ ...thStyle, textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredProducts.map(product => (
                            <tr key={product.id}
                                onMouseEnter={e => e.currentTarget.style.background = rowHoverBg}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                style={{ transition: 'background-color 0.2s' }}
                            >
                                <td style={tdStyle}>
                                    <img
                                        src={product.image} alt={product.name}
                                        style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, border: `1px solid ${borderCol}` }}
                                    />
                                </td>
                                <td style={{ ...tdStyle, fontWeight: 600, color: textBrand }}>{product.name}</td>
                                <td style={tdStyle}>
                                    <span style={{ 
                                        background: isDark ? 'rgba(99, 102, 241, 0.2)' : '#eef2ff', 
                                        color: isDark ? '#a5b4fc' : '#4338ca', 
                                        fontWeight: 600, fontSize: '0.72rem', padding: '0.2rem 0.6rem', borderRadius: 999, 
                                        border: `1px solid ${isDark ? '#4f46e5' : '#c7d2fe'}`,
                                        transition: 'all 0.3s ease'
                                    }}>
                                        {product.category}
                                    </span>
                                </td>
                                <td style={{ ...tdStyle, fontWeight: 600 }}>${product.price}</td>
                                <td style={{ ...tdStyle, textAlign: 'right' }}>
                                    <button
                                        onClick={() => { setEditingProduct(product); setIsModalOpen(true); }}
                                        style={{ background: 'none', border: 'none', color: '#6366f1', cursor: 'pointer', padding: '0.25rem', marginRight: '0.5rem' }}
                                    >
                                        <Pencil size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(product.id)}
                                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '0.25rem' }}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {filteredProducts.length === 0 && (
                    <div style={{ padding: '2.5rem', textAlign: 'center', color: textMuted, fontSize: '0.9rem', transition: 'color 0.3s ease' }}>No products found.</div>
                )}
            </div>

            {isModalOpen && (
                <ProductFormModal
                    product={editingProduct}
                    onClose={() => setIsModalOpen(false)}
                    refresh={refreshProducts}
                    addToast={addToast}
                    isDark={isDark}
                />
            )}
        </div>
    );
}

function ProductFormModal({ product, onClose, refresh, addToast, isDark }) {
    const [formData, setFormData] = useState({
        name: product?.name || '',
        price: product?.price || '',
        category: product?.category || '',
        image: product?.image || '',
        description: product?.description || '',
        tag: product?.tag || ''
    });
    const [loading, setLoading] = useState(false);

    // Theme Variables for Modal
    const bgModal = isDark ? '#1e293b' : '#fff';
    const borderCol = isDark ? '#334155' : '#e2e8f0';
    const textBrand = isDark ? '#f8fafc' : '#0f172a';
    const textMuted = isDark ? '#94a3b8' : '#94a3b8';
    const inputBg = isDark ? '#0f172a' : '#f8fafc';

    const modalInputStyle = {
        width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.875rem',
        background: inputBg, border: `1px solid ${borderCol}`, borderRadius: 8,
        fontSize: '0.875rem', color: textBrand, fontFamily: 'inherit',
        outline: 'none', transition: 'border-color 0.18s, background-color 0.3s ease, color 0.3s ease'
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (product?.id) {
                const { error } = await supabase.from('products').update(formData).eq('id', product.id);
                if (error) throw error;
                addToast('Product updated!', 'success');
            } else {
                const { error } = await supabase.from('products').insert([formData]);
                if (error) throw error;
                addToast('Product created!', 'success');
            }
            refresh();
            onClose();
        } catch (err) {
            addToast('Error saving product', 'error');
        } finally {
            setLoading(false);
        }
    };

    const field = (placeholder, key, type = 'text', required = true) => (
        <input
            type={type} placeholder={placeholder} value={formData[key]} required={required}
            onChange={e => setFormData({ ...formData, [key]: e.target.value })}
            style={modalInputStyle}
            onFocus={e => e.target.style.borderColor = '#6366f1'}
            onBlur={e => e.target.style.borderColor = borderCol}
        />
    );

    return (
        <div style={{ position: 'fixed', inset: 0, background: isDark ? 'rgba(2,6,23,0.7)' : 'rgba(15,23,42,0.4)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, transition: 'background-color 0.3s' }}>
            <div style={{ background: bgModal, padding: '2rem', borderRadius: 14, width: '100%', maxWidth: 500, border: `1px solid ${borderCol}`, boxShadow: isDark ? '0 20px 48px rgba(0,0,0,0.5)' : '0 20px 48px rgba(0,0,0,0.12)', transition: 'background-color 0.3s ease, border-color 0.3s ease' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: textBrand, transition: 'color 0.3s ease' }}>
                        {product ? 'Edit Product' : 'Add New Product'}
                    </h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: textMuted, cursor: 'pointer', padding: '0.25rem' }}>
                        <X size={22} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    {field('Product Name', 'name')}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                        {field('Price', 'price', 'number')}
                        {field('Category', 'category')}
                    </div>
                    {field('Image URL', 'image')}
                    {field('Tag (e.g. New Arrival)', 'tag', 'text', false)}
                    <textarea
                        rows={3} placeholder="Description" value={formData.description} required
                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                        style={{ ...modalInputStyle, resize: 'vertical', fontFamily: 'inherit' }}
                        onFocus={e => e.target.style.borderColor = '#6366f1'}
                        onBlur={e => e.target.style.borderColor = borderCol}
                    />
                    <button
                        type="submit" disabled={loading}
                        style={{
                            background: loading ? (isDark ? '#4f46e5' : '#c7d2fe') : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            color: '#fff', border: 'none', borderRadius: 8,
                            padding: '0.75rem', fontWeight: 700, fontSize: '0.9rem',
                            cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                            boxShadow: loading ? 'none' : '0 2px 6px rgba(99,102,241,0.35)',
                            opacity: loading && isDark ? 0.7 : 1
                        }}
                    >
                        {loading ? 'Saving...' : 'Save Product'}
                    </button>
                </form>
            </div>
        </div>
    );
}
