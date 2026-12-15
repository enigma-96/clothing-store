import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { isValidEmail, validatePassword, validateName } from '../utils/validation';
import { sanitizeText } from '../utils/sanitize';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signup = async (name, email, password) => {
        try {
            // Input validation
            if (!name || !email || !password) {
                return { success: false, error: 'All fields are required' };
            }

            // Validate and sanitize name
            const nameValidation = validateName(name);
            if (!nameValidation.isValid) {
                return { success: false, error: nameValidation.error };
            }

            // Validate email
            if (!isValidEmail(email)) {
                return { success: false, error: 'Please enter a valid email address' };
            }

            // Validate password strength
            const passwordValidation = validatePassword(password);
            if (!passwordValidation.isValid) {
                return {
                    success: false,
                    error: passwordValidation.errors[0] // Show first error
                };
            }

            // Sanitize inputs before sending to Supabase
            const sanitizedName = sanitizeText(nameValidation.sanitized);
            const sanitizedEmail = email.trim().toLowerCase();

            const { data, error } = await supabase.auth.signUp({
                email: sanitizedEmail,
                password,
                options: {
                    data: {
                        full_name: sanitizedName,
                    }
                }
            });

            if (error) {
                // Return user-friendly error messages
                if (error.message.includes('already registered')) {
                    return { success: false, error: 'This email is already registered' };
                }
                return { success: false, error: 'Unable to create account. Please try again.' };
            }

            return { success: true, data };
        } catch (error) {
            console.error('Signup error:', error);
            return { success: false, error: 'An unexpected error occurred. Please try again.' };
        }
    };

    const login = async (email, password) => {
        try {
            // Input validation
            if (!email || !password) {
                return { success: false, error: 'Email and password are required' };
            }

            // Validate email format
            if (!isValidEmail(email)) {
                return { success: false, error: 'Please enter a valid email address' };
            }

            const sanitizedEmail = email.trim().toLowerCase();

            const { data, error } = await supabase.auth.signInWithPassword({
                email: sanitizedEmail,
                password,
            });

            if (error) {
                // Return specific error for email confirmation
                if (error.message.includes('Email not confirmed')) {
                    return { success: false, error: 'Please verify your email address before logging in' };
                }

                // Return generic error to prevent user enumeration
                return { success: false, error: 'Invalid email or password' };
            }

            return { success: true, data };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, error: 'An unexpected error occurred. Please try again.' };
        }
    };

    const logout = async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;

            // Clear any sensitive data
            setUser(null);
        } catch (error) {
            console.error('Logout error:', error.message);
        }
    };

    /**
     * Admin accounts can no longer be created via the client-side.
     * Use database management tools or secure backend triggers to assign 'admin' roles.
     */
    const isAdmin = user?.user_metadata?.role === 'admin' && !user?.is_anonymous;

    return (
        <AuthContext.Provider value={{ user, login, signup, logout, loading, isAdmin }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
