// Hotel API Service - Integration with free hotel APIs

/**
 * Free Hotel APIs you can integrate:
 * 
 * 1. Booking.com API (RapidAPI) - Free tier available
 * 2. Hotels.com API (RapidAPI) - Free tier available
 * 3. Expedia API - Limited free requests
 * 4. Amadeus Travel API - Free tier with 1000 requests/month
 * 5. Travel Payouts API - Free
 */

// Safe way to access environment variables in React
const getEnvVar = (key, defaultValue = '') => {
  if (typeof window !== 'undefined') {
    return window.ENV?.[key] || defaultValue;
  }
  return process.env[key] || defaultValue;
};

const API_ENDPOINTS = {
  // RapidAPI - Booking.com
  BOOKING_COM: {
    base: 'https://booking-com.p.rapidapi.com/v1',
    headers: {
      'X-RapidAPI-Key': getEnvVar('REACT_APP_RAPIDAPI_KEY', 'demo-key'),
      'X-RapidAPI-Host': 'booking-com.p.rapidapi.com'
    }
  },
  
  // RapidAPI - Hotels.com
  HOTELS_COM: {
    base: 'https://hotels-com-provider.p.rapidapi.com/v2',
    headers: {
      'X-RapidAPI-Key': getEnvVar('REACT_APP_RAPIDAPI_KEY', 'demo-key'),
      'X-RapidAPI-Host': 'hotels-com-provider.p.rapidapi.com'
    }
  },

  // Amadeus Travel API
  AMADEUS: {
    base: 'https://api.amadeus.com/v1',
    headers: {
      'Authorization': `Bearer ${getEnvVar('REACT_APP_AMADEUS_TOKEN', 'demo-token')}`
    }
  }
};

// Location mapping for different APIs
const LOCATION_MAPPING = {
  makkah: {
    bookingCom: 'Mecca, Saudi Arabia',
    hotelsCom: 'mecca',
    amadeus: 'MECCAIQ',
    coordinates: { lat: 21.4225, lng: 39.8262 }
  },
  madinah: {
    bookingCom: 'Medina, Saudi Arabia',
    hotelsCom: 'medina',
    amadeus: 'MEDINIQ',
    coordinates: { lat: 24.4667, lng: 39.6000 }
  }
};

/**
 * Search hotels using Booking.com API via RapidAPI
 */
export const searchHotelsBookingCom = async (filters) => {
  try {
    const location = LOCATION_MAPPING[filters.location];
    
    const searchParams = new URLSearchParams({
      query: location.bookingCom,
      checkin_date: filters.checkIn,
      checkout_date: filters.checkOut,
      adults_number: filters.guests.toString(),
      room_number: '1',
      locale: 'ar',
      currency: 'SAR'
    });

    const response = await fetch(
      `${API_ENDPOINTS.BOOKING_COM.base}/hotels/search?${searchParams}`,
      {
        method: 'GET',
        headers: API_ENDPOINTS.BOOKING_COM.headers
      }
    );

    if (!response.ok) {
      throw new Error(`Booking.com API error: ${response.status}`);
    }

    const data = await response.json();
    
    return data.result?.map(hotel => ({
      id: hotel.hotel_id,
      name: hotel.hotel_name || hotel.hotel_name_trans,
      location: `${filters.location === 'makkah' ? 'مكة المكرمة' : 'المدينة المنورة'}`,
      rating: hotel.review_score || 4.0,
      price: hotel.min_total_price ? `${hotel.min_total_price} ${hotel.currency}` : 'السعر غير متوفر',
      image: hotel.main_photo_url || hotel.max_photo_url,
      description: hotel.hotel_description,
      amenities: hotel.hotel_facilities || [],
      coordinates: {
        lat: hotel.latitude,
        lng: hotel.longitude
      }
    })) || [];

  } catch (error) {
    console.error('Booking.com API Error:', error);
    throw error;
  }
};

/**
 * Search hotels using Hotels.com API via RapidAPI
 */
export const searchHotelsHotelsCom = async (filters) => {
  try {
    const location = LOCATION_MAPPING[filters.location];
    
    const searchParams = new URLSearchParams({
      adults: filters.guests.toString(),
      checkin_date: filters.checkIn,
      checkout_date: filters.checkOut,
      locale: 'ar_SA',
      query: `${location.hotelsCom} saudi arabia`
    });

    const response = await fetch(
      `${API_ENDPOINTS.HOTELS_COM.base}/hotels/search?${searchParams}`,
      {
        method: 'GET',
        headers: API_ENDPOINTS.HOTELS_COM.headers
      }
    );

    if (!response.ok) {
      throw new Error(`Hotels.com API error: ${response.status}`);
    }

    const data = await response.json();
    
    return data.hotels?.map(hotel => ({
      id: hotel.id,
      name: hotel.name,
      location: `${filters.location === 'makkah' ? 'مكة المكرمة' : 'المدينة المنورة'}`,
      rating: hotel.star_rating || 4.0,
      price: hotel.price?.current || 'السعر غير متوفر',
      image: hotel.images?.[0]?.url,
      amenities: hotel.amenities || [],
      coordinates: hotel.coordinates
    })) || [];

  } catch (error) {
    console.error('Hotels.com API Error:', error);
    throw error;
  }
};

/**
 * Search hotels using Amadeus API
 */
