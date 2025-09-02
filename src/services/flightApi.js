import { db, storage } from "../firebase/config";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  where,
  doc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import {
  ref,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";

// Collection name for flight bookings (using main bookings collection)
const FLIGHTS_COLLECTION = "bookings";

// Upload file to Firebase Storage
const uploadFile = async (file, path) => {
  try {
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    console.error("Error uploading file:", error);
    throw error;
  }
};

// Save flight booking to Firestore
export const saveFlightBooking = async (bookingData) => {
  try {
    const docRef = await addDoc(collection(db, FLIGHTS_COLLECTION), {
      ...bookingData,
      productType: "flight",
      orderStatus: "pending",
      paymentStatus: "unpaid",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving flight booking:", error);
    throw error;
  }
};

// Save flight search data to Firestore with file uploads
export const saveFlightSearch = async (searchData, userData) => {
  try {
    // Process file uploads first
    const processedData = { ...searchData };

    // Upload files and replace file objects with URLs
    for (const [key, value] of Object.entries(processedData)) {
      if (value && typeof value === "object" && value.file) {
        try {
          const filePath = `flight-searches/${Date.now()}-${value.name}`;
          const downloadURL = await uploadFile(value.file, filePath);

          // Replace file object with file info and URL
          processedData[key] = {
            name: value.name,
            size: value.size,
            type: value.type,
            url: downloadURL,
            uploadedAt: new Date().toISOString(),
          };
        } catch (uploadError) {
          console.error(`Error uploading file ${key}:`, uploadError);
          // Keep file info even if upload fails
          processedData[key] = {
            name: value.name,
            size: value.size,
            type: value.type,
            uploadError: true,
          };
        }
      }
    }

    const docRef = await addDoc(collection(db, FLIGHTS_COLLECTION), {
      ...processedData,
      productType: "flight_search",
      orderStatus: "pending",
      paymentStatus: "unpaid",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      // User details
      userName: userData?.displayName || userData?.userName || "",
      userEmail: userData?.email || userData?.userEmail || "",
      userPhone: userData?.phoneNumber || userData?.userPhone || "",
      userId: userData?.uid || "",
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving flight search:", error);
    throw error;
  }
};

// Get all flight bookings (for admin)
export const getAllFlightBookings = async () => {
  try {
    const q = query(
      collection(db, FLIGHTS_COLLECTION),
      orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    const bookings = [];
    querySnapshot.forEach((doc) => {
      bookings.push({
        id: doc.id,
        ...doc.data(),
      });
    });
    return bookings;
  } catch (error) {
    console.error("Error getting flight bookings:", error);
    throw error;
  }
};

// Get flight bookings by user ID
export const getFlightBookingsByUser = async (userId) => {
  try {
    const q = query(
      collection(db, FLIGHTS_COLLECTION),
      where("userId", "==", userId),
      orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    const bookings = [];
    querySnapshot.forEach((doc) => {
      bookings.push({
        id: doc.id,
        ...doc.data(),
      });
    });
    return bookings;
  } catch (error) {
    console.error("Error getting user flight bookings:", error);
    throw error;
  }
};

// Update flight booking status
export const updateFlightBookingStatus = async (bookingId, status) => {
  try {
    const bookingRef = doc(db, FLIGHTS_COLLECTION, bookingId);
    await updateDoc(bookingRef, {
      status,
      updatedAt: new Date(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error updating flight booking status:", error);
    throw error;
  }
};

// Delete flight booking
export const deleteFlightBooking = async (bookingId) => {
  try {
    await deleteDoc(doc(db, FLIGHTS_COLLECTION, bookingId));
    return { success: true };
  } catch (error) {
    console.error("Error deleting flight booking:", error);
    throw error;
  }
};