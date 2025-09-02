import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";

// Category configurations mapping
const categoryConfigs = {
  trip: {
    collection: "tripFormFields",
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
};

/**
 * Load custom form fields for a specific category
 * @param {string} category - The category name (trip, hotel, store, etc.)
 * @returns {Promise<Array>} Array of form field configurations
 */
export const getFormFields = async (category) => {
  try {
    console.log(`🔍 formFieldsApi - Loading fields for category: ${category}`);

    const config = categoryConfigs[category];
    if (!config) {
      console.warn(`⚠️ formFieldsApi - No configuration found for category: ${category}`);
      return [];
    }

    console.log(`🔍 formFieldsApi - Using collection: ${config.collection}`);

    const configDoc = await getDoc(doc(db, config.collection, "config"));
    console.log(`🔍 formFieldsApi - Config doc exists: ${configDoc.exists()}`);

    if (configDoc.exists()) {
      const data = configDoc.data();
      console.log(`🔍 formFieldsApi - Config data:`, data);
      console.log(`🔍 formFieldsApi - Fields from data:`, data.fields);
      console.log(`🔍 formFieldsApi - Fields length:`, data.fields?.length);
      return data.fields || [];
    }

    console.warn(`⚠️ formFieldsApi - No config document found for ${category}`);
    return [];
  } catch (error) {
    console.error(`❌ formFieldsApi - Error loading form fields for ${category}:`, error);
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
    console.log(`💾 formFieldsApi - Saving fields for category: ${category}`);

    const categoryConfig = categoryConfigs[category];
    if (!categoryConfig) {
      console.warn(`⚠️ formFieldsApi - No configuration found for category: ${category}`);
      return;
    }

    console.log(`💾 formFieldsApi - Saving to collection: ${categoryConfig.collection}`);
    console.log(`💾 formFieldsApi - Config to save:`, config);

    await setDoc(doc(db, categoryConfig.collection, "config"), {
      ...config,
      updatedAt: new Date().toISOString(),
    });

    console.log(`✅ formFieldsApi - Successfully saved fields for ${category}`);
  } catch (error) {
    console.error(`❌ formFieldsApi - Error saving form fields for ${category}:`, error);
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
