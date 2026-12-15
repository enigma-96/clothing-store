import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from './ToastContext';
import { useSecurity } from './SecurityContext';

const CouponContext = createContext();

export function CouponProvider({ children }) {
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const { addToast } = useToast();
    const { trackBehavior } = useSecurity();
    const [invalidAttempts, setInvalidAttempts] = useState(0);

    // Fetch coupons from Supabase
    const fetchCoupons = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('coupons')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) {
                if (error.code === '42P01') {
                    // Table doesn't exist yet, use default fallback
                    console.warn('Coupons table missing. Using in-memory fallback.');
                    setCoupons([
                        {
                            id: 'default-aura20',
                            code: 'AURA20',
                            discount_percent: 20,
                            valid_from: new Date().toISOString(),
                            valid_until: new Date(Date.now() + 86400000).toISOString(), // 24h from now
                            is_active: true,
                            usage_count: 0
                        }
                    ]);
                } else {
                    throw error;
                }
            } else {
                setCoupons(data || []);
            }
        } catch (err) {
            console.error('Error fetching coupons:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCoupons();
    }, [fetchCoupons]);

    // Validate a coupon code
    const validateCoupon = useCallback(async (code) => {
        if (!code) return null;
        
        const now = new Date();
        const trimmedCode = code.trim();
        
        // Check local state first for performance - exact case-sensitive match
        const coupon = coupons.find(c => c.code === trimmedCode);
        
        if (!coupon) {
            setInvalidAttempts(prev => {
                const next = prev + 1;
                if (next >= 5) {
                    trackBehavior('brute_force_attempt', { type: 'promo_code', count: next });
                }
                return next;
            });
            return { valid: false, message: 'Invalid or expired promo code.' };
        }

        if (!coupon.is_active) {
            return { valid: false, message: 'This promo code has been deactivated.' };
        }

        const validFrom = new Date(coupon.valid_from);
        const validUntil = new Date(coupon.valid_until);

        if (now < validFrom) {
            return { valid: false, message: 'This promo code is not active yet.' };
        }

        if (now > validUntil) {
            return { valid: false, message: 'This promo code has expired.' };
        }

        if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
            return { valid: false, message: 'Usage limit reached for this code.' };
        }

        return { valid: true, coupon };
    }, [coupons, trackBehavior]);

    // Admin: Create a new coupon
    const createCoupon = async (couponData) => {
        try {
            const { data, error } = await supabase
                .from('coupons')
                .insert([couponData])
                .select();
            
            if (error) throw error;
            setCoupons(prev => [data[0], ...prev]);
            addToast(`Coupon ${couponData.code} created successfully.`, 'success');
            return { success: true };
        } catch (err) {
            addToast(`Failed to create coupon: ${err.message}`, 'error');
            return { success: false, error: err.message };
        }
    };

    // Admin: Deactivate a coupon
    const deactivateCoupon = async (id) => {
        try {
            const { error } = await supabase
                .from('coupons')
                .update({ is_active: false })
                .eq('id', id);
            
            if (error) throw error;
            setCoupons(prev => prev.map(c => c.id === id ? { ...c, is_active: false } : c));
            addToast('Coupon deactivated.', 'info');
            return { success: true };
        } catch (err) {
            addToast('Failed to deactivate coupon.', 'error');
            return { success: false };
        }
    };

    return (
        <CouponContext.Provider value={{ 
            coupons, 
            loading, 
            validateCoupon, 
            createCoupon, 
            deactivateCoupon,
            refreshCoupons: fetchCoupons 
        }}>
            {children}
        </CouponContext.Provider>
    );
}

export const useCoupon = () => useContext(CouponContext);
