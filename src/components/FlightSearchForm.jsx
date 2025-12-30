import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import ImageUploader from "./ImageUploader";
import {
  FaPlane,
  FaCalendarAlt,
  FaUser,
  FaMapMarkerAlt,
  FaInfoCircle,
  FaExclamationTriangle,
} from "react-icons/fa";

const FlightSearchForm = ({ onSearch }) => {
  const { currentUser } = useAuth();
  const [formData, setFormData] = useState({});
  const [dynamicFields, setDynamicFields] = useState([]);
  const [allFields, setAllFields] = useState([]); // All fields including static
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // Static airports list (fallback)
  const airports = [
    // Saudi Arabia
    { code: "JED", name: "جدة - الملك عبدالعزيز" },
    { code: "RUH", name: "الرياض - الملك خالد" },
    { code: "DMM", name: "الدمام - الملك فهد" },
    { code: "MED", name: "المدينة المنورة - الأمير محمد بن عبدالعزيز" },
    { code: "TUU", name: "تبوك" },
    { code: "AHB", name: "أبها" },
    { code: "TIF", name: "الطائف" },
    { code: "ELQ", name: "القصيم" },
    { code: "URY", name: "عرعر" },
    { code: "HAS", name: "حائل" },
    { code: "GIZ", name: "جيزان" },
    { code: "BHH", name: "الباحة" },
    // UAE
    { code: "DXB", name: "دبي الدولي" },
    { code: "AUH", name: "أبو ظبي الدولي" },
    { code: "SHJ", name: "الشارقة" },
    { code: "RKT", name: "رأس الخيمة" },
    { code: "FJR", name: "الفجيرة" },
    { code: "AJM", name: "عجمان" },
    // Qatar
    { code: "DOH", name: "الدوحة الدولي" },
    // Kuwait
    { code: "KWI", name: "الكويت الدولي" },
    // Bahrain
    { code: "BAH", name: "البحرين الدولي" },
    // Oman
    { code: "MCT", name: "مسقط الدولي" },
    { code: "SLL", name: "صلالة" },
    // Jordan
    { code: "AMM", name: "عمان - الملكة علياء" },
    { code: "AQJ", name: "العقبة" },
    // Lebanon
    { code: "BEY", name: "بيروت الدولي" },
    // Egypt
    { code: "CAI", name: "القاهرة الدولي" },
    { code: "HRG", name: "الغردقة" },
    { code: "SSH", name: "شرم الشيخ" },
    { code: "LXR", name: "الأقصر" },
    { code: "ASW", name: "أسوان" },
    { code: "ALY", name: "الإسكندرية" },
    // Turkey
    { code: "IST", name: "إسطنبول الدولي" },
    { code: "SAW", name: "إسطنبول صبيحة" },
    { code: "ESB", name: "أنقرة" },
    { code: "AYT", name: "أنطاليا" },
    { code: "ADB", name: "إزمير" },
    // Iraq
    { code: "BGW", name: "بغداد الدولي" },
    { code: "BSR", name: "البصرة" },
    { code: "EBL", name: "أربيل" },
    // Syria
    { code: "DAM", name: "دمشق الدولي" },
    { code: "ALP", name: "حلب" },
    // Yemen
    { code: "SAH", name: "صنعاء الدولي" },
    { code: "ADE", name: "عدن" },
  ];

  // Get today's date in YYYY-MM-DD format for date validation
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  // Validate dates
  const validateDates = () => {
    const newErrors = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Validate departure date
    if (formData.departureDate) {
      const departureDate = new Date(formData.departureDate);
      departureDate.setHours(0, 0, 0, 0);

      if (departureDate < today) {
        newErrors.departureDate = "تاريخ المغادرة لا يمكن أن يكون في الماضي";
      }
    }

    // Validate return date
    if (formData.returnDate && formData.tripType === "roundTrip") {
      const returnDate = new Date(formData.returnDate);
      const departureDate = formData.departureDate
        ? new Date(formData.departureDate)
        : null;

      returnDate.setHours(0, 0, 0, 0);

      if (departureDate && returnDate <= departureDate) {
        newErrors.returnDate = "تاريخ العودة يجب أن يكون بعد تاريخ المغادرة";
      }
    }

    return newErrors;
  };

  // Load dynamic form fields
  useEffect(() => {
    loadDynamicFields();

    // Cleanup function to revoke object URLs when component unmounts
    return () => {
      Object.values(formData).forEach((value) => {
        if (value && typeof value === "object" && value.preview) {
          URL.revokeObjectURL(value.preview);
        }
      });
    };
  }, []);

  // Validate dates when form data changes
  useEffect(() => {
    const dateErrors = validateDates();
    setErrors((prev) => ({ ...prev, ...dateErrors }));
  }, [formData.departureDate, formData.returnDate, formData.tripType]);

  const loadDynamicFields = async () => {
    try {
      setLoading(true);
      const configDoc = await getDoc(doc(db, "flightFormFields", "config"));
      if (configDoc.exists()) {
        const fields = configDoc.data().fields || [];

        // Sort fields by order
        const sortedFields = [...fields].sort((a, b) => (a.order || 0) - (b.order || 0));

        // Separate static and dynamic fields
        const staticFields = sortedFields.filter((f) => f.isStatic);
        const dynamicOnlyFields = sortedFields.filter((f) => !f.isStatic);

        setAllFields(sortedFields);
        setDynamicFields(dynamicOnlyFields);

        // Initialize form data with default values
        const initialData = {
          // Set defaults for static fields
          from: "",
          to: "",
          tripType: "oneWay",
          departureDate: "",
          returnDate: "",
          adults: 1,
          children: 0,
          infants: 0,
          cabinClass: "economy",
        };

        sortedFields.forEach((field) => {
          // Map static field IDs to form data keys
          if (field.isStatic) {
            if (field.id === "static_from") {
              initialData.from = "";
            } else if (field.id === "static_to") {
              initialData.to = "";
            } else if (field.id === "static_tripType") {
              initialData.tripType = field.options?.[0]?.value || "oneWay";
            } else if (field.id === "static_departureDate") {
              initialData.departureDate = "";
            } else if (field.id === "static_returnDate") {
              initialData.returnDate = "";
            } else if (field.id === "static_adults") {
              initialData.adults = 1;
            } else if (field.id === "static_children") {
              initialData.children = 0;
            } else if (field.id === "static_infants") {
              initialData.infants = 0;
            } else if (field.id === "static_cabinClass") {
              initialData.cabinClass = field.options?.[0]?.value || "economy";
            }
          } else {
            // Dynamic fields use label as key
            if (field.type === "checkbox") {
              initialData[field.label] = [];
            } else if (field.type === "file" || field.type === "image") {
              initialData[field.label] = null;
            } else {
              initialData[field.label] = "";
            }
          }
        });
        setFormData(initialData);
      }
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  // Helper to get form data key from field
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

  const handleInputChange = (fieldName, value) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: value,
    }));

    // Clear error when user starts typing
    if (errors[fieldName]) {
      setErrors((prev) => ({ ...prev, [fieldName]: "" }));
    }
  };

  const handleCheckboxChange = (fieldName, optionValue, checked) => {
    setFormData((prev) => {
      const currentValues = prev[fieldName] || [];
      if (checked) {
        return {
          ...prev,
          [fieldName]: [...currentValues, optionValue],
        };
      } else {
        return {
          ...prev,
          [fieldName]: currentValues.filter((val) => val !== optionValue),
        };
      }
    });
  };

  const handleFileChange = (fieldName, file) => {
    if (file) {
      // Create a preview URL for images
      const preview = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : null;

      setFormData((prev) => ({
        ...prev,
        [fieldName]: {
          file: file,
          name: file.name,
          size: file.size,
          type: file.type,
          preview: preview,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [fieldName]: null,
      }));
    }
  };

  const handleImageUpload = (fieldName) => (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const file = files[0]; // Take the first file for single image upload
      handleFileChange(fieldName, file);
    }
  };

  const handleImageRemove = (fieldName) => () => {
    // Clean up preview URL
    const currentValue = formData[fieldName];
    if (currentValue && currentValue.preview) {
      URL.revokeObjectURL(currentValue.preview);
    }

    setFormData((prev) => ({
      ...prev,
      [fieldName]: null,
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Required field validation
    if (!formData.from) {
      newErrors.from = "يرجى إدخال مطار المغادرة";
    }
    if (!formData.to) {
      newErrors.to = "يرجى إدخال مطار الوصول";
    }
    if (!formData.departureDate) {
      newErrors.departureDate = "يرجى اختيار تاريخ المغادرة";
    }
    if (formData.tripType === "roundTrip" && !formData.returnDate) {
      newErrors.returnDate = "يرجى اختيار تاريخ العودة";
    }

    // Date validation
    const dateErrors = validateDates();
    Object.assign(newErrors, dateErrors);

    // Dynamic fields validation
    dynamicFields.forEach((field) => {
      if (field.required) {
        const value = formData[field.label];
        if (!value || (Array.isArray(value) && value.length === 0)) {
          newErrors[field.label] = `يرجى ملء حقل ${field.label}`;
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!currentUser) {
      alert("يرجى تسجيل الدخول أولاً");
      return;
    }

    // Validate form
    if (!validateForm()) {
      alert("يرجى تصحيح الأخطاء في النموذج");
      return;
    }

    setIsSubmitting(true);
    try {
      // Send the complete form data including file objects
      // The saveFlightSearch function will handle file uploads
      const searchData = {
        ...formData,
        // Include static fields if they exist
        from: formData.from || "",
        to: formData.to || "",
        departureDate: formData.departureDate || "",
        returnDate: formData.returnDate || "",
        tripType: formData.tripType || "oneWay",
        passengers: {
          adults: parseInt(formData.adults) || 1,
          children: parseInt(formData.children) || 0,
          infants: parseInt(formData.infants) || 0,
        },
        cabinClass: formData.cabinClass || "economy",
      };

      await onSearch(searchData);

      // Clean up preview URLs
      Object.values(formData).forEach((value) => {
        if (value && typeof value === "object" && value.preview) {
          URL.revokeObjectURL(value.preview);
        }
      });

      // Reset form
      setFormData({});
      setErrors({});
    } catch (error) {

      alert("حدث خطأ أثناء إرسال النموذج");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (field) => {
    const fieldId = `field-${field.id}`;
    const fieldDataKey = getFieldDataKey(field);
    const hasError = errors[fieldDataKey];

    switch (field.type) {
      case "text":
      case "email":
      case "tel":
        return (
          <div>
            <input
              type={field.type}
              id={fieldId}
              value={formData[fieldDataKey] || ""}
              onChange={(e) => handleInputChange(fieldDataKey, e.target.value)}
              placeholder={field.placeholder || ""}
              required={field.required}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                hasError ? "border-red-500" : "border-gray-300"
              }`}
            />
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "number":
        return (
          <div>
            <input
              type="number"
              id={fieldId}
              value={formData[fieldDataKey] || ""}
              onChange={(e) => handleInputChange(fieldDataKey, e.target.value)}
              placeholder={field.placeholder || ""}
              required={field.required}
              min={field.id === "static_adults" ? "1" : "0"}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                hasError ? "border-red-500" : "border-gray-300"
              }`}
            />
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "date":
        const isReturnDate = field.id === "static_returnDate";
        const minDate = isReturnDate
          ? (formData.departureDate || getTodayDate())
          : getTodayDate();
        return (
          <div>
            <input
              type="date"
              id={fieldId}
              value={formData[fieldDataKey] || ""}
              onChange={(e) => handleInputChange(fieldDataKey, e.target.value)}
              required={field.required}
              min={minDate}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                hasError ? "border-red-500" : "border-gray-300"
              }`}
            />
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "select":
        const defaultValue = field.id === "static_tripType" ? "oneWay" : (field.id === "static_cabinClass" ? "economy" : "");
        return (
          <div>
            <select
              id={fieldId}
              value={formData[fieldDataKey] || defaultValue}
              onChange={(e) => handleInputChange(fieldDataKey, e.target.value)}
              required={field.required}
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                hasError ? "border-red-500" : "border-gray-300"
              }`}
            >
              {!field.required && <option value="">{field.placeholder || "اختر..."}</option>}
              {field.options?.map((option, index) => (
                <option key={index} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "radio":
        return (
          <div>
            <div className="space-y-2">
              {field.options?.map((option, index) => (
                <label
                  key={index}
                  className="flex items-center space-x-2 rtl:space-x-reverse"
                >
                  <input
                    type="radio"
                    name={fieldId}
                    value={option.value}
                    checked={formData[fieldDataKey] === option.value}
                    onChange={(e) =>
                      handleInputChange(fieldDataKey, e.target.value)
                    }
                    required={field.required}
                    className="text-blue-600"
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "checkbox":
        return (
          <div>
            <div className="space-y-2">
              {field.options?.map((option, index) => (
                <label
                  key={index}
                  className="flex items-center space-x-2 rtl:space-x-reverse"
                >
                  <input
                    type="checkbox"
                    value={option.value}
                    checked={(formData[fieldDataKey] || []).includes(
                      option.value
                    )}
                    onChange={(e) =>
                      handleCheckboxChange(
                        fieldDataKey,
                        option.value,
                        e.target.checked
                      )
                    }
                    className="text-blue-600"
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "textarea":
        return (
          <div>
            <textarea
              id={fieldId}
              value={formData[fieldDataKey] || ""}
              onChange={(e) => handleInputChange(fieldDataKey, e.target.value)}
              placeholder={field.placeholder || ""}
              required={field.required}
              rows="3"
              className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                hasError ? "border-red-500" : "border-gray-300"
              }`}
            />
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "image":
        return (
          <div>
            <div className="space-y-2">
              <ImageUploader
                images={
                  formData[fieldDataKey]
                    ? [
                        {
                          url: formData[fieldDataKey].preview,
                          name: formData[fieldDataKey].name,
                        },
                      ]
                    : []
                }
                onUpload={handleImageUpload(fieldDataKey)}
                onRemove={handleImageRemove(fieldDataKey)}
                multiple={false}
                label={field.placeholder || "اضغط أو اسحب الصورة هنا للرفع"}
                accept="image/*"
              />
              {formData[fieldDataKey] && (
                <div className="mt-2">
                  <p className="text-sm text-green-600">
                    ✓ تم اختيار الملف: {formData[fieldDataKey].name}
                  </p>
                </div>
              )}
            </div>
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      case "file":
        return (
          <div>
            <div className="space-y-2">
              <input
                type="file"
                id={fieldId}
                accept="*/*"
                onChange={(e) =>
                  handleFileChange(fieldDataKey, e.target.files[0])
                }
                required={field.required}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 ${
                  hasError ? "border-red-500" : "border-gray-300"
                }`}
              />
              {formData[fieldDataKey] && (
                <div className="mt-2">
                  <p className="text-sm text-green-600">
                    ✓ تم اختيار الملف: {formData[fieldDataKey].name}
                  </p>
                </div>
              )}
            </div>
            {hasError && (
              <p className="text-red-500 text-sm mt-1 flex items-center">
                <FaExclamationTriangle className="mr-1" />
                {hasError}
              </p>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg shadow-lg p-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* All Fields (Static + Dynamic) - Rendered dynamically */}
          {allFields.map((field) => {
            // Skip return date if trip type is not roundTrip
            if (field.id === "static_returnDate" && formData.tripType !== "roundTrip") {
              return null;
            }

            const fieldDataKey = getFieldDataKey(field);
            const fieldError = errors[fieldDataKey];

            return (
              <div
                key={field.id}
                className={
                  field.type === "textarea" ? "md:col-span-2 lg:col-span-3" : ""
                }
              >
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {field.label}
                  {field.required && <span className="text-red-500 mr-1">*</span>}
                </label>
                {renderField(field)}
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-8 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center mx-auto space-x-2 rtl:space-x-reverse"
          >
            <FaPlane />
            <span>{isSubmitting ? "جاري الإرسال..." : "ارسال النموذج"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default FlightSearchForm;
