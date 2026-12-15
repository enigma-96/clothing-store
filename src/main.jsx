import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import ErrorBoundary from './components/ErrorBoundary'

// Context Providers
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { WishlistProvider } from './context/WishlistContext'
import { OrderProvider } from './context/OrderContext'
import { ToastProvider } from './context/ToastContext'
import { ProductProvider } from './context/ProductContext'
import { ThemeProvider } from './context/ThemeContext'
import { SecurityProvider } from './context/SecurityContext'
import { CouponProvider } from './context/CouponContext'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <ThemeProvider>
            <SecurityProvider>
              <CouponProvider>
                <AuthProvider>
                  <CartProvider>
                    <WishlistProvider>
                      <OrderProvider>
                        <ProductProvider>
                          <App />
                        </ProductProvider>
                      </OrderProvider>
                    </WishlistProvider>
                  </CartProvider>
                </AuthProvider>
              </CouponProvider>
            </SecurityProvider>
          </ThemeProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
)
