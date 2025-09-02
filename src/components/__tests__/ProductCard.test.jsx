import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '../../test/utils/test-utils'
import ProductCard from '../ProductCard'
import { mockProduct } from '../../test/utils/test-utils'

describe('ProductCard Component', () => {
  it('renders product information correctly', () => {
    render(<ProductCard product={mockProduct} />)

    expect(screen.getByText(mockProduct.name)).toBeInTheDocument()
    expect(screen.getByText(`$${mockProduct.price}`)).toBeInTheDocument()
    expect(screen.getByText(mockProduct.description)).toBeInTheDocument()
    expect(screen.getByAltText(mockProduct.name)).toHaveAttribute('src', mockProduct.image)
  })

  it('calls onAddToCart when add to cart button is clicked', () => {
    const mockAddToCart = vi.fn()
    render(<ProductCard product={mockProduct} onAddToCart={mockAddToCart} />)

    const addToCartButton = screen.getByText(/add to cart/i)
    fireEvent.click(addToCartButton)

    expect(mockAddToCart).toHaveBeenCalledWith(mockProduct)
  })

  it('calls onViewDetails when view details button is clicked', () => {
    const mockViewDetails = vi.fn()
    render(<ProductCard product={mockProduct} onViewDetails={mockViewDetails} />)

    const viewDetailsButton = screen.getByText(/view details/i)
    fireEvent.click(viewDetailsButton)

    expect(mockViewDetails).toHaveBeenCalledWith(mockProduct.id)
  })

  it('displays out of stock message when product is not available', () => {
    const outOfStockProduct = { ...mockProduct, inStock: false }
    render(<ProductCard product={outOfStockProduct} />)

    expect(screen.getByText(/out of stock/i)).toBeInTheDocument()
  })

  it('applies discount styling when product has discount', () => {
    const discountedProduct = { ...mockProduct, originalPrice: 150, discount: 33 }
    render(<ProductCard product={discountedProduct} />)

    expect(screen.getByText(/33% off/i)).toBeInTheDocument()
    expect(screen.getByText('$150')).toHaveClass('line-through')
  })
})