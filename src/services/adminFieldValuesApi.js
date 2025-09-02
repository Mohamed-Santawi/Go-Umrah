import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";

// Get saved admin field values for a specific category
export const getAdminFieldValues = async (category) => {
  try {
    const savedDoc = await getDoc(doc(db, `${category}AdminValues`, "saved"));
    if (savedDoc.exists()) {
      return savedDoc.data().values || [];
    }
    return [];
  } catch (error) {
    console.error(`Error loading admin field values for ${category}:`, error);
    return [];
  }
};

// Save admin field values for a specific category
export const saveAdminFieldValues = async (category, values, userEmail) => {
  try {
    await setDoc(doc(db, `${category}AdminValues`, "saved"), {
      values,
      updatedAt: new Date().toISOString(),
      updatedBy: userEmail,
    });
    return true;
  } catch (error) {
    console.error(`Error saving admin field values for ${category}:`, error);
    return false;
  }
};

// Add a new admin field value entry
export const addAdminFieldValue = async (category, valueEntry, userEmail) => {
  try {
    const currentValues = await getAdminFieldValues(category);
    const updatedValues = [...currentValues, valueEntry];

    await setDoc(doc(db, `${category}AdminValues`, "saved"), {
      values: updatedValues,
      updatedAt: new Date().toISOString(),
      updatedBy: userEmail,
    });

    return true;
  } catch (error) {
    console.error(`Error adding admin field value for ${category}:`, error);
    return false;
  }
};

// Delete an admin field value entry
export const deleteAdminFieldValue = async (category, valueId, userEmail) => {
  try {
    const currentValues = await getAdminFieldValues(category);
    const updatedValues = currentValues.filter((v) => v.id !== valueId);

    await setDoc(doc(db, `${category}AdminValues`, "saved"), {
      values: updatedValues,
      updatedAt: new Date().toISOString(),
      updatedBy: userEmail,
    });

    return true;
  } catch (error) {
    console.error(`Error deleting admin field value for ${category}:`, error);
    return false;
  }
};

// Get all admin field values across all categories
export const getAllAdminFieldValues = async () => {
  try {
    const categories = [
      "trip",
      "hotel",
      "store",
      "attraction",
      "transportation",
      "flight",
      "visa",
    ];
    const allValues = {};

    for (const category of categories) {
      allValues[category] = await getAdminFieldValues(category);
    }

    return allValues;
  } catch (error) {
    console.error("Error loading all admin field values:", error);
    return {};
  }
};

// Get active admin field values (for use in forms)
export const getActiveAdminFieldValues = async (category) => {
  try {
    const allValues = await getAdminFieldValues(category);
    return allValues.filter((value) => value.isActive !== false);
  } catch (error) {
    console.error(
      `Error loading active admin field values for ${category}:`,
      error
    );
    return [];
  }
};
