import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import { deleteFlightBooking } from "../services/flightApi";
import {
  FaPlane,
  FaUser,
  FaPhone,
  FaEnvelope,
  FaCalendarAlt,
  FaEdit,
  FaTrash,
  FaCheck,
  FaTimes,
  FaSearch,
  FaImage,
  FaFile,
  FaEye,
} from "react-icons/fa";
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { getFormFields } from "../services/formFieldsApi";
import { formatGregorianDateTime } from "../utils/dateTimeUtils";

const AdminFlightReservations = () => {
  const [searches, setSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSearch, setSelectedSearch] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [formFields, setFormFields] = useState([]);
  const [successMessage, setSuccessMessage] = useState("");
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showAdditionalFieldsModal, setShowAdditionalFieldsModal] =
    useState(false);
  const [selectedAdditionalFields, setSelectedAdditionalFields] =
    useState(null);
  const [userProfiles, setUserProfiles] = useState({}); // Cache for user profiles

  const orderStatuses = [
    { value: "completed", label: "مكتمل" },
    { value: "cancelled", label: "ملغي" },
    { value: "ready", label: "جاهز" },
    { value: "pending", label: "في الانتظار" },
  ];

  const paymentStatuses = [
    { value: "unpaid", label: "غير مدفوع" },
    { value: "paid", label: "مدفوع" },
  ];

  // Helper to get form data key from field (maps static field IDs to actual data keys)
  const getFieldDataKey = (field) => {
    if (field.isStatic) {
      if (field.id === "static_from") return "from";
      if (field.id === "static_to") return "to";
      if (field.id === "static_tripType") return "tripType";
      if (field.id === "static_departureDate") return "departureDate";
      if (field.id === "static_returnDate") return "returnDate";
      if (field.id === "static_adults") return "adults";
      if (field.id === "static_children") return "children";
      if (field.id === "static_infants") return "infants";
      if (field.id === "static_cabinClass") return "cabinClass";
    }
    return field.label;
  };

  // Helper to get value from search data based on field
  const getFieldValue = (search, field) => {
    const dataKey = getFieldDataKey(field);

    // Handle static fields that are nested (like passengers)
    if (
      field.id === "static_adults" ||
      field.id === "static_children" ||
      field.id === "static_infants"
    ) {
      const passengers = search.passengers;
      if (!passengers) return field.id === "static_adults" ? 1 : 0;
      if (field.id === "static_adults") return passengers.adults || 0;
      if (field.id === "static_children") return passengers.children || 0;
      if (field.id === "static_infants") return passengers.infants || 0;
    }

    // Handle user name field - check multiple possible field labels
    if (
      field.label === "اسم المسافر" ||
      field.label === "اسم المستخدم" ||
      field.label === "الاسم" ||
      dataKey === "userName" ||
      dataKey === "اسم المسافر" ||
      dataKey === "اسم المستخدم"
    ) {
      return getUserName(search);
    }

    // Handle user phone field - check multiple possible field labels
    if (
      field.label === "رقم الجوال" ||
      field.label === "رقم الهاتف" ||
      field.label === "الهاتف" ||
      field.type === "tel" ||
      dataKey === "userPhone" ||
      dataKey === "رقم الجوال" ||
      dataKey === "رقم الهاتف"
    ) {
      return getUserPhone(search);
    }

    // Handle user email field
    if (
      field.label === "البريد الإلكتروني" ||
      field.label === "الإيميل" ||
      field.type === "email" ||
      dataKey === "userEmail" ||
      dataKey === "البريد الإلكتروني"
    ) {
      return getUserEmail(search);
    }

    return search[dataKey];
  };

  // Helper functions to safely access search data (for backward compatibility)
  const getSearchFrom = (search) => {
    return search.from || "-";
  };

  const getSearchTo = (search) => {
    return search.to || "-";
  };

  const getSearchTripType = (search) => {
    return search.tripType || "oneWay";
  };

  const getSearchDepartureDate = (search) => {
    return search.departureDate;
  };

  const getSearchReturnDate = (search) => {
    return search.returnDate;
  };

  const getSearchPassengers = (search) => {
    const passengers = search.passengers;
    if (!passengers) return { adults: 0, children: 0, infants: 0 };

    return {
      adults: passengers.adults || 0,
      children: passengers.children || 0,
      infants: passengers.infants || 0,
    };
  };

  const getSearchCabinClass = (search) => {
    return search.cabinClass || "economy";
  };

  // Fetch user profile from Firestore by userId
  const fetchUserProfile = async (userId) => {
    if (!userId) return null;

    // Check cache first
    if (userProfiles[userId]) {
      return userProfiles[userId];
    }

    try {
      const userDoc = await getDoc(doc(db, "users", userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const profile = {
          displayName: userData.displayName || "",
          email: userData.email || "",
          phoneNumber: userData.phoneNumber || userData.phone || "",
        };
        setUserProfiles((prev) => ({ ...prev, [userId]: profile }));
        return profile;
      }
    } catch (error) {

    }
    return null;
  };

  // Fetch user profile from Firestore by email
  const fetchUserProfileByEmail = async (email) => {
    if (!email) return null;

    // Check cache first (by email)
    const cachedProfile = Object.values(userProfiles).find(
      (profile) => profile.email === email
    );
    if (cachedProfile) {
      return cachedProfile;
    }

    try {
      const q = query(collection(db, "users"), where("email", "==", email));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        const profile = {
          displayName: userData.displayName || "",
          email: userData.email || "",
          phoneNumber: userData.phoneNumber || userData.phone || "",
        };
        // Cache by userId if available, or by email
        const cacheKey = userDoc.id || email;
        setUserProfiles((prev) => ({ ...prev, [cacheKey]: profile }));
        return profile;
      }
    } catch (error) {

    }
    return null;
  };

  const getUserName = (search) => {
    if (search.userName) return search.userName;

    // Try to get from cached profile by userId
    if (search.userId && userProfiles[search.userId]) {
      return userProfiles[search.userId].displayName || "-";
    }

    // Try to get from cached profile by email
    if (search.userEmail) {
      const cachedProfile = Object.values(userProfiles).find(
        (profile) => profile.email === search.userEmail
      );
      if (cachedProfile?.displayName) {
        return cachedProfile.displayName;
      }
    }

    return "-";
  };

  const getUserEmail = (search) => {
    if (search.userEmail) return search.userEmail;

    // Try to get from cached profile by userId
    if (search.userId && userProfiles[search.userId]) {
      return userProfiles[search.userId].email || "-";
    }

    return "-";
  };

  const getUserPhone = (search) => {
    if (search.userPhone) return search.userPhone;

    // Try to get from cached profile by userId
    if (search.userId && userProfiles[search.userId]) {
      return userProfiles[search.userId].phoneNumber || "-";
    }

    // Try to get from cached profile by email
    if (search.userEmail) {
      const cachedProfile = Object.values(userProfiles).find(
        (profile) => profile.email === search.userEmail
      );
      if (cachedProfile?.phoneNumber) {
        return cachedProfile.phoneNumber;
      }
    }

    return "-";
  };

  // Generate sequential order ID based on creation order
  const generateOrderId = (search) => {
    // Sort all searches by createdAt timestamp to get the correct order
    const sortedSearches = [...searches].sort((a, b) => {
      const dateA = new Date(a.createdAt || 0);
      const dateB = new Date(b.createdAt || 0);
      return dateA - dateB; // Oldest first
    });

    // Find the index of the current search in the sorted array
    const orderIndex = sortedSearches.findIndex((s) => s.id === search.id);

    // Generate sequential ID (GF01, GF02, etc.)
    const number = (orderIndex + 1).toString().padStart(2, "0");
    return `GF${number}`;
  };

  // Helper function to safely handle dates
  const formatDate = (dateValue) => {
    if (!dateValue) return "-";

    try {
      // If it's a Firestore Timestamp, convert it
      if (dateValue.toDate && typeof dateValue.toDate === "function") {
        return new Date(dateValue.toDate()).toLocaleDateString("en-GB");
      }

      // If it's already a Date object
      if (dateValue instanceof Date) {
        return dateValue.toLocaleDateString("en-GB");
      }

      // If it's an ISO string or other date format
      return new Date(dateValue).toLocaleDateString("en-GB");
    } catch (error) {

      return "-";
    }
  };

  // Helper function to render field values based on field configuration
  const renderFieldValue = (field, value, search = null) => {
    if (value === null || value === undefined || value === "") {
      return "-";
    }

    // Special handling for textarea fields - preserve formatting
    if (field.type === "textarea") {
      if (typeof value === "string" && value.trim() === "") {
        return "-";
      }
      return String(value); // Return as-is to preserve newlines
    }

    // Special handling for checkbox fields with "other" option
    if (field.type === "checkbox" && field.hasOtherOption) {
      if (Array.isArray(value)) {
        const items = [...value];
        if (search) {
          const otherText = search[`${field.label}_other_text`];
          if (otherText && search[`${field.label}_other`]) {
            items.push(`أخرى: ${otherText}`);
          }
        }
        return items.length > 0 ? items.join(", ") : "-";
      }
      return "-";
    }

    // Handle select fields - show label instead of value
    if (
      field.type === "select" &&
      field.options &&
      Array.isArray(field.options)
    ) {
      const option = field.options.find((opt) => opt.value === value);
      if (option) {
        return option.label;
      }
    }

    // Handle number fields
    if (field.type === "number") {
      return String(value);
    }

    // Handle date fields
    if (field.type === "date") {
      return formatDate(value);
    }

    // Handle arrays (checkboxes)
    if (Array.isArray(value)) {
      return value.length > 0 ? value.join(", ") : "-";
    }

    // Handle objects
    if (typeof value === "object") {
      return JSON.stringify(value, null, 2);
    }

    // Handle regular values
    return String(value);
  };

  // Helper function to render dynamic field values (for backward compatibility)
  const renderDynamicFieldValue = (fieldName, value) => {
    if (!value) return "-";

    // Find the field configuration from formFields
    const fieldConfig = formFields.find((field) => {
      const dataKey = getFieldDataKey(field);
      return dataKey === fieldName || field.label === fieldName;
    });

    if (!fieldConfig) {
      // Fallback for fields not in configuration
      if (Array.isArray(value)) {
        return value.join(", ");
      }
      return String(value);
    }

    return renderFieldValue(fieldConfig, value);

    // Special handling for textarea fields - preserve formatting
    if (fieldConfig && fieldConfig.type === "textarea") {
      if (typeof value === "string" && value.trim() === "") {
        return "-";
      }
      return String(value); // Return as-is to preserve newlines
    }

    // Special handling for checkbox fields with "other" option
    if (
      fieldConfig &&
      fieldConfig.type === "checkbox" &&
      fieldConfig.hasOtherOption
    ) {
      if (Array.isArray(value)) {
        const items = [...value];
        // Note: We'd need access to the full search object to get _other_text
        // For now, just return the array items
        return items.length > 0 ? items.join(", ") : "-";
      }
      return "-";
    }

    // Handle file/image objects with URLs
    if (typeof value === "object" && value.name) {
      return (
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          {value.type && value.type.startsWith("image/") ? (
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <FaImage className="text-blue-600" />
              <span className="text-sm">{value.name}</span>
              {value.url ? (
                <button
                  onClick={() => {
                    setSelectedImage({
                      url: value.url,
                      name: value.name,
                      type: value.type,
                    });
                    setShowImageModal(true);
                  }}
                  className="text-blue-600 hover:text-blue-800 text-xs flex items-center space-x-1 rtl:space-x-reverse"
                >
                  <FaEye />
                  <span>عرض الصورة</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    alert(
                      `الصورة "${value.name}" تحتاج إلى رفعها إلى النظام أولاً لعرضها`
                    );
                  }}
                  className="text-blue-600 hover:text-blue-800 text-xs flex items-center space-x-1 rtl:space-x-reverse"
                >
                  <FaEye />
                  <span>عرض</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <FaFile className="text-gray-600" />
              <span className="text-sm">{value.name}</span>
              {value.url && (
                <a
                  href={value.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-xs"
                >
                  تحميل الملف
                </a>
              )}
            </div>
          )}
        </div>
      );
    }

    // Handle simple string values that might be image filenames
    if (
      typeof value === "string" &&
      (value.includes(".png") ||
        value.includes(".jpg") ||
        value.includes(".jpeg") ||
        value.includes(".gif") ||
        value.includes(".webp"))
    ) {
      return (
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <FaImage className="text-blue-600" />
          <span className="text-sm">{value}</span>
          <button
            onClick={() => {
              alert(
                `الصورة "${value}" تحتاج إلى رفعها إلى النظام أولاً لعرضها`
              );
            }}
            className="text-blue-600 hover:text-blue-800 text-xs flex items-center space-x-1 rtl:space-x-reverse"
          >
            <FaEye />
            <span>عرض</span>
          </button>
        </div>
      );
    }

    // Handle arrays (checkboxes)
    if (Array.isArray(value)) {
      return value.length > 0 ? value.join(", ") : "-";
    }

    // Handle regular values
    return String(value);
  };

  useEffect(() => {
    loadSearches();
    loadFormFields();
  }, [sortBy, sortOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reload form fields periodically to catch changes from AdminFlightFormFields
  useEffect(() => {
    const interval = setInterval(() => {
      loadFormFields();
    }, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);

  // Force re-render when userProfiles are updated
  useEffect(() => {
    if (Object.keys(userProfiles).length > 0) {
      setSearches((prevSearches) => [...prevSearches]);
    }
  }, [userProfiles]);

  const loadFormFields = async () => {
    try {
      const configDoc = await getDoc(doc(db, "flightFormFields", "config"));

      let allFields = [];

      if (configDoc.exists()) {
        const savedFields = configDoc.data().fields || [];
        // Sort by order
        allFields = [...savedFields].sort(
          (a, b) => (a.order || 0) - (b.order || 0)
        );
      }

      setFormFields(allFields || []);
    } catch (error) {

      setFormFields([]);
    }
  };

  const loadSearches = async () => {
    try {
      setLoading(true);

      // Get all flight searches first (without complex sorting)
      const q = query(
        collection(db, "bookings"),
        where("productType", "==", "flight_search")
      );
      const querySnapshot = await getDocs(q);
      let flightSearches = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        tempOrderStatus: undefined,
        tempPaymentStatus: undefined,
      }));

      // Apply sorting in JavaScript (more efficient for smaller datasets)
      flightSearches.sort((a, b) => {
        let aValue, bValue;

        switch (sortBy) {
          case "createdAt":
            aValue = new Date(a.createdAt || 0);
            bValue = new Date(b.createdAt || 0);
            break;
          case "departureDate":
            aValue = new Date(a.departureDate || 0);
            bValue = new Date(b.departureDate || 0);
            break;
          case "userName":
            aValue = (a.userName || "").toLowerCase();
            bValue = (b.userName || "").toLowerCase();
            break;
          case "orderStatus":
            aValue = a.orderStatus || "";
            bValue = b.orderStatus || "";
            break;
          default:
            aValue = new Date(a.createdAt || 0);
            bValue = new Date(b.createdAt || 0);
        }

        if (sortOrder === "asc") {
          return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        } else {
          return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
        }
      });

      setSearches(flightSearches);

      // Fetch user profiles for searches without userName, userEmail, or userPhone
      const userIdsToFetch = new Set();
      const emailsToFetch = new Set();

      flightSearches.forEach((search) => {
        const needsData =
          !search.userName || !search.userEmail || !search.userPhone;

        if (needsData) {
          // If userId exists, fetch by userId
          if (search.userId) {
            userIdsToFetch.add(search.userId);
          }
          // If no userId but email exists, try fetching by email
          else if (search.userEmail) {
            emailsToFetch.add(search.userEmail);
          }
        }
      });

      // Fetch all user profiles in parallel
      const profilePromises = [];

      // Fetch by userId
      if (userIdsToFetch.size > 0) {
        profilePromises.push(
          ...Array.from(userIdsToFetch).map((userId) =>
            fetchUserProfile(userId)
          )
        );
      }

      // Fetch by email (for old reservations without userId)
      if (emailsToFetch.size > 0) {
        profilePromises.push(
          ...Array.from(emailsToFetch).map((email) =>
            fetchUserProfileByEmail(email)
          )
        );
      }

      if (profilePromises.length > 0) {
        const fetchedProfiles = await Promise.all(profilePromises);

        // Force re-render by updating searches state
        // Use a small delay to ensure state is updated
        setTimeout(() => {
          setSearches((prevSearches) => [...prevSearches]);
        }, 100);
      }
    } catch (error) {

      setError("حدث خطأ أثناء تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (searchId, newStatus, type) => {
    try {

      const searchRef = doc(db, "bookings", searchId);
      const updateField = type === "order" ? "orderStatus" : "paymentStatus";

      // Get the current search data
      const search = searches.find((s) => s.id === searchId);
      if (!search) {

        return;
      }

      // Prepare the update object
      const updateData = {
        [updateField]: newStatus,
        updatedAt: new Date().toISOString(),
        lastStatusUpdate: new Date().toISOString(),
        lastStatusUpdateType: type,
        previousStatus: search[updateField],
      };

      // If marking as paid, ensure we clear the pending_review status
      if (type === "payment" && newStatus === "paid") {
        updateData.paymentStatus = "paid";
        updateData.orderStatus = "completed";
      }

      // Update Firestore
      await updateDoc(searchRef, updateData);

      // Update local state and clear temporary status
      setSearches((prevSearches) => {
        const updatedSearches = prevSearches.map((s) =>
          s.id === searchId
            ? {
                ...s,
                [updateField]: newStatus,
                [`temp${type === "order" ? "Order" : "Payment"}Status`]:
                  undefined,
              }
            : s
        );
        return updatedSearches;
      });

      // Show success message
      const statusLabel =
        type === "order"
          ? orderStatuses.find((s) => s.value === newStatus)?.label
          : paymentStatuses.find((s) => s.value === newStatus)?.label;

      const message = `تم تحديث ${
        type === "order" ? "حالة الطلب" : "حالة الدفع"
      } إلى ${statusLabel} بنجاح`;

      setSuccessMessage(message);
      setShowSuccessMessage(true);

      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessMessage("");
      }, 3000);

      // Refresh the data
      await loadSearches();
    } catch (error) {

      setError("حدث خطأ أثناء تحديث الحالة");
    }
  };

  const handleDelete = async (searchId) => {
    try {
      await deleteFlightBooking(searchId);
      setSearches((prev) => prev.filter((search) => search.id !== searchId));
      setShowDeleteModal(false);
      setSelectedSearch(null);

      // Show success message
      setSuccessMessage("تم حذف الطلب بنجاح");
      setShowSuccessMessage(true);

      // Hide success message after 3 seconds
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSuccessMessage("");
      }, 3000);
    } catch (error) {

      setError("حدث خطأ أثناء حذف البحث");
    }
  };

  const handleDeleteClick = (search) => {
    setSelectedSearch(search);
    setShowDeleteModal(true);
  };

  const handleViewDetails = (search) => {
    setSelectedOrderDetails(search);
    setShowDetailsModal(true);
  };

  const getAirportName = (code) => {
    const airports = {
      JED: "جدة - الملك عبدالعزيز",
      RUH: "الرياض - الملك خالد",
      DMM: "الدمام - الملك فهد",
      MED: "المدينة المنورة - الأمير محمد بن عبدالعزيز",
      TUU: "تبوك",
      AHB: "أبها",
      TIF: "الطائف",
      ELQ: "القصيم",
      URY: "عرعر",
      HAS: "حائل",
      GIZ: "جيزان",
      BHH: "الباحة",
      DXB: "دبي الدولي",
      AUH: "أبو ظبي الدولي",
      SHJ: "الشارقة",
      RKT: "رأس الخيمة",
      FJR: "الفجيرة",
      AJM: "عجمان",
      DOH: "الدوحة الدولي",
      KWI: "الكويت الدولي",
      BAH: "البحرين الدولي",
      MCT: "مسقط الدولي",
      SLL: "صلالة",
      AMM: "عمان - الملكة علياء",
      AQJ: "العقبة",
      BEY: "بيروت الدولي",
      CAI: "القاهرة الدولي",
      HRG: "الغردقة",
      SSH: "شرم الشيخ",
      LXR: "الأقصر",
      ASW: "أسوان",
      ALY: "الإسكندرية",
      IST: "إسطنبول الدولي",
      SAW: "إسطنبول صبيحة",
      ESB: "أنقرة",
      AYT: "أنطاليا",
      ADB: "إزمير",
      IKA: "طهران الإمام الخميني",
      THR: "طهران مهرآباد",
      MHD: "مشهد",
      SYZ: "شيراز",
      TBZ: "تبريز",
      BGW: "بغداد الدولي",
      BSR: "البصرة",
      EBL: "أربيل",
      DAM: "دمشق الدولي",
      ALP: "حلب",
      SAH: "صنعاء الدولي",
      ADE: "عدن",
      TLV: "تل أبيب بن غوريون",
    };
    return airports[code] || code;
  };

  const getCabinClassLabel = (value) => {
    const classes = {
      economy: "الاقتصادية",
      premiumEconomy: "الاقتصادية المميزة",
      business: "رجال الأعمال",
      first: "الدرجة الأولى",
    };
    return classes[value] || value;
  };

  // Get all fields for table display (excluding images, files, textarea, return date, trip type, children, and infants from main table)
  const getVisibleTableColumns = () => {
    return formFields.filter(
      (field) =>
        field.type !== "image" &&
        field.type !== "file" &&
        field.type !== "textarea" &&
        field.id !== "static_returnDate" && // Exclude return date as it will be combined with departure date
        field.id !== "static_tripType" && // Exclude trip type as it will be combined with dates
        field.id !== "static_children" && // Exclude children as it will be combined with adults
        field.id !== "static_infants" && // Exclude infants as it will be combined with adults
        field.label // Make sure label exists
    );
  };

  // Get all fields for modal preview (including textarea, excluding images and files)
  const getModalFields = () => {
    return formFields.filter(
      (field) => field.type !== "image" && field.type !== "file" && field.label // Make sure label exists
    );
  };

  // Get dynamic fields (non-static) for additional fields section
  const getDynamicFields = () => {
    return formFields.filter(
      (field) =>
        !field.isStatic &&
        field.type !== "image" &&
        field.type !== "file" &&
        field.label
    );
  };

  const filteredSearches = searches.filter((search) => {
    if (filterStatus === "all") return true;
    return search.orderStatus === filterStatus;
  });

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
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
            <h1 className="text-3xl font-bold text-gray-800">
              إدارة طلبات البحث عن الطيران
            </h1>
            <p className="text-gray-600 mt-2">
              عرض وإدارة جميع طلبات البحث عن الطيران
            </p>
          </div>
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            {/* Sort Controls */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="createdAt">تاريخ الطلب</option>
              <option value="departureDate">تاريخ المغادرة</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">جميع الطلبات</option>
              <option value="pending">في الانتظار</option>

              <option value="completed">مكتمل</option>
              <option value="cancelled">ملغي</option>
            </select>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">إجمالي الطلبات</h3>
            <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              {filteredSearches.length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المدفوعة</h3>
            <p className="text-2xl font-bold text-green-600">
              {
                filteredSearches.filter((s) => s.paymentStatus === "paid")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">قيد الانتظار</h3>
            <p className="text-2xl font-bold text-yellow-600">
              {
                filteredSearches.filter((s) => s.orderStatus === "pending")
                  .length
              }
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100">
            <h3 className="text-sm text-gray-500 mb-1">الطلبات المكتملة</h3>
            <p className="text-2xl font-bold text-blue-600">
              {
                filteredSearches.filter((s) => s.orderStatus === "completed")
                  .length
              }
            </p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
            {error}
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
              <FaCheck className="text-xl" />
              <span className="font-medium">{successMessage}</span>
            </div>
          </div>
        )}

        {/* Searches Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    رقم الطلب
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    التاريخ
                  </th>
                  {/* Dynamic columns from form fields */}
                  {getVisibleTableColumns().map((field) => (
                    <th
                      key={field.id}
                      className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      {field.id === "static_departureDate"
                        ? "نوع الرحلة وتواريخ السفر"
                        : field.id === "static_adults"
                        ? "عدد المسافرين"
                        : field.label}
                    </th>
                  ))}
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    حالة الدفع والإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSearches.map((search) => (
                  <tr key={search.id} className="hover:bg-gray-50">
                    {/* Order ID */}
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {generateOrderId(search)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const { date, time } = formatGregorianDateTime(
                          search.createdAt || search.updatedAt
                        );
                        return (
                          <div className="flex flex-col leading-tight">
                            <span className="text-sm font-medium text-gray-900">
                              {date}
                            </span>
                            <span className="text-xs text-gray-500" dir="ltr">
                              {time}
                            </span>
                          </div>
                        );
                      })()}
                    </td>

                    {/* Dynamic columns from form fields */}
                    {getVisibleTableColumns().map((field) => {
                      const value = getFieldValue(search, field);
                      let displayValue = renderFieldValue(field, value, search);

                      // Special handling for phone numbers - make them LTR
                      const isPhone =
                        field.type === "tel" || field.id === "static_phone";
                      const isDepartureDate =
                        field.id === "static_departureDate";
                      const isAdults = field.id === "static_adults";

                      // Special handling: Combine departure date, return date, and trip type in the same cell
                      let cellContent;
                      if (isAdults) {
                        const childrenField = formFields.find(
                          (f) => f.id === "static_children"
                        );
                        const infantsField = formFields.find(
                          (f) => f.id === "static_infants"
                        );

                        const childrenValue = childrenField
                          ? getFieldValue(search, childrenField)
                          : 0;
                        const infantsValue = infantsField
                          ? getFieldValue(search, infantsField)
                          : 0;

                        cellContent = (
                          <div className="space-y-1">
                            <div>البالغون: {displayValue}</div>
                            {childrenValue > 0 && (
                              <div>الأطفال: {childrenValue}</div>
                            )}
                            {infantsValue > 0 && (
                              <div>الرضع: {infantsValue}</div>
                            )}
                          </div>
                        );
                      } else if (isDepartureDate) {
                        const returnDateField = formFields.find(
                          (f) => f.id === "static_returnDate"
                        );
                        const tripTypeField = formFields.find(
                          (f) => f.id === "static_tripType"
                        );

                        const returnDateValue = returnDateField
                          ? getFieldValue(search, returnDateField)
                          : null;
                        const returnDateDisplay = returnDateValue
                          ? renderFieldValue(
                              returnDateField,
                              returnDateValue,
                              search
                            )
                          : null;
                        const tripTypeValue = tripTypeField
                          ? getFieldValue(search, tripTypeField)
                          : null;
                        const tripTypeDisplay = tripTypeValue
                          ? renderFieldValue(
                              tripTypeField,
                              tripTypeValue,
                              search
                            )
                          : null;

                        cellContent = (
                          <div className="space-y-1">
                            {tripTypeDisplay && tripTypeDisplay !== "-" && (
                              <div>نوع الرحلة: {tripTypeDisplay}</div>
                            )}
                            <div>المغادرة: {displayValue}</div>
                            {returnDateValue &&
                              returnDateDisplay &&
                              returnDateDisplay !== "-" && (
                                <div>العودة: {returnDateDisplay}</div>
                              )}
                          </div>
                        );
                      } else if (isPhone) {
                        cellContent = (
                          <span dir="ltr" className="text-left">
                            {displayValue}
                          </span>
                        );
                      } else {
                        cellContent = (
                          <div
                            className="max-w-xs truncate"
                            title={String(displayValue)}
                          >
                            {displayValue}
                          </div>
                        );
                      }

                      return (
                        <td
                          key={field.id}
                          className="px-6 py-4 text-sm text-gray-600"
                        >
                          {cellContent}
                        </td>
                      );
                    })}

                    {/* Payment Status, Order Status and Actions Combined */}
                    <td className="px-6 py-4 text-sm">
                      <div className="flex flex-col gap-3">
                        {/* Payment Status */}
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-medium text-gray-700">
                            حالة الدفع:
                          </label>
                          <select
                            value={
                              search.tempPaymentStatus ||
                              search.paymentStatus ||
                              "unpaid"
                            }
                            onChange={(e) => {
                              const newStatus = e.target.value;
                              setSearches((prev) =>
                                prev.map((s) =>
                                  s.id === search.id
                                    ? { ...s, tempPaymentStatus: newStatus }
                                    : s
                                )
                              );
                            }}
                            className="w-[110px] py-2 px-3 text-sm font-medium border border-gray-300 rounded-lg bg-white text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 cursor-pointer"
                            style={{ minHeight: "40px" }}
                          >
                            {paymentStatuses.map((status) => (
                              <option
                                key={status.value}
                                value={status.value}
                                className="py-2"
                              >
                                {status.label}
                              </option>
                            ))}
                          </select>
                          {search.tempPaymentStatus !== undefined &&
                            search.tempPaymentStatus !==
                              search.paymentStatus && (
                              <button
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `هل أنت متأكد من تغيير حالة الدفع إلى ${
                                        paymentStatuses.find(
                                          (s) =>
                                            s.value === search.tempPaymentStatus
                                        )?.label
                                      }؟`
                                    )
                                  ) {
                                    handleStatusUpdate(
                                      search.id,
                                      search.tempPaymentStatus,
                                      "payment"
                                    );
                                  }
                                }}
                                className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                              >
                                تأكيد
                              </button>
                            )}
                        </div>

                        {/* Order Status */}
                        <div className="flex flex-col gap-2">
                          <label className="text-xs font-medium text-gray-700">
                            حالة الطلب:
                          </label>
                          <select
                            value={
                              search.tempOrderStatus ||
                              search.orderStatus ||
                              "pending"
                            }
                            onChange={(e) => {
                              const newStatus = e.target.value;
                              setSearches((prev) =>
                                prev.map((s) =>
                                  s.id === search.id
                                    ? { ...s, tempOrderStatus: newStatus }
                                    : s
                                )
                              );
                            }}
                            className="w-[110px] py-2 px-3 text-sm font-medium border border-gray-300 rounded-lg bg-white text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 cursor-pointer"
                            style={{ minHeight: "40px" }}
                          >
                            <option value="pending">في الانتظار</option>
                            <option value="completed">مكتمل</option>
                            <option value="cancelled">ملغي</option>
                          </select>
                          {search.tempOrderStatus !== undefined &&
                            search.tempOrderStatus !== search.orderStatus && (
                              <button
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `هل أنت متأكد من تغيير حالة الطلب إلى ${
                                        orderStatuses.find(
                                          (s) =>
                                            s.value === search.tempOrderStatus
                                        )?.label
                                      }؟`
                                    )
                                  ) {
                                    handleStatusUpdate(
                                      search.id,
                                      search.tempOrderStatus,
                                      "order"
                                    );
                                  }
                                }}
                                className="w-full cursor-pointer bg-[hsl(173,100%,25%)] text-white py-1 rounded hover:bg-[hsl(173,100%,20%)] transition-colors text-xs"
                              >
                                تأكيد
                              </button>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse pt-2 border-t border-gray-200">
                          <button
                            onClick={() => handleViewDetails(search)}
                            className="text-blue-600 cursor-pointer hover:text-blue-900 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition-colors"
                            title="عرض تفاصيل الطلب"
                          >
                            <FaEye />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(search)}
                            className="text-red-600 cursor-pointer hover:text-red-900 bg-red-50 hover:bg-red-100 p-2 rounded-lg transition-colors"
                            title="حذف الطلب"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredSearches.length === 0 && (
            <div className="text-center py-12">
              <FaSearch className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                لا توجد طلبات بحث
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {filterStatus === "all"
                  ? "لم يتم العثور على أي طلبات بحث عن الطيران"
                  : `لا توجد طلبات بحث بحالة "${filterStatus}"`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedSearch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              تأكيد الحذف
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              هل أنت متأكد من حذف طلب البحث للمستخدم{" "}
              <strong>{getUserName(selectedSearch)}</strong>؟
              <br />
              <span className="text-red-600">
                هذا الإجراء لا يمكن التراجع عنه.
              </span>
            </p>

            <div className="flex justify-end space-x-3 rtl:space-x-reverse">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 border cursor-pointer border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                onClick={() => handleDelete(selectedSearch.id)}
                className="px-4 py-2 cursor-pointer bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {showDetailsModal && selectedOrderDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl relative max-h-[95vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,30%)] text-white p-6 rounded-t-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <div className="bg-white bg-opacity-20 p-2 rounded-lg">
                    <FaPlane className="text-2xl" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">
                      تفاصيل طلب البحث عن الطيران
                    </h2>
                    <p className="text-sm text-white text-opacity-90 mt-1">
                      رقم الطلب:{" "}
                      <span className="font-mono font-semibold">
                        {generateOrderId(selectedOrderDetails)}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-colors"
                  onClick={() => setShowDetailsModal(false)}
                  aria-label="إغلاق"
                >
                  <FaTimes className="text-xl" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {/* Main Information Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* User Information Card */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border border-blue-100">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse mb-4">
                    <FaUser className="text-blue-600 text-xl" />
                    <h3 className="text-lg font-bold text-gray-800">
                      بيانات المستخدم
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {(() => {
                      const nameField = getModalFields().find(
                        (f) =>
                          f.label === "اسم المسافر" ||
                          f.label === "اسم المستخدم" ||
                          f.id === "static_name"
                      );
                      const emailField = getModalFields().find(
                        (f) =>
                          f.label === "البريد الإلكتروني" || f.type === "email"
                      );
                      const phoneField = getModalFields().find(
                        (f) =>
                          f.label === "رقم الجوال" ||
                          f.label === "رقم الهاتف" ||
                          f.type === "tel"
                      );

                      return (
                        <>
                          {nameField &&
                            getFieldValue(selectedOrderDetails, nameField) && (
                              <div className="bg-white rounded-lg p-3 border border-blue-200">
                                <div className="text-xs text-gray-500 mb-1">
                                  {nameField.label}
                                </div>
                                <div className="text-base font-semibold text-gray-800">
                                  {renderFieldValue(
                                    nameField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      nameField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {emailField &&
                            getFieldValue(selectedOrderDetails, emailField) && (
                              <div className="bg-white rounded-lg p-3 border border-blue-200">
                                <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                                  <FaEnvelope className="text-gray-400" />
                                  <span>{emailField.label}</span>
                                </div>
                                <div className="text-base font-medium text-gray-700">
                                  {renderFieldValue(
                                    emailField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      emailField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {phoneField &&
                            getFieldValue(selectedOrderDetails, phoneField) && (
                              <div className="bg-white rounded-lg p-3 border border-blue-200">
                                <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                                  <FaPhone className="text-gray-400" />
                                  <span>{phoneField.label}</span>
                                </div>
                                <div className="text-base font-medium text-gray-700">
                                  <span dir="ltr" className="text-left">
                                    {renderFieldValue(
                                      phoneField,
                                      getFieldValue(
                                        selectedOrderDetails,
                                        phoneField
                                      ),
                                      selectedOrderDetails
                                    )}
                                  </span>
                                </div>
                              </div>
                            )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Flight Information Card */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-100">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse mb-4">
                    <FaPlane className="text-green-600 text-xl" />
                    <h3 className="text-lg font-bold text-gray-800">
                      تفاصيل الرحلة
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {(() => {
                      const fromField = getModalFields().find(
                        (f) => f.id === "static_from"
                      );
                      const toField = getModalFields().find(
                        (f) => f.id === "static_to"
                      );
                      const tripTypeField = getModalFields().find(
                        (f) => f.id === "static_tripType"
                      );
                      const departureField = getModalFields().find(
                        (f) => f.id === "static_departureDate"
                      );
                      const returnField = getModalFields().find(
                        (f) => f.id === "static_returnDate"
                      );
                      const cabinField = getModalFields().find(
                        (f) => f.id === "static_cabinClass"
                      );

                      return (
                        <>
                          {fromField &&
                            getFieldValue(selectedOrderDetails, fromField) && (
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="text-xs text-gray-500 mb-1">
                                  {fromField.label}
                                </div>
                                <div className="text-base font-semibold text-gray-800">
                                  {renderFieldValue(
                                    fromField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      fromField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {toField &&
                            getFieldValue(selectedOrderDetails, toField) && (
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="text-xs text-gray-500 mb-1">
                                  {toField.label}
                                </div>
                                <div className="text-base font-semibold text-gray-800">
                                  {renderFieldValue(
                                    toField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      toField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {tripTypeField &&
                            getFieldValue(
                              selectedOrderDetails,
                              tripTypeField
                            ) && (
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="text-xs text-gray-500 mb-1">
                                  {tripTypeField.label}
                                </div>
                                <div className="text-base font-medium text-gray-700">
                                  {renderFieldValue(
                                    tripTypeField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      tripTypeField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {departureField &&
                            getFieldValue(
                              selectedOrderDetails,
                              departureField
                            ) && (
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                                  <FaCalendarAlt className="text-gray-400" />
                                  <span>{departureField.label}</span>
                                </div>
                                <div className="text-base font-medium text-gray-700">
                                  {renderFieldValue(
                                    departureField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      departureField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {returnField &&
                            getFieldValue(
                              selectedOrderDetails,
                              returnField
                            ) && (
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="text-xs text-gray-500 mb-1 flex items-center space-x-1 rtl:space-x-reverse">
                                  <FaCalendarAlt className="text-gray-400" />
                                  <span>{returnField.label}</span>
                                </div>
                                <div className="text-base font-medium text-gray-700">
                                  {renderFieldValue(
                                    returnField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      returnField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                          {cabinField &&
                            getFieldValue(selectedOrderDetails, cabinField) && (
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="text-xs text-gray-500 mb-1">
                                  {cabinField.label}
                                </div>
                                <div className="text-base font-medium text-gray-700">
                                  {renderFieldValue(
                                    cabinField,
                                    getFieldValue(
                                      selectedOrderDetails,
                                      cabinField
                                    ),
                                    selectedOrderDetails
                                  )}
                                </div>
                              </div>
                            )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Passengers Information */}
              {(() => {
                const adultsField = getModalFields().find(
                  (f) => f.id === "static_adults"
                );
                const childrenField = getModalFields().find(
                  (f) => f.id === "static_children"
                );
                const infantsField = getModalFields().find(
                  (f) => f.id === "static_infants"
                );
                const adults = adultsField
                  ? getFieldValue(selectedOrderDetails, adultsField)
                  : 0;
                const children = childrenField
                  ? getFieldValue(selectedOrderDetails, childrenField)
                  : 0;
                const infants = infantsField
                  ? getFieldValue(selectedOrderDetails, infantsField)
                  : 0;

                if (adults || children || infants) {
                  return (
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-100 mb-6">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse mb-4">
                        <FaUser className="text-purple-600 text-xl" />
                        <h3 className="text-lg font-bold text-gray-800">
                          المسافرون
                        </h3>
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-white rounded-lg p-4 border border-purple-200 text-center">
                          <div className="text-xs text-gray-500 mb-2">
                            البالغون
                          </div>
                          <div className="text-2xl font-bold text-purple-600">
                            {adults || 0}
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-4 border border-purple-200 text-center">
                          <div className="text-xs text-gray-500 mb-2">
                            الأطفال
                          </div>
                          <div className="text-2xl font-bold text-purple-600">
                            {children || 0}
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-4 border border-purple-200 text-center">
                          <div className="text-xs text-gray-500 mb-2">
                            الرضع
                          </div>
                          <div className="text-2xl font-bold text-purple-600">
                            {infants || 0}
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-purple-200">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-gray-600">
                            الإجمالي:
                          </span>
                          <span className="text-xl font-bold text-purple-700">
                            {(adults || 0) + (children || 0) + (infants || 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Additional Fields */}
              {(() => {
                const additionalFields = getModalFields().filter((field) => {
                  // Exclude already displayed fields
                  if (
                    field.id === "static_from" ||
                    field.id === "static_to" ||
                    field.id === "static_tripType" ||
                    field.id === "static_departureDate" ||
                    field.id === "static_returnDate" ||
                    field.id === "static_adults" ||
                    field.id === "static_children" ||
                    field.id === "static_infants" ||
                    field.id === "static_cabinClass" ||
                    field.label === "اسم المسافر" ||
                    field.label === "اسم المستخدم" ||
                    field.label === "البريد الإلكتروني" ||
                    field.label === "رقم الجوال" ||
                    field.label === "رقم الهاتف" ||
                    field.type === "email" ||
                    field.type === "tel"
                  ) {
                    return false;
                  }

                  const value = getFieldValue(selectedOrderDetails, field);
                  return (
                    value &&
                    !(Array.isArray(value) && value.length === 0) &&
                    (typeof value !== "string" || value.trim() !== "")
                  );
                });

                if (additionalFields.length > 0) {
                  return (
                    <div className="bg-gray-50 rounded-xl p-5 border border-gray-200 mb-6">
                      <h3 className="text-lg font-bold text-gray-800 mb-4">
                        معلومات إضافية
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {additionalFields.map((field) => {
                          const value = getFieldValue(
                            selectedOrderDetails,
                            field
                          );
                          const displayValue = renderFieldValue(
                            field,
                            value,
                            selectedOrderDetails
                          );
                          const isTextarea = field.type === "textarea";
                          const isPhone =
                            field.type === "tel" || field.id === "static_phone";

                          return (
                            <div
                              key={field.id}
                              className="bg-white rounded-lg p-4 border border-gray-200"
                            >
                              <div className="text-sm font-semibold text-gray-700 mb-2">
                                {field.label}
                              </div>
                              <div
                                className={`text-base text-gray-600 ${
                                  isTextarea ? "whitespace-pre-wrap" : ""
                                }`}
                              >
                                {isPhone ? (
                                  <span dir="ltr" className="text-left">
                                    {displayValue}
                                  </span>
                                ) : (
                                  displayValue
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Status Information */}
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-5 border border-amber-100">
                <h3 className="text-lg font-bold text-gray-800 mb-4">
                  حالة الطلب
                </h3>
                <div className="space-y-4">
                  {/* Payment Status */}
                  <div className="bg-white rounded-lg p-4 border border-amber-200">
                    <div className="text-sm text-gray-500 mb-3 font-medium">
                      حالة الدفع
                    </div>
                    <span
                      className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                        selectedOrderDetails.paymentStatus === "paid"
                          ? "bg-green-100 text-green-800"
                          : selectedOrderDetails.paymentStatus ===
                            "pending_review"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {paymentStatuses.find(
                        (s) => s.value === selectedOrderDetails.paymentStatus
                      )?.label || selectedOrderDetails.paymentStatus}
                    </span>
                  </div>

                  {/* Order Status */}
                  <div className="bg-white rounded-lg p-4 border border-amber-200">
                    <div className="text-sm text-gray-500 mb-3 font-medium">
                      حالة الطلب
                    </div>
                    <select
                      value={selectedOrderDetails.orderStatus || "pending"}
                      onChange={async (e) => {
                        const newStatus = e.target.value;
                        if (
                          window.confirm(
                            `هل أنت متأكد من تغيير حالة الطلب إلى ${
                              orderStatuses.find((s) => s.value === newStatus)
                                ?.label
                            }؟`
                          )
                        ) {
                          await handleStatusUpdate(
                            selectedOrderDetails.id,
                            newStatus,
                            "order"
                          );
                          // Update local state
                          setSelectedOrderDetails({
                            ...selectedOrderDetails,
                            orderStatus: newStatus,
                          });
                        }
                      }}
                      className="w-full py-2.5 px-3 text-sm font-medium border border-gray-300 rounded-lg bg-white text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 cursor-pointer"
                    >
                      <option value="pending">في الانتظار</option>
                      <option value="completed">مكتمل</option>
                      <option value="cancelled">ملغي</option>
                    </select>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white rounded-lg p-4 border border-amber-200">
                      <div className="text-sm text-gray-500 mb-2">
                        تاريخ الطلب
                      </div>
                      <div className="text-base font-medium text-gray-700">
                        {formatDate(selectedOrderDetails.createdAt)}
                      </div>
                    </div>
                    {selectedOrderDetails.updatedAt && (
                      <div className="bg-white rounded-lg p-4 border border-amber-200">
                        <div className="text-sm text-gray-500 mb-2">
                          آخر تحديث
                        </div>
                        <div className="text-base font-medium text-gray-700">
                          {formatDate(selectedOrderDetails.updatedAt)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {showImageModal && selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-4 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                {selectedImage.name}
              </h3>
              <button
                onClick={() => {
                  setShowImageModal(false);
                  setSelectedImage(null);
                }}
                className="text-gray-400 cursor-pointer hover:text-gray-600"
              >
                <FaTimes />
              </button>
            </div>

            <div className="text-center">
              <img
                src={selectedImage.url}
                alt={selectedImage.name}
                className="max-w-full max-h-[70vh] object-contain mx-auto rounded-lg shadow-lg"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "block";
                }}
              />
              <div
                className="max-w-full max-h-[70vh] mx-auto rounded-lg shadow-lg bg-gray-100 flex items-center justify-center"
                style={{ display: "none" }}
              >
                <div className="text-center p-8">
                  <FaImage className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                  <p className="text-gray-500">لا يمكن عرض الصورة</p>
                  <a
                    href={selectedImage.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 mt-2 inline-block"
                  >
                    فتح في نافذة جديدة
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-4 text-center">
              <a
                href={selectedImage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 rtl:space-x-reverse bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FaEye />
                <span>فتح في نافذة جديدة</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Additional Fields Modal */}
      {showAdditionalFieldsModal && selectedAdditionalFields && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-3xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              className="absolute top-3 left-3 cursor-pointer text-gray-500 hover:text-red-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-50 transition-colors"
              onClick={() => {
                setShowAdditionalFieldsModal(false);
                setSelectedAdditionalFields(null);
              }}
              aria-label="إغلاق"
            >
              ×
            </button>

            <h2 className="text-2xl font-bold mb-6 text-center text-[hsl(173,100%,25%)]">
              الحقول الإضافية
            </h2>

            <div className="space-y-4">
              {getModalFields().map((field) => {
                const value = getFieldValue(selectedAdditionalFields, field);

                // Skip empty fields
                if (
                  !value ||
                  (Array.isArray(value) && value.length === 0) ||
                  (typeof value === "string" && value.trim() === "")
                ) {
                  return null;
                }

                const displayValue = renderFieldValue(
                  field,
                  value,
                  selectedAdditionalFields
                );
                const isTextarea = field.type === "textarea";
                const isPhone =
                  field.type === "tel" || field.id === "static_phone";

                return (
                  <div
                    key={field.id}
                    className="bg-gray-50 p-4 rounded-lg border border-gray-200"
                  >
                    <div className="font-semibold text-[hsl(173,100%,25%)] mb-2">
                      {field.label}
                    </div>
                    <div
                      className={`text-gray-700 ${
                        isTextarea ? "whitespace-pre-wrap" : ""
                      }`}
                    >
                      {isPhone ? (
                        <span dir="ltr" className="text-left">
                          {displayValue}
                        </span>
                      ) : (
                        displayValue
                      )}
                    </div>
                  </div>
                );
              })}

              {getModalFields().filter((field) => {
                const value = getFieldValue(selectedAdditionalFields, field);
                return (
                  value &&
                  !(Array.isArray(value) && value.length === 0) &&
                  (typeof value !== "string" || value.trim() !== "")
                );
              }).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  لا توجد حقول إضافية متاحة
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminFlightReservations;
