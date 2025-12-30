import { db } from "../firebase/config";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from "firebase/firestore";

export const testFirebaseConnection = async () => {

  try {
    // Test 1: Basic Firestore read

    const testCollection = collection(db, "testConnection");
    const querySnapshot = await getDocs(testCollection);

    // Test 2: Create a test document

    const testDoc = {
      timestamp: new Date().toISOString(),
      message: "Firebase connection test",
      testId: Date.now(),
    };

    const docRef = await addDoc(testCollection, testDoc);

    // Test 3: Read the test document

    const retrievedDoc = await getDoc(doc(db, "testConnection", docRef.id));
    if (retrievedDoc.exists()) {
    } else {
    }

    // Test 4: Update the document

    await setDoc(doc(db, "testConnection", docRef.id), {
      ...testDoc,
      updated: true,
      updateTime: new Date().toISOString(),
    });

    // Test 5: Delete the test document

    await deleteDoc(doc(db, "testConnection", docRef.id));

    // Test 6: Test specific collections used in the app

    // Test visas collection
    try {
      const visasSnapshot = await getDocs(collection(db, "visas"));

    } catch (error) {

    }

    // Test visaFormFields collection
    try {
      const visaFieldsSnapshot = await getDocs(
        collection(db, "visaFormFields")
      );

    } catch (error) {

    }

    // Test visaAdminValues collection
    try {
      const visaAdminSnapshot = await getDocs(
        collection(db, "visaAdminValues")
      );

    } catch (error) {

    }

    return {
      success: true,
      message: "Firebase connection is working properly",
    };
  } catch (error) {

    return { success: false, error: error.message };
  }
};

// Test function that can be called from browser console
window.testFirebase = testFirebaseConnection;

// Test visaAdminValues access specifically
export const testVisaAdminValues = async () => {

  try {
    const { getAdminFieldValues } = await import(
      "../services/adminFieldValuesApi.js"
    );

    const values = await getAdminFieldValues("visa");

    return { success: true, values };
  } catch (error) {

    return { success: false, error: error.message };
  }
};

// Test function that can be called from browser console
window.testVisaAdminValues = testVisaAdminValues;
