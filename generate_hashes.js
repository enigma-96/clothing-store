
async function generateHashes() {
    const secrets = {
        DASHBOARD: 'sysadmin-dashboard',
        LOGIN: 'sysadmin-login',
        SIGNUP: 'sysadmin-signup',
        MIGRATION: 'sysadmin-migration',
    };

    console.log('--- GENERATED SECURITY HASHES ---');
    console.log('Replace the ROUTE_HASHES object in AdminGateway.jsx with these values:\n');

    for (const [key, secret] of Object.entries(secrets)) {
        const msgBuffer = new TextEncoder().encode(secret);
        const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        console.log(`${key}: '${hashHex}', // Secret: "${secret}"`);
    }
}

generateHashes();
