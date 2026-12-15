/**
 * Mock Payment Gateway Utility
 * Simulates a third-party payment provider (e.g., Stripe, PayPal)
 * This helps maintain PCI-DSS style separation and scope reduction.
 */

// Simple Luhn Algorithm for format validation
const isValidCardNumber = (num) => {
    const arr = (num + '')
        .split('')
        .reverse()
        .map(x => parseInt(x));
    const lastDigit = arr.shift();
    let sum = arr.reduce((acc, val, i) => (
        i % 2 !== 0 ? acc + val : acc + ((val * 2) % 9) || 9
    ), 0);
    sum += lastDigit;
    return sum % 10 === 0;
};

// Known test cards from common provider docs
const TEST_CARDS = [
    '4242424242424242', // Stripe test
    '4111111111111111', // Generic test
    '5555444433332222'  // Generic test
];

/**
 * Simulates calling a third-party to tokenize payment info
 * @param {Object} details - Card or account details
 * @param {string} method - 'card', 'paypal', 'crypto'
 * @returns {Promise<Object>} - { success, token, error }
 */
export const tokenizePayment = async (details, method) => {
    console.log(`🏦 [GATEWAY] Tokenizing ${method} payment...`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    if (method === 'card') {
        const cleanCard = details.cardNumber.replace(/\s+/g, '');
        if (!isValidCardNumber(cleanCard)) {
            return { success: false, error: 'Invalid card format' };
        }
        if (TEST_CARDS.includes(cleanCard)) {
            // Log as honeypot trigger for "Using test cards in production"
            console.warn('🚩 [HONEYPOT] Test card detected');
            return { success: false, error: 'Transaction declined by issuer (Test cards not allowed in live environment)' };
        }
    } else if (method === 'paypal') {
        const dummyEmails = ['test@example.com', 'buyer@paypal.com', 'admin@store.com'];
        if (dummyEmails.includes(details.email.toLowerCase())) {
            console.warn('🚩 [HONEYPOT] Dummy PayPal credentials detected');
            return { success: false, error: 'Authentication failed: Account verification required' };
        }
    } else if (method === 'crypto') {
        if (!details.txHash || details.txHash.length < 32) {
            return { success: false, error: 'Transaction not found on-chain' };
        }
    }

    // Return a mock token that would be used by the backend
    const token = `tok_${Math.random().toString(36).substr(2, 12)}`;
    
    return { 
        success: true, 
        token,
        metadata: {
            method,
            timestamp: new Date().toISOString()
        }
    };
};

/**
 * Simulates the backend-to-gateway verification step
 */
export const verifyToken = async (token, amount) => {
    // In a real app, this would be a secret-authenticated API call to the gateway
    if (!token.startsWith('tok_')) return false;
    
    // Check if the amount is realistic (simulation only)
    if (amount <= 0 || amount > 1000000) return false;

    return true;
};
