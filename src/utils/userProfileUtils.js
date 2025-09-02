// Utility functions for handling user profile data in admin pages

/**
 * Get the best available phone number from a booking/order object
 * @param {Object} order - The order/booking object
 * @returns {string} - The phone number or "غير محدد" if not found
 */
export const getPhoneNumber = (order) => {
  // Check all possible phone number fields
  const phoneNumber =
    order.customerPhone ||
    order.phoneNumber ||
    order.phone ||
    order.customer?.phoneNumber ||
    order.customer?.phone ||
    order.user?.phoneNumber ||
    order.user?.phone ||
    order.userProfile?.phoneNumber ||
    order.userProfile?.phone;

  return phoneNumber || "غير محدد";
};

/**
 * Get the best available customer name from a booking/order object
 * @param {Object} order - The order/booking object
 * @returns {string} - The customer name or "غير محدد" if not found
 */
export const getCustomerName = (order) => {
  const customerName =
    order.customerName ||
    order.customer?.name ||
    order.user?.displayName ||
    order.userProfile?.displayName ||
    order.name;

  return customerName || "غير محدد";
};

/**
 * Get the best available customer email from a booking/order object
 * @param {Object} order - The order/booking object
 * @returns {string} - The customer email or "غير محدد" if not found
 */
export const getCustomerEmail = (order) => {
  const customerEmail =
    order.customerEmail ||
    order.customer?.email ||
    order.user?.email ||
    order.userProfile?.email ||
    order.email;

  return customerEmail || "غير محدد";
};

/**
 * Format phone number for display
 * @param {string} phone - The phone number to format
 * @returns {string} - Formatted phone number
 */
export const formatPhoneNumber = (phone) => {
  if (!phone || phone === "غير محدد") return "غير محدد";

  // Remove any non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, "");

  // If it starts with +966, format as Saudi number
  if (cleaned.startsWith("+966")) {
    return cleaned.replace("+966", "+966 ");
  }

  // If it starts with 966, add +
  if (cleaned.startsWith("966")) {
    return "+966 " + cleaned.substring(3);
  }

  // If it starts with 0, assume Saudi number
  if (cleaned.startsWith("0")) {
    return "+966 " + cleaned.substring(1);
  }

  // If it starts with 5, assume Saudi mobile
  if (cleaned.startsWith("5") && cleaned.length === 9) {
    return "+966 " + cleaned;
  }

  return cleaned;
};

/**
 * Migrate existing user phone number to Firestore profile
 * This function helps users who registered before the phone number fix
 */
export const migrateUserPhoneNumber = async (currentUser, db) => {
  try {
    if (!currentUser || !currentUser.uid) {
      console.error("No current user available for migration");
      return false;
    }

    // Check if user already has a profile in Firestore
    const { doc, getDoc, setDoc } = await import("firebase/firestore");
    const userRef = doc(db, "users", currentUser.uid);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();
      // If phone number already exists, no migration needed
      if (userData.phoneNumber || userData.phone) {
        console.log("User already has phone number in profile");
        return true;
      }
    }

    // Try to get phone number from various possible sources
    let phoneNumber = null;

    // Check if user has phone number in their registration data
    // This would be stored in localStorage or sessionStorage from registration
    const registrationData = localStorage.getItem(
      `user_${currentUser.uid}_registration`
    );
    if (registrationData) {
      try {
        const parsed = JSON.parse(registrationData);
        phoneNumber = parsed.phoneNumber || parsed.phone;
      } catch (e) {
        console.error("Error parsing registration data:", e);
      }
    }

    // If no phone number found, migration not possible
    if (!phoneNumber) {
      console.log("No phone number found for migration");
      return false;
    }

    // Create or update user profile with phone number
    await setDoc(
      userRef,
      {
        displayName: currentUser.displayName || "",
        email: currentUser.email || "",
        phoneNumber,
        phone: phoneNumber,
        migratedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

    console.log("Successfully migrated phone number to Firestore");
    return true;
  } catch (error) {
    console.error("Error migrating user phone number:", error);
    return false;
  }
};

/**
 * Fetch user profile data from Firestore by user ID
 * This allows admins to see phone numbers for all users
 */
export const fetchUserProfile = async (userId, db) => {
  try {
    if (!userId || !db) {
      console.log("No userId or db provided for fetchUserProfile");
      return null;
    }

    const { doc, getDoc } = await import("firebase/firestore");
    const userRef = doc(db, "users", userId);
    const userDoc = await getDoc(userRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();
      console.log("User profile found:", userData);
      return userData;
    } else {
      console.log("No user profile found for userId:", userId);
      return null;
    }
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }
};

/**
 * Enhanced function to get phone number with fallback to user profile
 */
export const getPhoneNumberWithProfile = async (order, db) => {
  try {
    // First try to get phone number from order data
    let phoneNumber = getPhoneNumber(order);

    if (phoneNumber && phoneNumber !== "-" && phoneNumber !== "غير محدد") {
      return phoneNumber;
    }

    // If no phone number in order, try to fetch from user profile
    if (order.userId && db) {
      const userProfile = await fetchUserProfile(order.userId, db);
      if (userProfile && (userProfile.phoneNumber || userProfile.phone)) {
        console.log("Found phone number in user profile:", userProfile.phoneNumber || userProfile.phone);
        return userProfile.phoneNumber || userProfile.phone;
      }
    }

    // Fallback to order data
    return getPhoneNumber(order);
  } catch (error) {
    console.error("Error in getPhoneNumberWithProfile:", error);
    return getPhoneNumber(order);
  }
};

/**
 * Enhanced function to get customer name with fallback to user profile
 */
export const getCustomerNameWithProfile = async (order, db) => {
  try {
    // First try to get name from order data
    let customerName = getCustomerName(order);

    if (customerName && customerName !== "-" && customerName !== "غير محدد") {
      return customerName;
    }

    // If no name in order, try to fetch from user profile
    if (order.userId && db) {
      const userProfile = await fetchUserProfile(order.userId, db);
      if (userProfile && userProfile.displayName) {
        console.log("Found name in user profile:", userProfile.displayName);
        return userProfile.displayName;
      }
    }

    // Fallback to order data
    return getCustomerName(order);
  } catch (error) {
    console.error("Error in getCustomerNameWithProfile:", error);
    return getCustomerName(order);
  }
};

/**
 * Enhanced function to get customer email with fallback to user profile
 */
export const getCustomerEmailWithProfile = async (order, db) => {
  try {
    // First try to get email from order data
    let customerEmail = getCustomerEmail(order);

    if (customerEmail && customerEmail !== "-" && customerEmail !== "غير محدد") {
      return customerEmail;
    }

    // If no email in order, try to fetch from user profile
    if (order.userId && db) {
      const userProfile = await fetchUserProfile(order.userId, db);
      if (userProfile && userProfile.email) {
        console.log("Found email in user profile:", userProfile.email);
        return userProfile.email;
      }
    }

    // Fallback to order data
    return getCustomerEmail(order);
  } catch (error) {
    console.error("Error in getCustomerEmailWithProfile:", error);
    return getCustomerEmail(order);
  }
};
