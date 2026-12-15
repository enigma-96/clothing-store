import React from 'react';

export default class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ error, errorInfo });
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#0a0a0a',
                    color: '#fff',
                    textAlign: 'center',
                    padding: '2rem'
                }}>
                    <h1 style={{ color: '#ff3333', marginBottom: '1rem' }}>Critical System Error</h1>
                    <p style={{ color: '#ccc', maxWidth: '500px' }}>
                        The application encountered an unexpected condition.
                        Our security protocols have logged this event for administrative review.
                    </p>
                    <button
                        onClick={() => window.location.href = '/'}
                        style={{
                            marginTop: '2rem',
                            padding: '0.75rem 1.5rem',
                            background: '#33ff33',
                            color: '#000',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontWeight: 'bold'
                        }}
                    >
                        Return to Safe Zone
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
