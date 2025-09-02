// services/hotelApi.js
import axios from "axios";

const RAPIDAPI_KEY = "5bb62b6974mshb5a23027c07cb70p103330jsnaa8d05459533";
const RAPIDAPI_HOST = "hotels-com-provider.p.rapidapi.com";

// Add coordinates for supported cities
export const coordinates = {
  makkah: { latitude: 21.3891, longitude: 39.8579 },
  madinah: { latitude: 24.5247, longitude: 39.5692 },
};

export async function searchHotels({ location, checkIn, checkOut, guests }) {
  let query = "";
  if (location === "makkah") query = "Mecca";
  else if (location === "madinah") query = "Medina";
  else query = location;

  const url = `https://hotels-com-provider.p.rapidapi.com/v2/hotels/search`;

  try {
    const res = await axios.get(url, {
      headers: {
        "x-rapidapi-host": RAPIDAPI_HOST,
        "x-rapidapi-key": RAPIDAPI_KEY,
      },
      params: {
        query,
        checkin_date: checkIn,
        checkout_date: checkOut,
        adults: guests,
        domain: "SA",
        locale: "ar_SA",
      },
    });

    // Normalize the response to match the expected hotel object structure
    const hotels = (res.data.properties || []).map((hotel) => ({
      id: hotel.id,
      name: hotel.name,
      address: hotel.address?.addressLine || hotel.neighbourhood,
      image: hotel.propertyImage?.image?.url,
      price: hotel.price?.lead?.formatted,
      currency: hotel.price?.lead?.currency,
      amenities: hotel.amenities?.map((a) => a.text) || [],
    }));

    return { hotels, source: "Hotels.com RapidAPI" };
  } catch (err) {
    if (err.response) {
      console.error(
        "[ERROR] RapidAPI hotel search error:",
        err.response.status,
        err.response.data
      );
    } else {
      console.error("[ERROR] RapidAPI hotel search error:", err.message);
    }
    throw err;
  }
}
