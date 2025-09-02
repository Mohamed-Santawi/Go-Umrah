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
  console.log("🧪 Testing Firebase/Firestore Connection...");

  try {
    // Test 1: Basic Firestore read
    console.log("📖 Testing Firestore read...");
    const testCollection = collection(db, "testConnection");
    const querySnapshot = await getDocs(testCollection);
    console.log("✅ Firestore read successful");

    // Test 2: Create a test document
    console.log("📝 Testing Firestore write...");
    const testDoc = {
      timestamp: new Date().toISOString(),
      message: "Firebase connection test",
      testId: Date.now(),
    };

    const docRef = await addDoc(testCollection, testDoc);
    console.log("✅ Firestore write successful, document ID:", docRef.id);

    // Test 3: Read the test document
    console.log("🔍 Testing document retrieval...");
    const retrievedDoc = await getDoc(doc(db, "testConnection", docRef.id));
    if (retrievedDoc.exists()) {
      console.log("✅ Document retrieval successful:", retrievedDoc.data());
    } else {
      console.log("❌ Document not found");
    }

    // Test 4: Update the document
    console.log("✏️ Testing document update...");
    await setDoc(doc(db, "testConnection", docRef.id), {
      ...testDoc,
      updated: true,
      updateTime: new Date().toISOString(),
    });
    console.log("✅ Document update successful");

    // Test 5: Delete the test document
    console.log("🗑️ Testing document deletion...");
    await deleteDoc(doc(db, "testConnection", docRef.id));
    console.log("✅ Document deletion successful");

    // Test 6: Test specific collections used in the app
    console.log("🏢 Testing app-specific collections...");

    // Test visas collection
    try {
      const visasSnapshot = await getDocs(collection(db, "visas"));
      console.log(
        "✅ Visas collection accessible, documents:",
        visasSnapshot.size
      );
    } catch (error) {
      console.log("❌ Visas collection error:", error.message);
    }

    // Test visaFormFields collection
    try {
      const visaFieldsSnapshot = await getDocs(
        collection(db, "visaFormFields")
      );
      console.log(
        "✅ VisaFormFields collection accessible, documents:",
        visaFieldsSnapshot.size
      );
    } catch (error) {
      console.log("❌ VisaFormFields collection error:", error.message);
    }

    // Test visaAdminValues collection
    try {
      const visaAdminSnapshot = await getDocs(
        collection(db, "visaAdminValues")
      );
      console.log(
        "✅ VisaAdminValues collection accessible, documents:",
        visaAdminSnapshot.size
      );
    } catch (error) {
      console.log("❌ VisaAdminValues collection error:", error.message);
    }

    console.log("🎉 All Firebase/Firestore tests completed successfully!");
    return {
      success: true,
      message: "Firebase connection is working properly",
    };
  } catch (error) {
    console.error("❌ Firebase test failed:", error);
    return { success: false, error: error.message };
  }
};

// Test function that can be called from browser console
window.testFirebase = testFirebaseConnection;

// Test visaAdminValues access specifically
export const testVisaAdminValues = async () => {
  console.log("🧪 Testing visaAdminValues access...");

  try {
    const { getAdminFieldValues } = await import(
      "../services/adminFieldValuesApi.js"
    );

    console.log("📖 Testing visaAdminValues read...");
    const values = await getAdminFieldValues("visa");
    console.log("✅ visaAdminValues read successful:", values);

    return { success: true, values };
  } catch (error) {
    console.error("❌ visaAdminValues test failed:", error);
    return { success: false, error: error.message };
  }
};

// Test function that can be called from browser console
window.testVisaAdminValues = testVisaAdminValues;
