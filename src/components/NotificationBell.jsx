import React, { useState, useEffect, useRef, useCallback } from "react";
import { FaBell } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import {
  getUserNotifications,
  markNotificationAsRead,
  getUnreadNotificationCount,
} from "../services/notificationService";
import { Link, useNavigate } from "react-router-dom";

const NotificationBell = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const data = await getUserNotifications(currentUser.uid, 10);
      // Ensure we filter out any deleted notifications and handle null/undefined
      const validNotifications = (data || []).filter(
        (n) => n && !n.deleted && n.id
      );
      setNotifications(validNotifications);
    } catch (error) {
      console.error("Error loading notifications:", error);
      setNotifications([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  const loadUnreadCount = useCallback(async () => {
    if (!currentUser) return;
    try {
      const count = await getUnreadNotificationCount(currentUser.uid);
      setUnreadCount(count);
    } catch (error) {
      console.error("Error loading unread count:", error);
    }
  }, [currentUser]);

  // Load unread count periodically (only when component mounts)
  useEffect(() => {
    if (currentUser) {
      loadUnreadCount();
      // Refresh count every 30 seconds
      const countInterval = setInterval(() => {
        loadUnreadCount();
      }, 30000);

      return () => clearInterval(countInterval);
    }
  }, [currentUser, loadUnreadCount]);

  // Load notifications only when dropdown opens
  useEffect(() => {
    if (currentUser && isOpen) {
      // Set loading immediately when dropdown opens
      setLoading(true);
      // Clear previous notifications to show loading state immediately
      setNotifications([]);
      // Then load notifications
      loadNotifications();
      // Refresh notifications every 10 seconds while dropdown is open
      const notificationInterval = setInterval(() => {
        loadNotifications();
        loadUnreadCount();
      }, 10000);

      return () => clearInterval(notificationInterval);
    } else if (!isOpen) {
      // Reset loading state when dropdown closes
      setLoading(false);
    }
  }, [currentUser, isOpen, loadNotifications, loadUnreadCount]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = async (notification) => {
    // Mark as read if unread
    if (!notification.read) {
      try {
        await markNotificationAsRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (error) {
        console.error("Error marking notification as read:", error);
      }
    }
    // Navigate to notifications page with notification ID
    setIsOpen(false);
    navigate(`/notifications?notificationId=${notification.id}`);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "الآن";
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    if (hours < 24) return `منذ ${hours} ساعة`;
    if (days < 7) return `منذ ${days} يوم`;
    return date.toLocaleDateString("ar-SA");
  };

  if (!currentUser) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-700 hover:text-[hsl(173,100%,25%)] transition-colors cursor-pointer"
      >
        <FaBell className="text-xl" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-[400px] overflow-hidden">
          <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,35%)] text-white">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">الإشعارات</h3>
              {unreadCount > 0 && (
                <span className="bg-white text-[hsl(173,100%,25%)] px-2 py-1 rounded-full text-xs font-semibold">
                  {unreadCount} غير مقروء
                </span>
              )}
            </div>
          </div>

          <div className="overflow-y-auto max-h-80">
            {loading ? (
              <div className="p-4 text-center text-gray-500">
                <div className="flex items-center justify-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[hsl(173,100%,25%)]"></div>
                  <span>جاري التحميل...</span>
                </div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                لا توجد إشعارات
              </div>
            ) : (
              notifications
                .filter((n) => n && n.id) // Additional safety filter
                .map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                      !notification.read ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
                          !notification.read ? "bg-blue-500" : "bg-gray-300"
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm text-gray-900 mb-1">
                          {notification.title || "إشعار بدون عنوان"}
                        </h4>
                        <span className="text-xs text-gray-400">
                          {formatDate(notification.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-3 border-t border-gray-200 bg-gray-50">
              <Link
                to="/notifications"
                onClick={() => setIsOpen(false)}
                className="block text-center text-sm text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,35%)] font-medium cursor-pointer"
              >
                عرض جميع الإشعارات
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
