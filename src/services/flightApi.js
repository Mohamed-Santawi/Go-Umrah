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
  getDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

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

    // Extract user name and phone from form data if provided
    // Check for common field names for name and phone
    let userNameFromForm = "";
    let userPhoneFromForm = "";
    let userEmailFromForm = "";

    // Search for name field in form data (check common Arabic labels)
    const nameFieldKeys = [
      "اسم المسافر",
      "اسم المستخدم",
      "الاسم",
      "userName",
      "name",
    ];
    for (const key of nameFieldKeys) {
      if (processedData[key] && processedData[key].trim() !== "") {
        userNameFromForm = processedData[key];
        break;
      }
    }

    // Search for phone field in form data (check common Arabic labels)
    const phoneFieldKeys = [
      "رقم الجوال",
      "رقم الهاتف",
      "الهاتف",
      "userPhone",
      "phone",
      "phoneNumber",
    ];
    for (const key of phoneFieldKeys) {
      if (processedData[key] && processedData[key].trim() !== "") {
        userPhoneFromForm = processedData[key];
        break;
      }
    }

    // Search for email field in form data
    const emailFieldKeys = [
      "البريد الإلكتروني",
      "الإيميل",
      "userEmail",
      "email",
    ];
    for (const key of emailFieldKeys) {
      if (processedData[key] && processedData[key].trim() !== "") {
        userEmailFromForm = processedData[key];
        break;
      }
    }

    // Get affiliate information from localStorage first (for offline support), then try Firestore
    let affiliateId = null;
    let affiliateCode = null;

    // First, try localStorage (works offline)
    if (typeof window !== "undefined") {
      affiliateCode = localStorage.getItem("affiliateCode");
      affiliateId = localStorage.getItem("affiliateId");
    }

    // Then try to get from Firestore (if online)
    try {
      if (userData?.uid) {
        // For authenticated users, get from user document
        const userRef = doc(db, "users", userData.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userDocData = userSnap.data();
          // Use Firestore data if available, otherwise keep localStorage data
          affiliateId = userDocData.affiliateId || affiliateId;
          affiliateCode = userDocData.affiliateCode || affiliateCode;
        }
      } else {
        // For guest users, get from session document
        const sessionId = typeof window !== "undefined" ? localStorage.getItem("guestSessionId") : null;
        if (sessionId) {
          const sessionRef = doc(db, "guestSessions", sessionId);
          const sessionSnap = await getDoc(sessionRef);
          if (sessionSnap.exists()) {
            const sessionData = sessionSnap.data();
            // Use Firestore data if available, otherwise keep localStorage data
            affiliateId = sessionData.affiliateId || affiliateId;
            affiliateCode = sessionData.affiliateCode || affiliateCode;
          }
        }
      }
    } catch (affiliateError) {
      console.error("Error fetching affiliate information from Firestore:", affiliateError);
      // Continue with localStorage data if Firestore fails (offline mode)
    }

    const bookingData = {
      ...processedData,
      productType: "flight_search",
      orderStatus: "pending",
      paymentStatus: "unpaid",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      // User details - prioritize form data over userData
      userName:
        userNameFromForm ||
        userData?.displayName ||
        userData?.userName ||
        "",
      userEmail:
        userEmailFromForm || userData?.email || userData?.userEmail || "",
      userPhone:
        userPhoneFromForm ||
        userData?.phoneNumber ||
        userData?.userPhone ||
        "",
      userId: userData?.uid || "",
    };

    // Add affiliate tracking if available
    if (affiliateId) {
      bookingData.affiliateId = affiliateId;
    }
    if (affiliateCode) {
      bookingData.affiliateCode = affiliateCode;
    }

    const docRef = await addDoc(collection(db, FLIGHTS_COLLECTION), bookingData);
    return { success: true, id: docRef.id };
  } catch (error) {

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

    throw error;
  }
};

// Update flight booking status
export const updateFlightBookingStatus = async (bookingId, status) => {
  try {
    const bookingRef = doc(db, FLIGHTS_COLLECTION, bookingId);
    await updateDoc(bookingRef, {
      status,
      updatedAt: new Date().toISOString(),
    });
    return { success: true };
  } catch (error) {

    throw error;
  }
};

// Delete flight booking
export const deleteFlightBooking = async (bookingId) => {
  try {
    await deleteDoc(doc(db, FLIGHTS_COLLECTION, bookingId));
    return { success: true };
  } catch (error) {

    throw error;
  }
};
