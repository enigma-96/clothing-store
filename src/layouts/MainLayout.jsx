import { Outlet } from 'react-router-dom';
import MinimalNav from '../components/MinimalNav';
import Footer from '../components/Footer';

export default function MainLayout() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: 'var(--bg)' }}>
            <MinimalNav />
            <main style={{ flex: 1 }}>
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}