export const searchHotelsAmadeus = async (filters) => {
  try {
    const location = LOCATION_MAPPING[filters.location];
    
    const searchParams = new URLSearchParams({
      latitude: location.coordinates.lat.toString(),
      longitude: location.coordinates.lng.toString(),
      radius: '20',
      radiusUnit: 'KM',
      checkInDate: filters.checkIn,
      checkOutDate: filters.checkOut,
      adults: filters.guests.toString(),
      currency: 'SAR'
    });

    const response = await fetch(
      `${API_ENDPOINTS.AMADEUS.base}/shopping/hotel-offers?${searchParams}`,
      {
        method: 'GET',
        headers: API_ENDPOINTS.AMADEUS.headers
      }
    );

    if (!response.ok) {
      throw new Error(`Amadeus API error: ${response.status}`);
    }

    const data = await response.json();
    
    return data.data?.map(offer => ({
      id: offer.hotel.hotelId,
      name: offer.hotel.name,
      location: `${filters.location === 'makkah' ? 'مكة المكرمة' : 'المدينة المنورة'}`,
      rating: offer.hotel.rating || 4.0,
      price: offer.offers?.[0]?.price?.total ? `${offer.offers[0].price.total} ${offer.offers[0].price.currency}` : 'السعر غير متوفر',
      image: offer.hotel.media?.[0]?.uri,
      amenities: offer.hotel.amenities || [],
      coordinates: {
        lat: offer.hotel.latitude,
        lng: offer.hotel.longitude
      }
    })) || [];

  } catch (error) {
    console.error('Amadeus API Error:', error);
    throw error;
  }
};

/**
 * Main search function that tries multiple APIs as fallback
 */
export const searchHotels = async (filters) => {
  const { location, checkIn, checkOut, guests } = filters;

  // Validate input
  if (!location || !checkIn || !checkOut || !guests) {
    throw new Error('معايير البحث غير مكتملة');
  }

  // Validate dates
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const today = new Date();
  
  if (checkInDate < today) {
    throw new Error('تاريخ الوصول يجب أن يكون من اليوم أو بعده');
  }
  
  if (checkOutDate <= checkInDate) {
    throw new Error('تاريخ المغادرة يجب أن يكون بعد تاريخ الوصول');
  }

  // Try APIs in order of preference
  const apiMethods = [
    { name: 'Booking.com', method: searchHotelsBookingCom },
    { name: 'Hotels.com', method: searchHotelsHotelsCom },
    { name: 'Amadeus', method: searchHotelsAmadeus }
  ];

  for (const api of apiMethods) {
    try {
      console.log(`جاري البحث باستخدام ${api.name}...`);
      const results = await api.method(filters);
      
      if (results && results.length > 0) {
        console.log(`تم العثور على ${results.length} فندق من ${api.name}`);
        return {
          hotels: results,
          source: api.name,
          totalResults: results.length
        };
      }
    } catch (error) {
      console.warn(`فشل ${api.name}:`, error.message);
      continue; // Try next API
    }
  }

  // If all APIs fail, return empty results
  throw new Error('فشل في البحث عن الفنادق من جميع المصادر');
};

/**
 * Get hotel details by ID
 */
export const getHotelDetails = async (hotelId, source = 'booking') => {
  try {
    let endpoint, headers;
    
    switch (source) {
      case 'booking':
        endpoint = `${API_ENDPOINTS.BOOKING_COM.base}/hotels/details`;
        headers = API_ENDPOINTS.BOOKING_COM.headers;
        break;
      case 'hotels':
        endpoint = `${API_ENDPOINTS.HOTELS_COM.base}/hotels/details`;
        headers = API_ENDPOINTS.HOTELS_COM.headers;
        break;
      default:
        throw new Error('مصدر غير مدعوم');
    }

    const response = await fetch(`${endpoint}?hotel_id=${hotelId}`, {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error('فشل في الحصول على تفاصيل الفندق');
    }

    const data = await response.json();
    return data;

  } catch (error) {
    console.error('Error fetching hotel details:', error);
    throw error;
  }
};

/**
 * Mock data generator for testing (when APIs are not available)
 */
export const generateMockHotels = (filters) => {
  const mockHotels = [
    {
      id: 1,
      name: "فندق الحرم الشريف",
      location: filters.location === 'makkah' ? 'مكة المكرمة - حي العزيزية' : 'المدينة المنورة - حي العوالي',
      rating: 4.8,
      price: `${Math.floor(Math.random() * 2000 + 1000)} ريال`,
      image: '/api/placeholder/400/300',
      amenities: ['واي فاي مجاني', 'موقف سيارات', 'مطعم', 'مسبح']
    },
    {
      id: 2,
      name: "فندق المدينة الفاخر",
      location: filters.location === 'makkah' ? 'مكة المكرمة - حي العزيزية' : 'المدينة المنورة - حي العوالي',
      rating: 4.6,
      price: `${Math.floor(Math.random() * 2000 + 1000)} ريال`,
      image: '/api/placeholder/400/300',
      amenities: ['واي فاي مجاني', 'موقف سيارات', 'صالة رياضية', 'سبا']
    },
    {
      id: 3,
      name: "فندق الضيافة الملكية",
      location: filters.location === 'makkah' ? 'مكة المكرمة - حي العزيزية' : 'المدينة المنورة - حي العوالي',
      rating: 4.9,
      price: `${Math.floor(Math.random() * 2000 + 1000)} ريال`,
      image: '/api/placeholder/400/300',
      amenities: ['واي فاي مجاني', 'خدمة النقل', 'مطعم', 'خدمة الغرف']
    }
  ];

  return mockHotels;
};

// Configuration for API keys
export const API_CONFIG = {
  rapidApiKey: getEnvVar('REACT_APP_RAPIDAPI_KEY'),
  amadeusToken: getEnvVar('REACT_APP_AMADEUS_TOKEN'),
  isProduction: getEnvVar('NODE_ENV') === 'production'
};

export default {
  searchHotels,
  getHotelDetails,
  generateMockHotels,
  API_CONFIG
};
