import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  deleteDoc,
  setDoc,
  query,
  where,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import { onAuthStateChanged } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { getFunctions, connectFunctionsEmulator } from "firebase/functions";
import * as XLSX from "xlsx";
import {
  FaUser,
  FaEnvelope,
  FaPhone,
  FaCalendarAlt,
  FaEye,
  FaTimes,
  FaSearch,
  FaSpinner,
  FaTrash,
  FaUpload,
  FaFileExcel,
} from "react-icons/fa";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });
  const [affiliateData, setAffiliateData] = useState(null);
  const [loadingAffiliate, setLoadingAffiliate] = useState(false);
  const [affiliateTotalSales, setAffiliateTotalSales] = useState(0);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    // Filter users based on search term
    if (searchTerm.trim() === "") {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter((user) => {
        const searchLower = searchTerm.toLowerCase();
        const name = (user.displayName || "").toLowerCase();
        const email = (user.email || "").toLowerCase();
        const phone = (user.phoneNumber || user.phone || "").toLowerCase();
        return (
          name.includes(searchLower) ||
          email.includes(searchLower) ||
          phone.includes(searchLower)
        );
      });
      setFilteredUsers(filtered);
    }
  }, [searchTerm, users]);

  const loadUsers = async () => {
    try {
      setLoading(true);

      const functions = getFunctions();
      const listAllUsers = httpsCallable(functions, "listAllUsers");

      try {
        // Try to fetch from Firebase Authentication via Cloud Function
        const result = await listAllUsers();
        const authUsers = result.data.users || [];

        // Sync users to Firestore (create documents for users that don't exist)
        const syncPromises = authUsers.map(async (authUser) => {
          const userRef = doc(db, "users", authUser.uid);
          const userDoc = await getDoc(userRef);

          if (!userDoc.exists()) {
            // Create Firestore document if it doesn't exist
            await setDoc(userRef, {
              displayName: authUser.displayName || "",
              email: authUser.email || "",
              phoneNumber: authUser.phoneNumber || "",
              phone: authUser.phoneNumber || "",
              emailVerified: authUser.emailVerified || false,
              disabled: authUser.disabled || false,
              createdAt: authUser.metadata?.creationTime
                ? new Date(authUser.metadata.creationTime).toISOString()
                : new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        });

        await Promise.all(syncPromises);

        // Fetch from Firestore to get all data (including any additional fields)
        const usersSnapshot = await getDocs(collection(db, "users"));
        const firestoreUsers = usersSnapshot.docs.map((doc) => ({
          id: doc.id,
          uid: doc.id,
          ...doc.data(),
        }));

        // Merge Auth data with Firestore data
        const mergedUsers = firestoreUsers.map((firestoreUser) => {
          const authUser = authUsers.find(
            (u) => u.uid === firestoreUser.uid || u.uid === firestoreUser.id
          );
          if (authUser) {
            return {
              ...firestoreUser,
              email: authUser.email || firestoreUser.email,
              displayName: authUser.displayName || firestoreUser.displayName,
              emailVerified: authUser.emailVerified,
              disabled: authUser.disabled,
              phoneNumber: authUser.phoneNumber || firestoreUser.phoneNumber,
              phone: authUser.phoneNumber || firestoreUser.phone,
              createdAt:
                firestoreUser.createdAt ||
                (authUser.metadata?.creationTime
                  ? new Date(authUser.metadata.creationTime).toISOString()
                  : new Date().toISOString()),
            };
          }
          return firestoreUser;
        });

        // Also add Auth users that don't have Firestore documents yet
        authUsers.forEach((authUser) => {
          const exists = mergedUsers.some(
            (u) => u.uid === authUser.uid || u.id === authUser.uid
          );
          if (!exists) {
            mergedUsers.push({
              id: authUser.uid,
              uid: authUser.uid,
              displayName: authUser.displayName || "",
              email: authUser.email || "",
              phoneNumber: authUser.phoneNumber || "",
              phone: authUser.phoneNumber || "",
              emailVerified: authUser.emailVerified || false,
              disabled: authUser.disabled || false,
              createdAt: authUser.metadata?.creationTime
                ? new Date(authUser.metadata.creationTime).toISOString()
                : new Date().toISOString(),
            });
          }
        });

        // Fetch all affiliates once to check in memory (more efficient)
        let affiliatesMap = new Map();
        try {
          const affiliatesRef = collection(db, "affiliates");
          const affiliatesSnapshot = await getDocs(affiliatesRef);
          affiliatesSnapshot.docs.forEach((doc) => {
            const data = doc.data();
            // Map by email
            if (data.email) {
              affiliatesMap.set(`email:${data.email}`, doc.id);
            }
            // Map by phone
            if (data.phone) {
              affiliatesMap.set(`phone:${data.phone}`, doc.id);
            }
            if (data.phoneNumber) {
              affiliatesMap.set(`phone:${data.phoneNumber}`, doc.id);
            }
          });
        } catch (err) {
          console.error("Error fetching affiliates:", err);
        }

        // Check which users are affiliates using in-memory map
        const usersWithAffiliateStatus = mergedUsers.map((user) => {
          // Check if user has affiliateId
          if (user.affiliateId) {
            return { ...user, isAffiliate: true };
          }

          // Check if user email/phone matches an affiliate using map
          let isAffiliate = false;
          if (user.email && affiliatesMap.has(`email:${user.email}`)) {
            isAffiliate = true;
          }

          if (!isAffiliate && (user.phoneNumber || user.phone)) {
            const phone = user.phoneNumber || user.phone;
            if (affiliatesMap.has(`phone:${phone}`)) {
              isAffiliate = true;
            }
          }

          return { ...user, isAffiliate };
        });

        // Sort by creation date (newest first)
        usersWithAffiliateStatus.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

        setUsers(usersWithAffiliateStatus);
        setFilteredUsers(usersWithAffiliateStatus);
      } catch (cloudFunctionError) {
        // Fallback to Firestore only
        const usersSnapshot = await getDocs(collection(db, "users"));
        const usersData = usersSnapshot.docs.map((doc) => ({
          id: doc.id,
          uid: doc.id,
          ...doc.data(),
        }));

        // Fetch all affiliates once to check in memory (fallback - more efficient)
        let affiliatesMap = new Map();
        try {
          const affiliatesRef = collection(db, "affiliates");
          const affiliatesSnapshot = await getDocs(affiliatesRef);
          affiliatesSnapshot.docs.forEach((doc) => {
            const data = doc.data();
            // Map by email
            if (data.email) {
              affiliatesMap.set(`email:${data.email}`, doc.id);
            }
            // Map by phone
            if (data.phone) {
              affiliatesMap.set(`phone:${data.phone}`, doc.id);
            }
            if (data.phoneNumber) {
              affiliatesMap.set(`phone:${data.phoneNumber}`, doc.id);
            }
          });
        } catch (err) {
          console.error("Error fetching affiliates:", err);
        }

        // Check which users are affiliates using in-memory map
        const usersWithAffiliateStatus = usersData.map((user) => {
          // Check if user has affiliateId
          if (user.affiliateId) {
            return { ...user, isAffiliate: true };
          }

          // Check if user email/phone matches an affiliate using map
          let isAffiliate = false;
          if (user.email && affiliatesMap.has(`email:${user.email}`)) {
            isAffiliate = true;
          }

          if (!isAffiliate && (user.phoneNumber || user.phone)) {
            const phone = user.phoneNumber || user.phone;
            if (affiliatesMap.has(`phone:${phone}`)) {
              isAffiliate = true;
            }
          }

          return { ...user, isAffiliate };
        });

        usersWithAffiliateStatus.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA;
        });

        setUsers(usersWithAffiliateStatus);
        setFilteredUsers(usersWithAffiliateStatus);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (user) => {
    setSelectedUser(user);
    setShowDetailsModal(true);
    setAffiliateData(null);
    setAffiliateTotalSales(0);

    // Check if user is an affiliate and fetch affiliate data
    if (user.affiliateId || user.email || user.phoneNumber || user.phone) {
      await fetchAffiliateData(user);
    }
  };

  const fetchAffiliateData = async (user) => {
    setLoadingAffiliate(true);
    try {
      let affiliateDoc = null;

      // First, try to find affiliate by affiliateId if user has it
      if (user.affiliateId) {
        try {
          const affiliateRef = doc(db, "affiliates", user.affiliateId);
          affiliateDoc = await getDoc(affiliateRef);
          if (affiliateDoc.exists()) {
            const affiliateInfo = {
              id: affiliateDoc.id,
              ...affiliateDoc.data(),
            };
            setAffiliateData(affiliateInfo);
            // Calculate total sales
            const sales = await calculateTotalSales(affiliateInfo.id);
            setAffiliateTotalSales(sales);
            setLoadingAffiliate(false);
            return;
          }
        } catch (err) {
          console.error("Error fetching affiliate by ID:", err);
        }
      }

      // If not found by ID, try to find by email
      if (!affiliateDoc?.exists() && user.email) {
        try {
          const affiliatesRef = collection(db, "affiliates");
          const emailQuery = query(affiliatesRef, where("email", "==", user.email));
          const emailSnapshot = await getDocs(emailQuery);
          if (!emailSnapshot.empty) {
            affiliateDoc = emailSnapshot.docs[0];
            const affiliateInfo = {
              id: affiliateDoc.id,
              ...affiliateDoc.data(),
            };
            setAffiliateData(affiliateInfo);
            // Calculate total sales
            const sales = await calculateTotalSales(affiliateInfo.id);
            setAffiliateTotalSales(sales);
            setLoadingAffiliate(false);
            return;
          }
        } catch (err) {
          console.error("Error fetching affiliate by email:", err);
        }
      }

      // If not found by email, try to find by phone
      if (!affiliateDoc?.exists() && (user.phoneNumber || user.phone)) {
        try {
          const phone = user.phoneNumber || user.phone;
          const affiliatesRef = collection(db, "affiliates");
          const phoneQuery = query(affiliatesRef, where("phone", "==", phone));
          const phoneSnapshot = await getDocs(phoneQuery);
          if (!phoneSnapshot.empty) {
            affiliateDoc = phoneSnapshot.docs[0];
            const affiliateInfo = {
              id: affiliateDoc.id,
              ...affiliateDoc.data(),
            };
            setAffiliateData(affiliateInfo);
            // Calculate total sales
            const sales = await calculateTotalSales(affiliateInfo.id);
            setAffiliateTotalSales(sales);
            setLoadingAffiliate(false);
            return;
          }
        } catch (err) {
          console.error("Error fetching affiliate by phone:", err);
        }
      }

      // If still not found, try phoneNumber field
      if (!affiliateDoc?.exists() && user.phoneNumber) {
        try {
          const affiliatesRef = collection(db, "affiliates");
          const phoneNumberQuery = query(affiliatesRef, where("phoneNumber", "==", user.phoneNumber));
          const phoneNumberSnapshot = await getDocs(phoneNumberQuery);
          if (!phoneNumberSnapshot.empty) {
            affiliateDoc = phoneNumberSnapshot.docs[0];
            const affiliateInfo = {
              id: affiliateDoc.id,
              ...affiliateDoc.data(),
            };
            setAffiliateData(affiliateInfo);
            // Calculate total sales
            const sales = await calculateTotalSales(affiliateInfo.id);
            setAffiliateTotalSales(sales);
            setLoadingAffiliate(false);
            return;
          }
        } catch (err) {
          console.error("Error fetching affiliate by phoneNumber:", err);
        }
      }

      // User is not an affiliate
      setAffiliateData(null);
      setAffiliateTotalSales(0);
    } catch (error) {
      console.error("Error fetching affiliate data:", error);
      setAffiliateData(null);
      setAffiliateTotalSales(0);
    } finally {
      setLoadingAffiliate(false);
    }
  };

  const calculateTotalSales = async (affiliateId) => {
    if (!affiliateId) return 0;

    try {
      // Fetch all bookings with this affiliateId
      const bookingsRef = collection(db, "bookings");
      const bookingsQuery = query(bookingsRef, where("affiliateId", "==", affiliateId));
      const bookingsSnapshot = await getDocs(bookingsQuery);

      let totalSales = 0;
      bookingsSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        // Only count paid or pending_review orders
        if (data.paymentStatus === "paid" || data.paymentStatus === "pending_review") {
          totalSales += data.totalPrice || 0;
        }
      });

      // Also check transportationBookings
      const transportRef = collection(db, "transportationBookings");
      const transportQuery = query(transportRef, where("affiliateId", "==", affiliateId));
      const transportSnapshot = await getDocs(transportQuery);

      transportSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        if (data.paymentStatus === "paid" || data.paymentStatus === "pending_review") {
          totalSales += data.totalPrice || 0;
        }
      });

      return totalSales;
    } catch (error) {
      console.error("Error calculating total sales:", error);
      return 0;
    }
  };

  const handleDeleteClick = (user, e) => {
    e.stopPropagation(); // Prevent card click event
    setUserToDelete(user);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!userToDelete) return;

    try {
      const userId = userToDelete.uid || userToDelete.id;
      const functions = getFunctions();
      const deleteUserFromAuth = httpsCallable(functions, "deleteUserFromAuth");

      try {
        // Delete from Firebase Authentication
        await deleteUserFromAuth({ userId });
      } catch (authError) {
        // Continue to delete from Firestore even if Auth deletion fails
      }

      // Delete user from Firestore
      await deleteDoc(doc(db, "users", userToDelete.id));

      // Update UI
      setUsers((prev) => prev.filter((user) => user.id !== userToDelete.id));
      setFilteredUsers((prev) =>
        prev.filter((user) => user.id !== userToDelete.id)
      );
      setShowDeleteModal(false);
      setUserToDelete(null);
      setShowDetailsModal(false);
      setSelectedUser(null);

      // Show success message
      setSuccessMessage("تم حذف المستخدم بنجاح من Firebase Authentication و Firestore");
      setShowSuccessMessage(true);
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessMessage("");
      }, 3000);
    } catch (error) {
      alert("حدث خطأ أثناء حذف المستخدم: " + error.message);
    }
  };

  const handleImportExcel = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Check file type
    if (
      !file.name.endsWith(".xlsx") &&
      !file.name.endsWith(".xls") &&
      !file.name.endsWith(".csv")
    ) {
      alert("يرجى اختيار ملف Excel (.xlsx, .xls) أو CSV");
      return;
    }

    try {
      setImporting(true);
      setImportProgress({ current: 0, total: 0 });

      // Read Excel file
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: "array" });

          // Get first sheet
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];

          // Convert to JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet);

          if (jsonData.length === 0) {
            alert("الملف فارغ أو لا يحتوي على بيانات");
            setImporting(false);
            return;
          }

          setImportProgress({ current: 0, total: jsonData.length });

          let successCount = 0;
          let errorCount = 0;
          const errors = [];

          // Process each row
          for (let i = 0; i < jsonData.length; i++) {
            const row = jsonData[i];
            setImportProgress({ current: i + 1, total: jsonData.length });

            try {
              // Extract data from row (handle different column names)
              // Try multiple possible column name variations
              const name =
                row.Name ||
                row.name ||
                row.NAME ||
                row["الاسم"] ||
                row["اسم"] ||
                row["Name"] ||
                row["name"] ||
                row["NAME"] ||
                "";
              const email =
                row.Email ||
                row.email ||
                row.EMAIL ||
                row["البريد الإلكتروني"] ||
                row["بريد"] ||
                row["Email"] ||
                row["email"] ||
                row["EMAIL"] ||
                "";
              const phone =
                row.Phone ||
                row.phone ||
                row.PHONE ||
                row["رقم الهاتف"] ||
                row["هاتف"] ||
                row["Phone"] ||
                row["phone"] ||
                row["PHONE"] ||
                "";
              const userId =
                row.ID ||
                row.id ||
                row.Id ||
                row["ID"] ||
                row["id"] ||
                row["معرف"] ||
                row["رقم"] ||
                "";

              // Extract additional fields
              const numberOfOrders =
                row["Number Of Orders"] ||
                row["numberOfOrders"] ||
                row["Number of Orders"] ||
                row["عدد الطلبات"] ||
                row["طلبات"] ||
                0;
              const points =
                row.Points ||
                row.points ||
                row.POINTS ||
                row["النقاط"] ||
                row["نقاط"] ||
                0;
              const lastLogin =
                row["Created At Last Login"] ||
                row["createdAtLastLogin"] ||
                row["Last Login"] ||
                row["lastLogin"] ||
                row["تاريخ آخر تسجيل دخول"] ||
                row["آخر دخول"] ||
                "";

              // Extract all other fields from Excel
              const gender =
                row.Gender ||
                row.gender ||
                row.GENDER ||
                row["Gender"] ||
                row["الجنس"] ||
                "";
              const birthDate =
                row["Birth Date"] ||
                row["birthDate"] ||
                row["BirthDate"] ||
                row["تاريخ الميلاد"] ||
                row["ميلاد"] ||
                "";
              const countryAF =
                row["Country AF"] ||
                row["countryAF"] ||
                row["CountryAF"] ||
                row["الدولة (عربي)"] ||
                row["الدولة"] ||
                "";
              const countryEN =
                row["Country EN"] ||
                row["countryEN"] ||
                row["CountryEN"] ||
                row["الدولة (إنجليزي)"] ||
                row["Country"] ||
                "";
              const cityAR =
                row["City (AR)"] ||
                row["cityAR"] ||
                row["CityAR"] ||
                row["المدينة (عربي)"] ||
                row["المدينة"] ||
                "";
              const cityEN =
                row["City (EN)"] ||
                row["cityEN"] ||
                row["CityEN"] ||
                row["المدينة (إنجليزي)"] ||
                row["City"] ||
                "";
              const district =
                row.District ||
                row.district ||
                row.DISTRICT ||
                row["الحي"] ||
                row["منطقة"] ||
                "";
              const street =
                row.Street ||
                row.street ||
                row.STREET ||
                row["الشارع"] ||
                row["عنوان"] ||
                "";

              // Skip if no name or email
              if (!name && !email) {
                errorCount++;
                errors.push(`الصف ${i + 2}: لا يوجد اسم أو بريد إلكتروني`);
                continue;
              }

              // Find existing user by email or phone to avoid duplicates
              let existingUserRef = null;
              let existingUserDoc = null;
              let userDocId = null;

              // First, try to find by email (most reliable)
              if (email) {
                try {
                  const emailQuery = query(
                    collection(db, "users"),
                    where("email", "==", email.trim())
                  );
                  const emailSnapshot = await getDocs(emailQuery);
                  if (!emailSnapshot.empty) {
                    existingUserDoc = emailSnapshot.docs[0];
                    existingUserRef = doc(db, "users", existingUserDoc.id);
                    userDocId = existingUserDoc.id;
                  }
                } catch (emailError) {
                  // If query fails (e.g., missing index), continue to phone check
                }
              }

              // If not found by email, try to find by phone
              if (!existingUserRef && phone) {
                try {
                  const phoneQuery = query(
                    collection(db, "users"),
                    where("phoneNumber", "==", phone.trim())
                  );
                  const phoneSnapshot = await getDocs(phoneQuery);
                  if (!phoneSnapshot.empty) {
                    existingUserDoc = phoneSnapshot.docs[0];
                    existingUserRef = doc(db, "users", existingUserDoc.id);
                    userDocId = existingUserDoc.id;
                  }
                } catch (phoneError) {
                  // If query fails, continue to ID-based check
                }
              }

              // If still not found, try by phone field (alternative field name)
              if (!existingUserRef && phone) {
                try {
                  const phoneAltQuery = query(
                    collection(db, "users"),
                    where("phone", "==", phone.trim())
                  );
                  const phoneAltSnapshot = await getDocs(phoneAltQuery);
                  if (!phoneAltSnapshot.empty) {
                    existingUserDoc = phoneAltSnapshot.docs[0];
                    existingUserRef = doc(db, "users", existingUserDoc.id);
                    userDocId = existingUserDoc.id;
                  }
                } catch (phoneAltError) {
                  // Continue to ID-based check
                }
              }

              // If not found by email or phone, use provided ID or generate one
              if (!existingUserRef) {
                userDocId = userId
                  ? String(userId)
                  : email
                  ? email.replace(/[^a-zA-Z0-9]/g, "_")
                  : `user_${Date.now()}_${i}`;
                existingUserRef = doc(db, "users", userDocId);
                existingUserDoc = await getDoc(existingUserRef);
              }

              // Now we have either found an existing user or created a reference
              const userRef = existingUserRef || doc(db, "users", userDocId);
              const userDoc = existingUserDoc || (await getDoc(userRef));

              // Prepare user data with additional fields
              const userData = {
                displayName: name || "",
                email: email || "",
                phoneNumber: phone || "",
                phone: phone || "",
                updatedAt: new Date().toISOString(),
                importedFromExcel: true,
                importDate: new Date().toISOString(),
              };

              // Add additional fields if they exist
              if (numberOfOrders !== undefined && numberOfOrders !== null && numberOfOrders !== "") {
                userData.numberOfOrders = parseInt(numberOfOrders) || 0;
              }
              if (points !== undefined && points !== null && points !== "") {
                userData.points = parseInt(points) || 0;
              }
              if (lastLogin) {
                // Try to parse the date
                try {
                  const loginDate = new Date(lastLogin);
                  if (!isNaN(loginDate.getTime())) {
                    userData.lastLogin = loginDate.toISOString();
                    userData.lastLoginAt = loginDate.toISOString();
                  }
                } catch {
                  // If date parsing fails, store as string
                  userData.lastLogin = String(lastLogin);
                }
              }

              // Add personal information fields
              if (gender) {
                userData.gender = String(gender).trim();
              }
              if (birthDate) {
                try {
                  const birthDateObj = new Date(birthDate);
                  if (!isNaN(birthDateObj.getTime())) {
                    userData.birthDate = birthDateObj.toISOString();
                  } else {
                    userData.birthDate = String(birthDate).trim();
                  }
                } catch {
                  userData.birthDate = String(birthDate).trim();
                }
              }

              // Add address fields
              if (countryAF) {
                userData.countryAF = String(countryAF).trim();
                userData.country = String(countryAF).trim(); // Also save as general country
              }
              if (countryEN) {
                userData.countryEN = String(countryEN).trim();
                if (!userData.country) {
                  userData.country = String(countryEN).trim();
                }
              }
              if (cityAR) {
                userData.cityAR = String(cityAR).trim();
                userData.city = String(cityAR).trim(); // Also save as general city
              }
              if (cityEN) {
                userData.cityEN = String(cityEN).trim();
                if (!userData.city) {
                  userData.city = String(cityEN).trim();
                }
              }
              if (district) {
                userData.district = String(district).trim();
              }
              if (street) {
                userData.street = String(street).trim();
              }

              if (userDoc.exists()) {
                // Update existing user (preserve existing data, only update if new data is provided)
                const existingData = userDoc.data();

                // Merge data intelligently: use new data if provided, otherwise keep existing
                const mergedData = {
                  ...existingData, // Keep all existing data
                  ...userData, // Override with new data
                  // Only update these fields if new values are provided
                  displayName: name || existingData.displayName || "",
                  email: email || existingData.email || "",
                  phoneNumber: phone || existingData.phoneNumber || "",
                  phone: phone || existingData.phone || "",
                  updatedAt: new Date().toISOString(), // Always update timestamp
                  importedFromExcel: true,
                  importDate: new Date().toISOString(),
                };

                // Preserve createdAt if it exists
                if (existingData.createdAt) {
                  mergedData.createdAt = existingData.createdAt;
                }

                await setDoc(userRef, mergedData, { merge: true });
              } else {
                // Create new user
                await setDoc(userRef, {
                  ...userData,
                  emailVerified: false,
                  disabled: false,
                  createdAt: new Date().toISOString(),
                });
              }

              successCount++;
            } catch (rowError) {
              errorCount++;
              errors.push(
                `الصف ${i + 2}: ${rowError.message || "خطأ غير معروف"}`
              );
            }

            // Add small delay to avoid overwhelming Firestore
            if (i % 10 === 0) {
              await new Promise((resolve) => setTimeout(resolve, 100));
            }
          }

          // Reload users
          await loadUsers();

          // Show results
          const message = `تم استيراد ${successCount} مستخدم بنجاح${
            errorCount > 0 ? `\n${errorCount} مستخدم فشل الاستيراد` : ""
          }`;
          setSuccessMessage(message);
          setShowSuccessMessage(true);
          setTimeout(() => {
            setShowSuccessMessage(false);
            setSuccessMessage("");
          }, 5000);

          if (errors.length > 0 && errors.length <= 20) {
            console.error("Import errors:", errors);
          }
        } catch (error) {
          alert("حدث خطأ أثناء قراءة الملف: " + error.message);
        } finally {
          setImporting(false);
          setImportProgress({ current: 0, total: 0 });
          // Reset file input
          event.target.value = "";
        }
      };

      reader.readAsArrayBuffer(file);
    } catch (error) {
      alert("حدث خطأ أثناء استيراد الملف: " + error.message);
      setImporting(false);
      setImportProgress({ current: 0, total: 0 });
    }
  };


  const formatDate = (dateValue) => {
    if (!dateValue) return "غير محدد";

    try {
      if (dateValue.toDate && typeof dateValue.toDate === "function") {
        return new Date(dateValue.toDate()).toLocaleDateString("ar-SA", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      if (dateValue instanceof Date) {
        return dateValue.toLocaleDateString("ar-SA", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      return new Date(dateValue).toLocaleDateString("ar-SA", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return "غير محدد";
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">إدارة الأعضاء</h1>
            <p className="text-gray-600 mt-2">
              عرض وإدارة جميع المستخدمين المسجلين في النظام
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* Import Excel Button */}
            <div className="relative">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportExcel}
                className="hidden"
                id="excel-import"
                disabled={importing}
              />
              <label
                htmlFor="excel-import"
                className={`flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors cursor-pointer ${
                  importing ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {importing ? (
                  <>
                    <FaSpinner className="animate-spin" />
                    <span>
                      جاري الاستيراد ({importProgress.current}/
                      {importProgress.total})
                    </span>
                  </>
                ) : (
                  <>
                    <FaFileExcel />
                    <span>استيراد من Excel</span>
                  </>
                )}
              </label>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">إجمالي الأعضاء</p>
              <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                {users.length}
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="relative">
            <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="ابحث عن عضو بالاسم، البريد الإلكتروني، أو رقم الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            />
          </div>
        </div>

        {/* Users Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map((user) => {
            const isAffiliate = user.isAffiliate || user.affiliateId || false;
            return (
            <div
              key={user.id}
              onClick={() => handleViewDetails(user)}
              className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100 overflow-hidden group"
            >
              <div className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,30%)] p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-white font-bold text-lg">
                      {user.displayName || "غير محدد"}
                    </h3>
                    <p className="text-white text-opacity-90 text-sm mt-1">
                      {user.email || "غير محدد"}
                    </p>
                  </div>
                  {isAffiliate && (
                    <span className="bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap mr-2">
                      مسوق
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6">
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse text-gray-600">
                    <FaPhone className="text-[hsl(173,100%,25%)]" />
                    <span dir="ltr" className="text-left text-sm">
                      {user.phoneNumber || user.phone || "غير محدد"}
                    </span>
                  </div>
                  {user.createdAt && (
                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-gray-600">
                      <FaCalendarAlt className="text-[hsl(173,100%,25%)]" />
                      <span className="text-sm">
                        {formatDate(user.createdAt)}
                      </span>
                    </div>
                  )}
                  {(user.numberOfOrders !== undefined || user.points !== undefined) && (
                    <div className="flex items-center gap-4 pt-2 border-t border-gray-200">
                      {user.numberOfOrders !== undefined && (
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <span className="font-semibold text-[hsl(173,100%,25%)]">
                            {user.numberOfOrders || 0}
                          </span>
                          <span className="text-xs">طلبات</span>
                        </div>
                      )}
                      {user.points !== undefined && (
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <span className="font-semibold text-[hsl(173,100%,25%)]">
                            {user.points || 0}
                          </span>
                          <span className="text-xs">نقاط</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200 flex gap-2">
                  <button
                    onClick={(e) => handleViewDetails(user)}
                    className="flex-1 bg-[hsl(173,100%,25%)] text-white py-2 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors flex items-center justify-center space-x-2 rtl:space-x-reverse"
                  >
                    <FaEye />
                    <span>عرض التفاصيل</span>
                  </button>
                  <button
                    onClick={(e) => handleDeleteClick(user, e)}
                    className="bg-red-500 text-white py-2 px-4 rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center"
                    title="حذف المستخدم"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            </div>
          );
          })}
        </div>

        {filteredUsers.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg shadow-sm">
            <FaUser className="mx-auto h-16 w-16 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm ? "لم يتم العثور على أعضاء" : "لا يوجد أعضاء"}
            </h3>
            <p className="text-gray-500">
              {searchTerm
                ? "جرب البحث بكلمات مختلفة"
                : "لم يتم تسجيل أي أعضاء بعد"}
            </p>
          </div>
        )}

        {/* User Details Modal */}
        {showDetailsModal && selectedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl relative max-h-[95vh] overflow-hidden flex flex-col">
              {/* Header */}
              <div className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,30%)] text-white p-6 rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">تفاصيل العضو</h2>
                  </div>
                  <button
                    className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
                    onClick={() => {
                      setShowDetailsModal(false);
                      setSelectedUser(null);
                    }}
                    aria-label="إغلاق"
                  >
                    <FaTimes className="text-xl" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Personal Information */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center space-x-2 rtl:space-x-reverse">
                      <FaUser className="text-blue-600" />
                      <span>المعلومات الشخصية</span>
                    </h3>
                    <div className="space-y-4">
                      <div className="bg-white rounded-lg p-4 border border-blue-200">
                        <div className="text-xs text-gray-500 mb-1">الاسم الكامل</div>
                        <div className="text-base font-semibold text-gray-800">
                          {selectedUser.displayName || "غير محدد"}
                        </div>
                      </div>
                      <div className="bg-white rounded-lg p-4 border border-blue-200">
                        <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                          <FaEnvelope className="text-gray-400" />
                          <span>البريد الإلكتروني</span>
                        </div>
                        <div className="text-base font-medium text-gray-700">
                          {selectedUser.email || "غير محدد"}
                        </div>
                      </div>
                      <div className="bg-white rounded-lg p-4 border border-blue-200">
                        <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                          <FaPhone className="text-gray-400" />
                          <span>رقم الهاتف</span>
                        </div>
                        <div className="text-base font-medium text-gray-700">
                          <span dir="ltr" className="text-left block">
                            {selectedUser.phoneNumber || selectedUser.phone || "غير محدد"}
                          </span>
                        </div>
                      </div>
                      {selectedUser.gender && (
                        <div className="bg-white rounded-lg p-4 border border-blue-200">
                          <div className="text-xs text-gray-500 mb-1">الجنس</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.gender}
                          </div>
                        </div>
                      )}
                      {selectedUser.birthDate && (
                        <div className="bg-white rounded-lg p-4 border border-blue-200">
                          <div className="text-xs text-gray-500 mb-1">تاريخ الميلاد</div>
                          <div className="text-base font-medium text-gray-700">
                            {formatDate(selectedUser.birthDate)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Account Information */}
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-100">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center space-x-2 rtl:space-x-reverse">
                      <FaCalendarAlt className="text-green-600" />
                      <span>معلومات الحساب</span>
                    </h3>
                    <div className="space-y-4">
                      {selectedUser.createdAt && (
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                            <FaCalendarAlt className="text-gray-400" />
                            <span>تاريخ التسجيل</span>
                          </div>
                          <div className="text-base font-medium text-gray-700">
                            {formatDate(selectedUser.createdAt)}
                          </div>
                        </div>
                      )}
                      {selectedUser.updatedAt && (
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                            <FaCalendarAlt className="text-gray-400" />
                            <span>آخر تحديث</span>
                          </div>
                          <div className="text-base font-medium text-gray-700">
                            {formatDate(selectedUser.updatedAt)}
                          </div>
                        </div>
                      )}
                      {selectedUser.lastLogin && (
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                            <FaCalendarAlt className="text-gray-400" />
                            <span>آخر تسجيل دخول</span>
                          </div>
                          <div className="text-base font-medium text-gray-700">
                            {formatDate(selectedUser.lastLogin || selectedUser.lastLoginAt)}
                          </div>
                        </div>
                      )}
                      {selectedUser.numberOfOrders !== undefined && (
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="text-xs text-gray-500 mb-1">عدد الطلبات</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.numberOfOrders || 0}
                          </div>
                        </div>
                      )}
                      {selectedUser.points !== undefined && (
                        <div className="bg-white rounded-lg p-4 border border-green-200">
                          <div className="text-xs text-gray-500 mb-1">النقاط</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.points || 0}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Address Information */}
                {(selectedUser.countryAF ||
                  selectedUser.countryEN ||
                  selectedUser.cityAR ||
                  selectedUser.cityEN ||
                  selectedUser.district ||
                  selectedUser.street) && (
                  <div className="mt-6 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-5 border border-amber-100">
                    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center space-x-2 rtl:space-x-reverse">
                      <FaUser className="text-amber-600" />
                      <span>معلومات العنوان</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedUser.countryAF && (
                        <div className="bg-white rounded-lg p-4 border border-amber-200">
                          <div className="text-xs text-gray-500 mb-1">الدولة (عربي)</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.countryAF}
                          </div>
                        </div>
                      )}
                      {selectedUser.countryEN && (
                        <div className="bg-white rounded-lg p-4 border border-amber-200">
                          <div className="text-xs text-gray-500 mb-1">الدولة (إنجليزي)</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.countryEN}
                          </div>
                        </div>
                      )}
                      {selectedUser.cityAR && (
                        <div className="bg-white rounded-lg p-4 border border-amber-200">
                          <div className="text-xs text-gray-500 mb-1">المدينة (عربي)</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.cityAR}
                          </div>
                        </div>
                      )}
                      {selectedUser.cityEN && (
                        <div className="bg-white rounded-lg p-4 border border-amber-200">
                          <div className="text-xs text-gray-500 mb-1">المدينة (إنجليزي)</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.cityEN}
                          </div>
                        </div>
                      )}
                      {selectedUser.district && (
                        <div className="bg-white rounded-lg p-4 border border-amber-200">
                          <div className="text-xs text-gray-500 mb-1">الحي</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.district}
                          </div>
                        </div>
                      )}
                      {selectedUser.street && (
                        <div className="bg-white rounded-lg p-4 border border-amber-200">
                          <div className="text-xs text-gray-500 mb-1">الشارع</div>
                          <div className="text-base font-medium text-gray-700">
                            {selectedUser.street}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Affiliate Information - Only show for affiliates */}
                {affiliateData && (
                  <div className="mt-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-100">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">
                      معلومات إضافية
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {affiliateData.couponCode && (
                        <div className="bg-white rounded-lg p-4 border border-purple-200">
                          <div className="text-xs text-gray-500 mb-1">كود الخصم</div>
                          <div className="text-base font-medium text-gray-700">
                            {affiliateData.couponCode}
                          </div>
                        </div>
                      )}
                      <div className="bg-white rounded-lg p-4 border border-purple-200">
                        <div className="text-xs text-gray-500 mb-1">اجمالي المبيعات</div>
                        <div className="text-base font-medium text-gray-700">
                          {loadingAffiliate ? (
                            <>
                              <FaSpinner className="animate-spin inline-block" /> جاري الحساب...
                            </>
                          ) : (
                            `${affiliateTotalSales.toLocaleString()} ريال`
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Delete Button in Modal */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    setShowDeleteModal(true);
                  }}
                  className="w-full bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center space-x-2 rtl:space-x-reverse"
                >
                  <FaTrash />
                  <span>حذف المستخدم</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Success Message Toast */}
        {showSuccessMessage && successMessage && (
          <div
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50"
            style={{
              animation: "slideDown 0.3s ease-out",
            }}
          >
            <div className="bg-green-500 text-white px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 rtl:space-x-reverse min-w-[300px]">
              <FaEye className="text-xl" />
              <span className="font-medium">{successMessage}</span>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && userToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                تأكيد الحذف
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                هل أنت متأكد من حذف المستخدم{" "}
                <strong>{userToDelete.displayName || "غير محدد"}</strong>؟
                <br />
                <span className="text-red-600">
                  هذا الإجراء لا يمكن التراجع عنه.
                </span>
              </p>

              <div className="flex justify-end space-x-3 rtl:space-x-reverse">
                <button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setUserToDelete(null);
                  }}
                  className="px-4 py-2 border cursor-pointer border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 cursor-pointer bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  حذف
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminUsers;

