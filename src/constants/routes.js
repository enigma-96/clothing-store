// Secure Admin Routes have been moved to server-side hash verification.
// No sensitive paths are stored in the client bundle.

export const ADMIN_ROUTES = {
    // This object is intentionally left empty or with dummy data
    // to prevent static analysis tools from finding sensitive paths.
    PUBLIC_HONEYPOT: '/admin',
};
