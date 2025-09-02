import React from 'react'
import { render } from '@testing-library/react'
import { AuthProvider } from '../../context/AuthContext'
import { CartProvider } from '../../context/CartContext'
import { vi } from 'vitest'

// Custom render function that includes providers (without Router since App has one)
const AllTheProviders = ({ children }) => {
  return (
    <AuthProvider>
      <CartProvider>
        {children}
      </CartProvider>
    </AuthProvider>
  )
}

const customRender = (ui, options) =>
  render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything
export * from '@testing-library/react'

// Override render method
export { customRender as render }

// Test data helpers
export const mockUser = {
  uid: 'test-user-id',
  email: 'test@example.com',
  displayName: 'Test User',
  photoURL: 'https://example.com/avatar.jpg'
}

export const mockProduct = {
  id: 'test-product-id',
  name: 'Test Product',
  price: 100,
  description: 'Test product description',
  image: 'https://example.com/product.jpg',
  category: 'test-category'
}

export const mockHotel = {
  id: 'test-hotel-id',
  name: 'Test Hotel',
  location: 'Makkah',
  price: 200,
  rating: 4.5,
  image: 'https://example.com/hotel.jpg',
  amenities: ['WiFi', 'Parking', 'Restaurant']
}

export const mockTrip = {
  id: 'test-trip-id',
  name: 'Test Umrah Trip',
  duration: '7 days',
  price: 1500,
  type: 'complete',
  image: 'https://example.com/trip.jpg',
  description: 'Test trip description'
}

// Mock functions using Vitest
export const mockNavigate = vi.fn()
export const mockToast = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn()
}
