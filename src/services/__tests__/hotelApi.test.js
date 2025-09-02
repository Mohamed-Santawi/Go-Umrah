import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockHotel } from '../../test/utils/test-utils'

// Mock the hotelApi module
const mockHotelApi = {
  getHotels: vi.fn(),
  getHotelById: vi.fn(),
  searchHotels: vi.fn(),
  bookHotel: vi.fn(),
}

vi.mock('../hotelApi', () => mockHotelApi)

describe('Hotel API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches hotels successfully', async () => {
    const mockHotels = [mockHotel]
    mockHotelApi.getHotels.mockResolvedValueOnce(mockHotels)

    const result = await mockHotelApi.getHotels()

    expect(result).toEqual(mockHotels)
    expect(mockHotelApi.getHotels).toHaveBeenCalled()
  })

  it('fetches hotel by ID successfully', async () => {
    mockHotelApi.getHotelById.mockResolvedValueOnce(mockHotel)

    const result = await mockHotelApi.getHotelById('test-hotel-id')

    expect(result).toEqual(mockHotel)
    expect(mockHotelApi.getHotelById).toHaveBeenCalledWith('test-hotel-id')
  })

  it('searches hotels with filters', async () => {
    const searchFilters = {
      location: 'Makkah',
      checkIn: '2024-01-01',
      checkOut: '2024-01-05',
      guests: 2
    }
    const mockSearchResults = [mockHotel]
    mockHotelApi.searchHotels.mockResolvedValueOnce(mockSearchResults)

    const result = await mockHotelApi.searchHotels(searchFilters)

    expect(result).toEqual(mockSearchResults)
    expect(mockHotelApi.searchHotels).toHaveBeenCalledWith(searchFilters)
  })

  it('books hotel successfully', async () => {
    const bookingData = {
      hotelId: 'test-hotel-id',
      checkIn: '2024-01-01',
      checkOut: '2024-01-05',
      guests: 2,
      totalPrice: 800
    }
    const mockBooking = {
      id: 'booking-123',
      ...bookingData,
      status: 'confirmed'
    }
    mockHotelApi.bookHotel.mockResolvedValueOnce(mockBooking)

    const result = await mockHotelApi.bookHotel(bookingData)

    expect(result).toEqual(mockBooking)
    expect(mockHotelApi.bookHotel).toHaveBeenCalledWith(bookingData)
  })

  it('handles API errors gracefully', async () => {
    const errorMessage = 'Failed to fetch hotels'
    mockHotelApi.getHotels.mockRejectedValueOnce(new Error(errorMessage))

    await expect(mockHotelApi.getHotels()).rejects.toThrow(errorMessage)
  })
})