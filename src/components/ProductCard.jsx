import { useNavigate } from 'react-router-dom';

export default function ProductCard({ product }) {
    const navigate = useNavigate();
    
    return (
        <div 
            className="modern-card" 
            onClick={() => navigate(`/product/${product.id}`)}
            style={{ 
                cursor: 'pointer',
                background: 'var(--bg-secondary)',
                borderRadius: '20px',
                padding: '1.5rem',
                border: '1px solid var(--border)',
                transition: 'transform 0.3s ease, box-shadow 0.3s ease',
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
            }}
            onMouseOver={e => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 15px 35px rgba(0,0,0,0.1)';
            }}
            onMouseOut={e => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
            }}
        >
            <div className="card-image-wrapper" style={{ position: 'relative', overflow: 'hidden', borderRadius: '15px', paddingBottom: '120%' }}>
                <img 
                    src={product.image} 
                    alt={product.name} 
                    className="card-image"
                    style={{ 
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%', 
                        height: '100%', 
                        objectFit: 'cover', 
                        transition: 'transform 0.5s ease' 
                    }}
                    onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                />
                {product.tag && (
                    <div className="tag" style={{ 
                        position: 'absolute', 
                        top: '1rem', 
                        left: '1rem', 
                        background: 'var(--accent)', 
                        color: 'white', 
                        padding: '0.4rem 0.8rem', 
                        borderRadius: '4px', 
                        fontSize: '0.8rem', 
                        fontWeight: 'bold',
                        zIndex: 2
                    }}>
                        {product.tag}
                    </div>
                )}
            </div>
            
            <div className="card-info" style={{ padding: '1.5rem 0.5rem 0.5rem', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'auto' }}>
                    <h4 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>{product.name}</h4>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                    <div>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'block' }}>{product.brand}</span>
                        <span style={{ color: 'var(--accent)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 'bold' }}>{product.subCategory}</span>
                    </div>
                    <span style={{ fontSize: '1.3rem', fontWeight: '900', color: 'var(--text-primary)' }}>${product.price}</span>
                </div>
                
                {/* Stock Indicator */}
                <div style={{ marginTop: '0.8rem', fontSize: '0.8rem', fontWeight: 'bold' }}>
                    {product.stock === 0 ? (
                        <span style={{ color: '#ff4e50' }}>Out of Stock</span>
                    ) : product.stock <= 5 ? (
                        <span style={{ color: '#f9d423', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f9d423', display: 'inline-block', boxShadow: '0 0 8px #f9d423' }}></span>
                            Hurry! Only {product.stock} left
                        </span>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
