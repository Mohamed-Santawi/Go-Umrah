// Notification Service - Internal platform notifications
import {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  updateDoc,
  doc,
  serverTimestamp,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../firebase/config";

/**
 * Send a notification to a user
 * @param {string} userId - User ID to send notification to
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {string} type - Notification type (reminder, order, system, etc.)
 * @param {Object} metadata - Additional metadata (cartId, orderId, etc.)
 * @returns {Promise<string>} - Notification ID
 */
export const sendNotification = async (
  userId,
  title,
  message,
  type = "reminder",
  metadata = {}
) => {
  try {
    // Filter out undefined values from metadata
    const cleanMetadata = Object.keys(metadata).reduce((acc, key) => {
      if (metadata[key] !== undefined && metadata[key] !== null) {
        acc[key] = metadata[key];
      }
      return acc;
    }, {});

    const notificationRef = await addDoc(collection(db, "notifications"), {
      userId,
      title,
      message,
      type,
      read: false,
      metadata: cleanMetadata,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return notificationRef.id;
  } catch (error) {
    console.error("Error sending notification:", error);
    throw new Error("Failed to send notification");
  }
};

/**
 * Get all notifications for a user
 * @param {string} userId - User ID
 * @param {number} limitCount - Maximum number of notifications to fetch
 * @returns {Promise<Array>} - Array of notifications
 */
export const getUserNotifications = async (userId, limitCount = 50) => {
  try {
    // First try with orderBy, if it fails (index missing), try without
    let q;
    try {
      q = query(
        collection(db, "notifications"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(limitCount)
      );
      const querySnapshot = await getDocs(q);
      const notifications = querySnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter((n) => !n.deleted); // Filter out deleted notifications

      // Sort manually if orderBy didn't work properly
      return notifications.sort((a, b) => {
        const aTime = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : a.createdAt?.seconds * 1000 || 0;
        const bTime = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : b.createdAt?.seconds * 1000 || 0;
        return bTime - aTime;
      });
    } catch (orderByError) {
      // If orderBy fails (index missing), fetch without orderBy and sort in memory
      console.warn("orderBy failed, fetching without orderBy:", orderByError);
      q = query(
        collection(db, "notifications"),
        where("userId", "==", userId),
        limit(limitCount * 2) // Fetch more to account for sorting
      );
      const querySnapshot = await getDocs(q);
      const notifications = querySnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .filter((n) => !n.deleted); // Filter out deleted notifications

      // Sort by createdAt in memory
      return notifications
        .sort((a, b) => {
          const aTime = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : a.createdAt?.seconds * 1000 || 0;
          const bTime = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : b.createdAt?.seconds * 1000 || 0;
          return bTime - aTime;
        })
        .slice(0, limitCount);
    }
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }
};

/**
 * Mark notification as read
 * @param {string} notificationId - Notification ID
 * @returns {Promise<void>}
 */
export const markNotificationAsRead = async (notificationId) => {
  try {
    const notificationRef = doc(db, "notifications", notificationId);
    await updateDoc(notificationRef, {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    throw new Error("Failed to mark notification as read");
  }
};

/**
 * Mark all notifications as read for a user
 * @param {string} userId - User ID
 * @returns {Promise<void>}
 */
export const markAllNotificationsAsRead = async (userId) => {
  try {
    const notifications = await getUserNotifications(userId, 1000);
    const unreadNotifications = notifications.filter((n) => !n.read);

    const updatePromises = unreadNotifications.map((notification) =>
      markNotificationAsRead(notification.id)
    );

    await Promise.all(updatePromises);
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    throw new Error("Failed to mark all notifications as read");
  }
};

/**
 * Get unread notification count for a user
 * @param {string} userId - User ID
 * @returns {Promise<number>} - Count of unread notifications
 */
export const getUnreadNotificationCount = async (userId) => {
  try {
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", userId),
      where("read", "==", false)
    );

    const querySnapshot = await getDocs(q);
    // Filter out deleted notifications
    const unreadCount = querySnapshot.docs.filter(
      (doc) => !doc.data().deleted
    ).length;
    return unreadCount;
  } catch (error) {
    console.error("Error getting unread count:", error);
    return 0;
  }
};

/**
 * Delete a notification
 * @param {string} notificationId - Notification ID
 * @returns {Promise<void>}
 */
export const deleteNotification = async (notificationId) => {
  try {
    const notificationRef = doc(db, "notifications", notificationId);
    await updateDoc(notificationRef, {
      deleted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw new Error("Failed to delete notification");
  }
};

