import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "firebase/firestore";
import { db } from "../firebase/config";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

/**
 * Check if a user is the main admin
 */
export const isMainAdmin = (user) => {
  return user && user.email === ADMIN_EMAIL;
};

/**
 * Check if a user is a team member by checking Firestore
 */
export const isTeamMember = async (user) => {
  if (!user || !user.uid) return false;

  try {
    // First try to get by document ID (authUid)
    const memberDoc = await getDoc(doc(db, "workTeamMembers", user.uid));

    if (memberDoc.exists()) {
      return true;
    }

    // If not found by ID, search by email (only if user is admin to avoid permission errors)
    if (isMainAdmin(user)) {
      const membersRef = collection(db, "workTeamMembers");
      const emailQuery = query(membersRef, where("email", "==", user.email));
      const emailSnapshot = await getDocs(emailQuery);

      if (!emailSnapshot.empty) {
        return true;
      }

      // Also check by authUid field
      const authUidQuery = query(membersRef, where("authUid", "==", user.uid));
      const authUidSnapshot = await getDocs(authUidQuery);
      return !authUidSnapshot.empty;
    }

    // For non-admin users, we can't query the collection, so return false
    // They should be able to read their own document via getDoc which we already tried
    return false;
  } catch (error) {
    // If it's a permission error and user is not admin, it's expected
    if (error.code === "permission-denied" && !isMainAdmin(user)) {
      return false;
    }
    console.error("Error checking team member:", error);
    return false;
  }
};

/**
 * Get team member data from Firestore
 */
export const getTeamMemberData = async (user) => {
  if (!user || !user.uid) return null;

  try {
    // First try to get by document ID (authUid)
    let memberDoc = await getDoc(doc(db, "workTeamMembers", user.uid));

    if (!memberDoc.exists()) {
      // Search by email
      const membersRef = collection(db, "workTeamMembers");
      const emailQuery = query(membersRef, where("email", "==", user.email));
      const emailSnapshot = await getDocs(emailQuery);

      if (!emailSnapshot.empty) {
        memberDoc = emailSnapshot.docs[0];
      } else {
        // Search by authUid field
        const authUidQuery = query(membersRef, where("authUid", "==", user.uid));
        const authUidSnapshot = await getDocs(authUidQuery);
        if (!authUidSnapshot.empty) {
          memberDoc = authUidSnapshot.docs[0];
        }
      }
    }

    if (memberDoc && memberDoc.exists()) {
      return { id: memberDoc.id, ...memberDoc.data() };
    }

    return null;
  } catch (error) {
    console.error("Error getting team member data:", error);
    return null;
  }
};

/**
 * Check if user has access to admin dashboard (either main admin, fullAccess team member, or regular team member)
 */
export const hasAdminAccess = async (user) => {
  if (!user) return false;

  if (isMainAdmin(user)) {
    return true;
  }

  // Check if user is a team member
  const isMember = await isTeamMember(user);
  if (!isMember) {
    return false;
  }

  // Check if user has fullAccess
  const memberData = await getTeamMemberData(user);
  if (memberData && memberData.permissions && memberData.permissions.fullAccess === true) {
    return true;
  }

  // Regular team member (has some permissions but not fullAccess)
  return true;
};

/**
 * Check if user has full admin access (main admin or fullAccess team member)
 */
export const hasFullAdminAccess = async (user) => {
  if (!user) return false;

  if (isMainAdmin(user)) {
    return true;
  }

  try {
    const memberData = await getTeamMemberData(user);
    return memberData && memberData.permissions && memberData.permissions.fullAccess === true;
  } catch (error) {
    console.error("Error checking full admin access:", error);
    return false;
  }
};

/**
 * Check if user has a specific permission
 * @param {Object} user - Firebase Auth user object
 * @param {string} permissionPath - Permission path like "orders.orders" or "fullAccess"
 * @returns {Promise<boolean>}
 */
export const hasPermission = async (user, permissionPath) => {
  if (!user) return false;

  // Main admin has all permissions
  if (isMainAdmin(user)) {
    return true;
  }

  try {
    const memberData = await getTeamMemberData(user);
    if (!memberData || !memberData.permissions) {
      return false;
    }

    // Check for fullAccess
    if (memberData.permissions.fullAccess === true) {
      return true;
    }

    // Navigate through permission path (e.g., "orders.orders")
    const pathParts = permissionPath.split(".");
    let current = memberData.permissions;

    for (const part of pathParts) {
      if (current && typeof current === "object" && part in current) {
        current = current[part];
      } else {
        return false;
      }
    }

    return current === true;
  } catch (error) {
    console.error("Error checking permission:", error);
    return false;
  }
};

/**
 * Check if user has permission to access a specific admin page based on route path
 * @param {Object} user - Firebase Auth user object
 * @param {string} pathname - Route pathname (e.g., "/admin/visas", "/admin/hotels")
 * @returns {Promise<boolean>}
 */
export const checkPagePermission = async (user, pathname) => {
  if (!user) return false;

  // Main admin has all permissions
  if (isMainAdmin(user)) {
    return true;
  }

  // Check if user has admin access first
  const hasAccess = await hasAdminAccess(user);
  if (!hasAccess) {
    return false;
  }

  // Check if user has fullAccess - if yes, allow all pages
  const hasFullAccess = await hasPermission(user, "fullAccess");
  if (hasFullAccess) {
    return true;
  }

  // Map route paths to permission paths
  const routePermissionMap = {
    // Orders
    "/admin/umrah-form-submissions": "orders.orders",
    "/admin/alhaj-form-submissions": "orders.orders",
    "/admin/visa-applications": "orders.orders",
    "/admin/flight-reservations": "orders.orders",
    "/admin/store-orders": "orders.orders",
    "/admin/visa-payments": "orders.orders",
    "/admin/hotel-payments": "orders.orders",
    "/admin/transportation-payments": "orders.orders",
    "/admin/attraction-payments": "orders.orders",
    "/admin/store-payments": "orders.orders",
    "/admin/abandoned-carts": "orders.abandoned_carts",

    // Products
    "/admin/visas": "products.view_products",
    "/admin/hotels": "products.view_products",
    "/admin/attractions": "products.view_products",
    "/admin/transportation-options": "products.view_products",
    "/admin/store-dashboard": "products.view_products",
    "/admin/umrah-package-manager": "products.view_products",
    "/admin/alhaj": "products.view_products",

    // Marketing
    "/admin/affiliate-marketing": "marketing.affiliate",
    "/admin/loyalty-program": "marketing.loyalty",

    // Field values (admin settings)
    "/admin/field-values": "home.home",
    "/admin/visa-form-fields": "home.home",
    "/admin/product-filters": "home.home",
    "/admin/complaints": "home.home",
  };

  // Get permission path for this route
  const permissionPath = routePermissionMap[pathname];

  // If no specific permission mapped, deny access (unless fullAccess)
  if (!permissionPath) {
    return false;
  }

  // Check specific permission
  return await hasPermission(user, permissionPath);
};

