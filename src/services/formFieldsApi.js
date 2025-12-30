import { doc, getDoc, setDoc, getDocFromServer } from "firebase/firestore";
import { db } from "../firebase/config";

// Category configurations mapping
const categoryConfigs = {
  trip: {
    collection: "tripFormFields",
  },
  "trip-domestic": {
    collection: "tripFormFields",
  },
  "trip-international": {
    collection: "tripFormFields",
  },
  "trip-flexible": {
    collection: "tripFormFields",
  },
  "hajj-domestic": {
    collection: "hajjFormFields",
  },
  "hajj-international": {
    collection: "hajjFormFields",
  },
  hotel: {
    collection: "hotelFormFields",
  },
  store: {
    collection: "storeFormFields",
  },
  attraction: {
    collection: "attractionFormFields",
  },
  transportation: {
    collection: "transportationFormFields",
  },
  flight: {
    collection: "flightFormFields",
  },
  visa: {
    collection: "visaFormFields",
  },
  umrahPackage: {
    collection: "umrahPackageFormFields",
  },
};

/**
 * Load custom form fields for a specific category
 * @param {string} category - The category name (trip, hotel, store, etc.)
 * @returns {Promise<Array>} Array of form field configurations
 */
export const getFormFields = async (category) => {
  try {
    const config = categoryConfigs[category];
    if (!config) {
      return [];
    }

    // Use category name as document ID for category-specific fields (like trip-international, trip-domestic)
    // Otherwise use "config" as document ID for general categories (like trip, hotel, etc.)
    const docId = category.includes("-") ? category : "config";

    // Try to get from server first (fresh data), fallback to cache if server fails
    let configDoc;
    try {
      configDoc = await getDocFromServer(doc(db, config.collection, docId));
    } catch (error) {
      configDoc = await getDoc(doc(db, config.collection, docId));
    }

    if (configDoc.exists()) {
      const data = configDoc.data();
      return data.fields || [];
    }

    return [];
  } catch (error) {
    return [];
  }
};

/**
 * Save custom form fields for a specific category
 * @param {string} category - The category name (trip, hotel, store, etc.)
 * @param {Object} config - The configuration object containing fields
 * @returns {Promise<void>}
 */
export const setFormFields = async (category, config) => {
  try {
    const categoryConfig = categoryConfigs[category];
    if (!categoryConfig) {
      return;
    }

    // Use category name as document ID for category-specific fields (like trip-international, trip-domestic)
    // Otherwise use "config" as document ID for general categories (like trip, hotel, etc.)
    const docId = category.includes("-") ? category : "config";

    await setDoc(doc(db, categoryConfig.collection, docId), {
      ...config,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    throw error;
  }
};

/**
 * Get form fields for trip bookings
 */
export const getTripFormFields = () => getFormFields("trip");

/**
 * Get form fields for hotel bookings
 */
export const getHotelFormFields = () => getFormFields("hotel");

/**
 * Get form fields for store orders
 */
export const getStoreFormFields = () => getFormFields("store");

/**
 * Get form fields for attraction bookings
 */
export const getAttractionFormFields = () => getFormFields("attraction");

/**
 * Get form fields for transportation bookings
 */
export const getTransportationFormFields = () =>
  getFormFields("transportation");

/**
 * Get form fields for flight bookings
 */
export const getFlightFormFields = () => getFormFields("flight");
export const getVisaFormFields = () => getFormFields("visa");
