import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { PRODUCTS } from '../data/products';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AdminMigration() {
    const [status, setStatus] = useState('');
    const { user } = useAuth();
    const navigate = useNavigate();

    const handleMigration = async () => {
        if (!user) {
            setStatus('Please login as admin first');
            return;
        }

        setStatus('Starting migration...');

        try {
            // preparing data without IDs to let DB handle auto-increment
            const payload = PRODUCTS.map(({ id, ...rest }) => rest);

            const { data, error } = await supabase
                .from('products')
                .insert(payload)
                .select();

            if (error) throw error;

            setStatus(`Success! Uploaded ${data.length} products. Check your homepage.`);
        } catch (err) {
            console.error(err);
            setStatus(`Error: ${err.message}`);
        }
    };

    return (
        <div className="page-container centered">
            <div className="login-card">
                <h1>Data Migration</h1>
                <p style={{ marginBottom: '1rem', color: '#ccc' }}>
                    Click below to upload the {PRODUCTS.length} hardcoded products to your Supabase database.
                </p>

                {status && (
                    <div style={{
                        padding: '1rem',
                        background: status.includes('Error') ? 'rgba(255,0,0,0.1)' : 'rgba(0,255,0,0.1)',
                        border: '1px solid ' + (status.includes('Error') ? 'red' : 'green'),
                        borderRadius: '8px',
                        marginBottom: '1rem'
                    }}>
                        {status}
                    </div>
                )}

                <button
                    className="btn-primary"
                    onClick={handleMigration}
                    disabled={status.includes('Starting')}
                >
                    Start Migration
                </button>

                <button
                    className="btn-secondary"
                    style={{ marginTop: '1rem', width: '100%' }}
                    onClick={() => navigate('/gateway/sysadmin-dashboard')}
                >
                    Back to Dashboard
                </button>
            </div>
        </div>
    );
}
