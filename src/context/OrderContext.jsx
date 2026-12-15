import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useSecurity } from './SecurityContext';
import { sanitizeProductData } from '../utils/sanitize';
import { isValidNumber } from '../utils/validation';
import { verifyToken } from '../lib/paymentGateway';

const OrderContext = createContext();

export const useOrders = () => useContext(OrderContext);

export const OrderProvider = ({ children }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const { trackBehavior } = useSecurity();

    useEffect(() => {
        if (user) {
            fetchOrders();
        } else {
            setOrders([]);
            setLoading(false);
        }
    }, [user]);

    const fetchOrders = async () => {
        if (!user) {
            setLoading(false);
            return;
        }

        try {
            const { data, error } = await supabase
                .from('orders')
                .select(`
                    *,
                    order_items (*)
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            setOrders(data || []);
        } catch (error) {
            console.error('Error fetching orders:', error.message);
            setOrders([]);
        } finally {
            setLoading(false);
        }
    };

    /**
     * Creates an order with hard security verification
     * @param {Array} cartItems - Items to order
     * @param {number} total - Claimed total amount
     * @param {string} paymentToken - Verified token from Gateway
     */
    const createOrder = async (cartItems, total, paymentToken) => {
        if (!user) {
            return { success: false, error: 'Authentication required' };
        }

        // DDoS / Rate Limiting Check (Backend Simulation)
        const ip = await fetch('https://api.ipify.org?format=json').then(r => r.json()).then(d => d.ip).catch(() => 'unknown');
        const { data: behavior } = await supabase
            .from('behavioral_tracking')
            .select('rapid_request_count, strike_count')
            .eq('ip_address', ip)
            .single();

        if (behavior && (behavior.strike_count >= 3 || behavior.rapid_request_count > 40)) {
            trackBehavior('rapid_requests', { action: 'Attempted order during high-frequency burst' });
            return { success: false, error: 'Access restricted due to unusual activity. Please wait.' };
        }

        // 1. PCI DSS Step: Verify the payment token before doing anything else
        if (!paymentToken) {
            trackBehavior('business_logic_bypass', { action: 'Order attempt without payment token' });
            return { success: false, error: 'Payment authorization missing.' };
        }

        const isPaymentValid = await verifyToken(paymentToken, total);
        if (!isPaymentValid) {
            trackBehavior('fraud_attempt', { action: 'Invalid payment token', token: paymentToken });
            return { success: false, error: 'Payment verification failed.' };
        }

        // 2. Validate basic inputs
        if (!Array.isArray(cartItems) || cartItems.length === 0) {
            return { success: false, error: 'Cart is empty' };
        }

        if (!isValidNumber(total, 0.01, 1000000)) {
            return { success: false, error: 'Invalid order total format' };
        }

        // 3. Fetch real products to verify prices and existence
        const productIds = cartItems.map(item => item.id).filter(id => id !== undefined);
        const { data: realProducts, error: prodError } = await supabase
            .from('products')
            .select('id, price, name')
            .in('id', productIds);

        if (prodError || !realProducts) {
             return { success: false, error: 'Infrastructure error validating inventory' };
        }

        const priceMap = {};
        realProducts.forEach(p => priceMap[p.id] = p.price);

        // 4. Strict Integrity Check
        let realTotal = 0;
        const verifiedItems = [];

        for (const item of cartItems) {
            const realPrice = priceMap[item.id];
            
            // SECURITY FIX: Rejection on missing ID (prevents arbitrary injection)
            if (realPrice === undefined) {
                console.error(`🚩 Invalid product ID detected: ${item.id}`);
                trackBehavior('injection_attempt', { action: 'Invalid product ID in cart', id: item.id });
                return { success: false, error: 'Transaction declined. Invalid items detected in cart.' };
            }

            // SECURITY FIX: Enforce integer quantities (prevents fractional pricing attacks)
            const qty = Math.floor(Number(item.quantity));
            if (qty <= 0) {
                trackBehavior('business_logic_bypass', { action: 'Negative/Zero quantity attempt', qty });
                return { success: false, error: 'Invalid item quantity.' };
            }

            realTotal += realPrice * qty;
            
            verifiedItems.push({
                product_id: item.id,
                product_name: realProducts.find(p => p.id === item.id)?.name || 'Unknown Item',
                price: realPrice,
                quantity: qty
            });
        }

        // 5. Hard Total Verification (Absolute match required)
        if (Math.abs(realTotal - Number(total)) > 0.01) {
            console.warn(`🚩 Price Tampering Detected: Expected ${realTotal}, Got ${total}`);
            trackBehavior('business_logic_bypass', { expected_total: realTotal, received_total: total, type: 'price_tampering' });
            return { success: false, error: 'Transaction declined by security module (Price mismatch).' };
        }

        try {
            // 6. Create order in Database
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert({
                    user_id: user.id,
                    total: Number(realTotal.toFixed(2)),
                    status: 'completed',
                    payment_ref: paymentToken // Record the reference for audit trails
                })
                .select()
                .single();

            if (orderError) throw orderError;

            // 7. Create order items using verified backend data
            const orderInsertions = verifiedItems.map(item => ({
                order_id: order.id,
                product_id: item.product_id,
                product_name: item.product_name,
                price: Number(item.price.toFixed(2)),
                quantity: item.quantity
            }));

            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(orderInsertions);

            if (itemsError) {
                // Rollback
                await supabase.from('orders').delete().eq('id', order.id);
                throw itemsError;
            }

            await fetchOrders();
            return { success: true, order };
        } catch (error) {
            console.error('Order creation failure:', error.message);
            return { success: false, error: 'Unable to process order at this time.' };
        }
    };

    return (
        <OrderContext.Provider value={{ orders, createOrder, loading, fetchOrders }}>
            {children}
        </OrderContext.Provider>
    );
};
