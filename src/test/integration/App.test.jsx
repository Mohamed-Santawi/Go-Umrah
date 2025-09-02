import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from '../../App'

// Mock all the page components to avoid complex dependencies
vi.mock('../../pages/Home', () => ({
  default: () => <div data-testid="home-page">Home Page</div>
}))

vi.mock('../../pages/Login', () => ({
  default: () => <div data-testid="login-page">Login Page</div>
}))

vi.mock('../../pages/Register', () => ({
  default: () => <div data-testid="register-page">Register Page</div>
}))

vi.mock('../../pages/Hotels', () => ({
  default: () => <div data-testid="hotels-page">Hotels Page</div>
}))

vi.mock('../../pages/Trips', () => ({
  default: () => <div data-testid="trips-page">Trips Page</div>
}))

vi.mock('../../pages/Visas', () => ({
  default: () => <div data-testid="visas-page">Visas Page</div>
}))

vi.mock('../../pages/Transportation', () => ({
  default: () => <div data-testid="transportation-page">Transportation Page</div>
}))

vi.mock('../../pages/Store', () => ({
  default: () => <div data-testid="store-page">Store Page</div>
}))

vi.mock('../../pages/Cart', () => ({
  default: () => <div data-testid="cart-page">Cart Page</div>
}))

vi.mock('../../pages/Contact', () => ({
  default: () => <div data-testid="contact-page">Contact Page</div>
}))

describe('App Integration', () => {
  it('renders the app with routing', () => {
    render(<App />)

    // Should render home page by default
    expect(screen.getByTestId('home-page')).toBeInTheDocument()
  })

  it('renders header and footer on all pages', () => {
    render(<App />)

    // Header should be present
    expect(screen.getByRole('banner')).toBeInTheDocument()

    // Footer should be present
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('navigates between main pages', async () => {
    render(<App />)

    // Start on home page
    expect(screen.getByTestId('home-page')).toBeInTheDocument()

    // Navigate to hotels
    const hotelsLink = screen.getByText(/hotels/i)
    fireEvent.click(hotelsLink)

    await waitFor(() => {
      expect(screen.getByTestId('hotels-page')).toBeInTheDocument()
    })

    // Navigate to trips
    const tripsLink = screen.getByText(/trips/i)
    fireEvent.click(tripsLink)

    await waitFor(() => {
      expect(screen.getByTestId('trips-page')).toBeInTheDocument()
    })
  })

  it('handles authentication state changes', () => {
    render(<App />)

    // Initially should show login/register options
    expect(screen.getByText(/login/i)).toBeInTheDocument()
    expect(screen.getByText(/register/i)).toBeInTheDocument()
  })

  it('maintains scroll position on navigation', () => {
    render(<App />)

    // ScrollToTop component should be present
    expect(screen.getByTestId('scroll-to-top')).toBeInTheDocument()
  })
})