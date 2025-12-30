import React, { useState, useEffect } from "react";
import Header from "../components/Header";

import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { FaHome, FaGlobe, FaCogs, FaChevronDown } from "react-icons/fa";
import SingleImageUploader from "../components/SingleImageUploader";

// Default fields for flexible category (fallback only - should match AdminTripBookingFormFields)
const DEFAULT_FLEXIBLE_FIELDS = [
  { label: "اسم المعتمر", type: "text", required: true, options: [] },
  {
    label: "صورة من جواز السفر",
    type: "image",
    required: false,
    options: [],
  },
  {
    label: "نوع الغرفة",
    type: "select",
    required: false,
    options: [
      { label: "غرفة رباعية", extra: 0 },
      { label: "غرفة ثلاثية", extra: 0 },
      { label: "غرفة ثنائية", extra: 0 },
      { label: "غرفة فردية", extra: 0 },
    ],
  },
];

import { db, auth } from "../firebase/config";
import { collection, addDoc, doc, onSnapshot } from "firebase/firestore";
import { useAffiliateTracking } from "../hooks/useAffiliateTracking";

const Umrah = () => {
  const navigate = useNavigate();
  const { affiliateCode, affiliateId } = useAffiliateTracking();
  const [showFlexibleModal, setShowFlexibleModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [formFields, setFormFields] = useState([]);
  const [formValues, setFormValues] = useState({});
  const [formImages, setFormImages] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Phone number state
  const [selectedCountryCode, setSelectedCountryCode] = useState("+966");
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");

  // Middle East and Gulf countries with their codes
  const countryCodes = [
    { code: "+966", country: "السعودية", flag: "🇸🇦" },
    { code: "+971", country: "الإمارات", flag: "🇦🇪" },
    { code: "+973", country: "البحرين", flag: "🇧🇭" },
    { code: "+974", country: "قطر", flag: "🇶🇦" },
    { code: "+965", country: "الكويت", flag: "🇰🇼" },
    { code: "+968", country: "عمان", flag: "🇴🇲" },
    { code: "+962", country: "الأردن", flag: "🇯🇴" },
    { code: "+961", country: "لبنان", flag: "🇱🇧" },
    { code: "+963", country: "سوريا", flag: "🇸🇾" },
    { code: "+964", country: "العراق", flag: "🇮🇶" },
    { code: "+20", country: "مصر", flag: "🇪🇬" },
    { code: "+212", country: "المغرب", flag: "🇲🇦" },
    { code: "+216", country: "تونس", flag: "🇹🇳" },
    { code: "+213", country: "الجزائر", flag: "🇩🇿" },
    { code: "+218", country: "ليبيا", flag: "🇱🇾" },
    { code: "+249", country: "السودان", flag: "🇸🇩" },
    { code: "+967", country: "اليمن", flag: "🇾🇪" },
    { code: "+972", country: "فلسطين", flag: "🇵🇸" },
  ];

  // Trip categories mapping
  const tripCategories = {
    domestic: {
      title: "عمرة الداخل",
      description: "باقات متنوعة للمعتمرين من كافة مدن المملكة",
      icon: FaHome,
      color: "amber",
    },
    international: {
      title: "عمرة الخارج",
      description: "برامج متكاملة للمعتمرين من خارج المملكة",
      icon: FaGlobe,
      color: "amber",
    },
    flexible: {
      title: "عمرة مرنة",
      description:
        "صمم رحلتك بنفسك! اختر الفنادق، ووسائل النقل، والخدمات الإضافية",
      icon: FaCogs,
      color: "amber",
    },
  };

  // Load form configuration when modal opens and listen for real-time updates
  useEffect(() => {
    if (showFlexibleModal && selectedCategory) {

      setLoading(true);
      // Reset form state when modal opens
      setFormFields([]);
      setFormValues({});
      setFormImages({});
      setPhoneNumber("");

      // Map category to correct form key
      let formKey;
      if (selectedCategory === "domestic") {
        formKey = "trip-domestic";
      } else if (selectedCategory === "international") {
        formKey = "trip-international";
      } else if (selectedCategory === "flexible") {
        formKey = "trip-flexible";
      } else {
        formKey = `trip-${selectedCategory}`;
      }

      // Use onSnapshot for real-time updates
      const formFieldsRef = doc(db, "tripFormFields", formKey);

      const unsubscribe = onSnapshot(
        formFieldsRef,
        (docSnapshot) => {

          if (docSnapshot.exists()) {
            const data = docSnapshot.data();
            let fieldsArray = data.fields || [];

            // If no fields found and it's flexible category, use default fields as fallback
            // Note: This should only happen if fields haven't been saved to Firestore yet
            if (fieldsArray.length === 0 && selectedCategory === "flexible") {

              fieldsArray = DEFAULT_FLEXIBLE_FIELDS;
            }

            // Log placeholder values for tel fields
            fieldsArray.forEach((f) => {
              if (f.type === "tel") {

              }
            });
            setFormFields(fieldsArray);

            // Set default values
            const initial = {};
            fieldsArray.forEach((f) => {
              if (f.type === "radio" || f.type === "select") {
                initial[f.label] = f.options?.[0]?.label || "";
                // Initialize _other_text for select/radio fields that might have "أخرى" option
                // Check if any option contains "أخرى"
                const hasOtherOption = f.options?.some(
                  (opt) =>
                    opt.label.toLowerCase().includes("أخرى") ||
                    opt.label.toLowerCase().includes("اخرى") ||
                    opt.label.toLowerCase().includes("other")
                );
                if (hasOtherOption) {
                  initial[`${f.label}_other_text`] = "";
                }
              } else if (f.type === "checkbox") {
                initial[f.label] = [];
                if (f.hasOtherOption) {
                  initial[`${f.label}_other`] = false;
                  initial[`${f.label}_other_text`] = "";
                }
              } else if (f.type === "tel") {
                // For tel fields, initialize phone number state
                initial[f.label] = "";
                // Don't set phoneNumber state here, let user input it
              } else {
                initial[f.label] = "";
              }
            });
            setFormValues(initial);
            setFormImages({});
            setLoading(false);
          } else {

            if (selectedCategory === "flexible") {
              setFormFields(DEFAULT_FLEXIBLE_FIELDS);
            } else {
              setFormFields([]);
            }
            setLoading(false);
          }
        },
        (error) => {

          setFormFields([]);
          setLoading(false);
        }
      );

      // Cleanup listener when modal closes or category changes
      return () => {

        unsubscribe();
      };
    } else {
      // Reset when modal closes
      setFormFields([]);
      setFormValues({});
      setFormImages({});
    }
  }, [showFlexibleModal, selectedCategory]);

  const handleCategorySelect = (categoryKey) => {
    setSelectedCategory(categoryKey);
    setShowFlexibleModal(true);
  };

  const handleFormChange = (label, value) => {
    setFormValues((prev) => ({ ...prev, [label]: value }));
  };

  // Phone number handlers
  const toggleCountryDropdown = () => {
    setShowCountryDropdown(!showCountryDropdown);
  };

  const selectCountryCode = (code) => {
    setSelectedCountryCode(code);
    setShowCountryDropdown(false);
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    // Only allow numbers
    const cleanValue = value.replace(/\D/g, "");
    setPhoneNumber(cleanValue);
  };

  const handleImageUpload = (label, imageUrl) => {
    setFormImages((prev) => ({ ...prev, [label]: imageUrl }));
  };

  const calculateFinalPrice = () => {
    let basePrice = 1260; // Base price for flexible trips

    formFields.forEach((f) => {
      if ((f.type === "radio" || f.type === "select") && f.options?.length) {
        const selected = f.options.find(
          (opt) => opt.label === formValues[f.label]
        );
        if (selected && selected.extra) {
          basePrice += Number(selected.extra);
        }
      }

      // Handle checkbox fields with multiple selections
      if (f.type === "checkbox" && f.options?.length) {
        const selectedValues = formValues[f.label] || [];
        selectedValues.forEach((selectedLabel) => {
          const option = f.options.find((opt) => opt.label === selectedLabel);
          if (option && option.extra) {
            basePrice += Number(option.extra);
          }
        });
      }
    });

    return basePrice;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    // Validate phone number
    if (!phoneNumber || phoneNumber.length < 8) {
      alert("يرجى إدخال رقم هاتف صحيح (8 أرقام على الأقل)");
      setSubmitting(false);
      return;
    }

    try {
      // Create submission data
      const submissionData = {
        productType: "trip",
        productName: selectedCategory
          ? tripCategories[selectedCategory]?.title
          : "الباقة المميزة",
        productId: selectedCategory || "flexible",
        totalPrice: calculateFinalPrice(),
        originalPrice: calculateFinalPrice(),
        customerName:
          formValues["اسم المعتمر"] || auth.currentUser?.displayName || "",
        customerPhone:
          auth.currentUser?.phoneNumber ||
          auth.currentUser?.phone ||
          `${selectedCountryCode}${phoneNumber}` ||
          "-",
        customerEmail:
          auth.currentUser?.email || formValues["البريد الإلكتروني"] || "-",
        userId: auth.currentUser?.uid || "guest",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),

        // Trip-specific data
        tripCategory: selectedCategory,
        tripFormData: {
          ...formValues,
          // Update phone number field with country code + phone number
          "رقم الجوال": `${selectedCountryCode}${phoneNumber}`,
          // Don't include "رقم الهاتف" as it's a duplicate of "رقم الجوال"
        },
        tripImages: formImages,

        // Affiliate tracking data
        ...(affiliateId && { affiliateId }),
        ...(affiliateCode && { affiliateCode }),
      };

      // Add submission to Firestore
      const submissionRef = await addDoc(
        collection(db, "umrahFormSubmissions"),
        submissionData
      );

      // Close the modal
      setShowFlexibleModal(false);
      setSelectedCategory(null);

      // Show success message
      alert("تم إرسال النموذج بنجاح! سنتواصل معك قريباً.");
    } catch (error) {

      alert("حدث خطأ أثناء إرسال النموذج. الرجاء المحاولة مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <main className="bg-gray-50 py-20 px-4 min-h-[60vh] mt-16">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-4xl md:text-5xl mb-6 font-extrabold text-[hsl(173,100%,25%)] relative">
              باقات العمرة
              <span className="absolute bottom-[-12px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </h1>
            <p className="text-lg text-gray-500 mt-4 max-w-3xl mx-auto">
              سواء كنتم داخل المملكة أو قادمين من الخارج، أو ترغبون في تصميم
              رحلتكم الخاصة، لدينا الباقة المثالية التي تلبي تطلعاتكم لرحلة عمرة
              لا تُنسى.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-12 max-w-6xl mx-auto">
            <div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-amber-500 cursor-pointer group"
              onClick={() => navigate("/umrah/domestic")}
            >
              <div className="p-4 bg-amber-100 rounded-full mb-6">
                <FaHome className="h-10 w-10 text-amber-700" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                عمرة الداخل
              </h3>
              <p className="text-gray-600 flex-grow mb-6">
                باقات متنوعة للمعتمرين من كافة مدن المملكة، مع خيارات متعددة
                للفنادق والنقل لتجربة مريحة ومميزة.
              </p>
              <div className="flex items-center text-amber-600 font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>اكتشف الباقات</span>
                <FaHome className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
            <div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-amber-500 cursor-pointer group"
              onClick={() => navigate("/umrah/international")}
            >
              <div className="p-4 bg-amber-100 rounded-full mb-6">
                <FaGlobe className="h-10 w-10 text-amber-700" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                عمرة الخارج
              </h3>
              <p className="text-gray-500 flex-grow mb-6">
                برامج متكاملة للمعتمرين من خارج المملكة تشمل الاستقبال والتوديع،
                والإقامة الفاخرة، والنقل المريح بين المشاعر.
              </p>
              <div className="flex items-center text-amber-600 font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>اكتشف الباقات</span>
                <FaGlobe className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
            <div
              className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 p-8 text-center h-full flex flex-col items-center justify-center border-t-4 border-amber-500 cursor-pointer group"
              onClick={() => handleCategorySelect("flexible")}
            >
              <div className="p-4 bg-amber-100 rounded-full mb-6">
                <FaCogs className="h-10 w-10 text-amber-700" />
              </div>
              <h3 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-3">
                عمرة مرنة
              </h3>
              <p className="text-gray-500 flex-grow mb-6">
                صمم رحلتك بنفسك! اختر الفنادق، ووسائل النقل، والخدمات الإضافية
                التي تناسبك للحصول على تجربة عمرة مخصصة بالكامل.
              </p>
              <div className="flex items-center text-amber-600 font-semibold group-hover:underline group-hover:translate-x-1 transition-all">
                <span>صمم باقتك</span>
                <FaCogs className="mr-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {showFlexibleModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                      حجز الباقة:{" "}
                      {selectedCategory
                        ? tripCategories[selectedCategory]?.title
                        : "الباقة المميزة"}
                    </h2>
                    <button
                      onClick={() => {
                        setShowFlexibleModal(false);
                        setSelectedCategory(null);
                      }}
                      className="text-gray-500 hover:text-red-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-50 transition-colors"
                      aria-label="إغلاق"
                    >
                      ×
                    </button>
                  </div>

                  {loading ? (
                    <div className="flex flex-col justify-center items-center py-12">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)] mb-4"></div>
                      <p className="text-gray-600 text-lg">
                        جاري تحميل الحقول...
                      </p>
                    </div>
                  ) : formFields.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>
                        لا توجد حقول متاحة. يرجى إضافة الحقول من لوحة التحكم.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 gap-6">
                        {formFields.map((field, index) => (
                          <div key={index} className="w-full">
                            {field.type === "text" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <input
                                  className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                  placeholder={field.placeholder || field.label}
                                  required={field.required}
                                  type="text"
                                  value={formValues[field.label] || ""}
                                  onChange={(e) =>
                                    handleFormChange(
                                      field.label,
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            )}

                            {field.type === "tel" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                  {field.required && (
                                    <span className="text-red-500"> *</span>
                                  )}
                                </label>
                                <div className="flex">
                                  {/* Country Code Dropdown */}
                                  <div className="relative flex-shrink-0">
                                    <button
                                      type="button"
                                      onClick={toggleCountryDropdown}
                                      className="flex items-center justify-between w-24 px-3 py-4 border border-r-0 border-gray-300 rounded-l-lg bg-gray-50 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)]"
                                    >
                                      <span
                                        className="flex items-center gap-1"
                                        dir="ltr"
                                      >
                                        <span>
                                          {
                                            countryCodes.find(
                                              (c) =>
                                                c.code === selectedCountryCode
                                            )?.flag
                                          }
                                        </span>
                                        <span className="hidden sm:inline">
                                          {selectedCountryCode}
                                        </span>
                                      </span>
                                      <FaChevronDown className="h-3 w-3 text-gray-400" />
                                    </button>

                                    {showCountryDropdown && (
                                      <div className="absolute z-10 mt-1 w-64 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                        {countryCodes.map((country) => (
                                          <button
                                            key={country.code}
                                            type="button"
                                            onClick={() =>
                                              selectCountryCode(country.code)
                                            }
                                            className="w-full px-3 py-2 text-left hover:bg-gray-100 flex items-center gap-2"
                                          >
                                            <span>{country.flag}</span>
                                            <span className="text-sm">
                                              {country.country}
                                            </span>
                                            <span className="text-sm text-gray-500 ml-auto">
                                              {country.code}
                                            </span>
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>

                                  {/* Phone Input */}
                                  <input
                                    className="flex-1 px-4 py-4 border border-gray-300 rounded-r-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                    placeholder={(() => {
                                      // Get placeholder from field or use default
                                      // Use the admin's placeholder exactly as they set it
                                      let placeholder =
                                        field.placeholder || "05xxxxxxxx";

                                      // Remove "مثال:" or "example:" if present
                                      placeholder = placeholder
                                        .replace(/مثال:\s*/gi, "")
                                        .replace(/example:\s*/gi, "")
                                        .trim();

                                      // If placeholder already has a country code (starts with +), use it as-is
                                      // This is what the admin set, so we should respect it
                                      if (placeholder.startsWith("+")) {

                                        return placeholder;
                                      }

                                      // If placeholder starts with 0, remove it (for international format)
                                      if (placeholder.startsWith("0")) {
                                        placeholder = placeholder.substring(1);
                                      }

                                      // Remove any existing country code or + signs
                                      placeholder = placeholder
                                        .replace(/^\+?\d{1,4}/, "")
                                        .replace(/^\+/, "")
                                        .replace(/\+/g, "");

                                      // Combine with selected country code if no country code was in placeholder
                                      return placeholder || "5xxxxxxxx";
                                    })()}
                                    required={field.required}
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={handlePhoneChange}
                                    dir="ltr"
                                  />
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                  <span dir="rtl">مثال:</span>{" "}
                                  <span dir="ltr">
                                    {(() => {
                                      // Use the admin's placeholder for the example, showing full format
                                      let examplePlaceholder =
                                        field.placeholder || "05xxxxxxxx";

                                      // Remove "مثال:" or "example:" if present
                                      examplePlaceholder = examplePlaceholder
                                        .replace(/مثال:\s*/gi, "")
                                        .replace(/example:\s*/gi, "")
                                        .trim();

                                      // If placeholder already has a country code, use it as-is
                                      if (examplePlaceholder.startsWith("+")) {
                                        // Just ensure it's clean (no duplicate "مثال:")
                                        return examplePlaceholder;
                                      }

                                      // If placeholder starts with 0, remove it
                                      if (examplePlaceholder.startsWith("0")) {
                                        examplePlaceholder =
                                          examplePlaceholder.substring(1);
                                      }

                                      // Remove any existing country code or + signs
                                      examplePlaceholder = examplePlaceholder
                                        .replace(/^\+?\d{1,4}/, "")
                                        .replace(/^\+/, "")
                                        .replace(/\+/g, "");

                                      // Combine with selected country code
                                      return `${selectedCountryCode}${examplePlaceholder}`;
                                    })()}
                                  </span>
                                </p>
                              </div>
                            )}

                            {field.type === "email" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <input
                                  className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                  placeholder={field.placeholder || field.label}
                                  required={field.required}
                                  type="email"
                                  value={formValues[field.label] || ""}
                                  onChange={(e) =>
                                    handleFormChange(
                                      field.label,
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            )}

                            {field.type === "date" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <input
                                  className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                  placeholder={field.placeholder || field.label}
                                  required={field.required}
                                  type="date"
                                  min={new Date().toISOString().split("T")[0]}
                                  value={formValues[field.label] || ""}
                                  onChange={(e) =>
                                    handleFormChange(
                                      field.label,
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            )}

                            {field.type === "textarea" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <textarea
                                  className="w-full p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                  placeholder={field.placeholder || field.label}
                                  required={field.required}
                                  rows={4}
                                  value={formValues[field.label] || ""}
                                  onChange={(e) =>
                                    handleFormChange(
                                      field.label,
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            )}

                            {field.type === "checkbox" && (
                              <div>
                                <label className="block mb-4 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                  {field.options?.map((option, optIndex) => (
                                    <label
                                      key={optIndex}
                                      className="flex items-center gap-3 p-4 border-1 border-gray-200 rounded-lg cursor-pointer text-[hsl(173,100%,25%)] hover:border-[hsl(173,100%,25%)] hover:bg-gray-50 transition-all"
                                    >
                                      <input
                                        type="checkbox"
                                        value={option.label}
                                        checked={
                                          formValues[field.label]?.includes(
                                            option.label
                                          ) || false
                                        }
                                        onChange={(e) => {
                                          const currentValues =
                                            formValues[field.label] || [];
                                          if (e.target.checked) {
                                            handleFormChange(field.label, [
                                              ...currentValues,
                                              option.label,
                                            ]);
                                          } else {
                                            handleFormChange(
                                              field.label,
                                              currentValues.filter(
                                                (val) => val !== option.label
                                              )
                                            );
                                          }
                                        }}
                                        className="w-4 h-4 cursor-pointer text-[hsl(173,100%,25%)] border-gray-200 rounded focus:ring-[hsl(173,100%,25%)]"
                                      />
                                      <span className="font-medium">
                                        {option.label}
                                      </span>
                                      {option.extra > 0 && (
                                        <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                          +{option.extra} ر.س
                                        </span>
                                      )}
                                    </label>
                                  ))}
                                  {field.hasOtherOption && (
                                    <div className="md:col-span-2">
                                      <label className="flex items-center gap-3 p-4 border-1 border-transparent rounded-lg cursor-pointer text-[hsl(173,100%,25%)] hover:bg-gray-50 transition-all">
                                        <input
                                          type="checkbox"
                                          checked={
                                            formValues[
                                              `${field.label}_other`
                                            ] || false
                                          }
                                          onChange={(e) =>
                                            handleFormChange(
                                              `${field.label}_other`,
                                              e.target.checked
                                            )
                                          }
                                          className="w-4 h-4 cursor-pointer text-[hsl(173,100%,25%)] border-gray-200 rounded focus:ring-[hsl(173,100%,25%)]"
                                        />
                                        <span className="font-medium">
                                          أخرى
                                        </span>
                                      </label>
                                      {formValues[`${field.label}_other`] && (
                                        <input
                                          type="text"
                                          className="w-full mt-3 p-4 border-1 border-gray-300 rounded-lg focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                          placeholder="اذكر التفاصيل"
                                          value={
                                            formValues[
                                              `${field.label}_other_text`
                                            ] || ""
                                          }
                                          onChange={(e) =>
                                            handleFormChange(
                                              `${field.label}_other_text`,
                                              e.target.value
                                            )
                                          }
                                        />
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {field.type === "image" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <SingleImageUploader
                                  onImageUpload={(imageUrl) =>
                                    handleImageUpload(field.label, imageUrl)
                                  }
                                  currentImageUrl={formImages[field.label]}
                                  uploadPath="umrah-trips"
                                  label={field.label}
                                />
                              </div>
                            )}

                            {field.type === "radio" && (
                              <div>
                                <label className="block mb-4 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {field.options?.map((option, optIndex) => (
                                    <label
                                      key={optIndex}
                                      className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg cursor-pointer text-[hsl(173,100%,25%)] hover:border-[hsl(173,100%,25%)] hover:bg-gray-50 transition-all"
                                    >
                                      <input
                                        type="radio"
                                        name={field.label}
                                        value={option.label}
                                        checked={
                                          formValues[field.label] ===
                                          option.label
                                        }
                                        onChange={() =>
                                          handleFormChange(
                                            field.label,
                                            option.label
                                          )
                                        }
                                        required={field.required}
                                        className="w-5 h-5 text-[hsl(173,100%,25%)] border-gray-300 focus:ring-[hsl(173,100%,25%)]"
                                      />
                                      <span className="font-medium">
                                        {option.label}
                                      </span>
                                      <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                        {option.extra > 0
                                          ? `+${option.extra} ر.س`
                                          : "بدون زيادة"}
                                      </span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            )}

                            {field.type === "select" && (
                              <div>
                                <label className="block mb-3 font-semibold text-[hsl(173,100%,25%)] text-lg">
                                  {field.label}
                                </label>
                                <select
                                  className="w-full text-[hsl(173,100%,25%)] p-4 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                  value={formValues[field.label] || ""}
                                  onChange={(e) =>
                                    handleFormChange(
                                      field.label,
                                      e.target.value
                                    )
                                  }
                                  required={field.required}
                                >
                                  {field.options?.map((option, optIndex) => (
                                    <option key={optIndex} value={option.label}>
                                      {option.label}{" "}
                                      {option.extra > 0
                                        ? `(+${option.extra} ر.س)`
                                        : ""}
                                    </option>
                                  ))}
                                </select>
                                {/* Show custom input if "أخرى" is selected */}
                                {(() => {
                                  const selectedValue =
                                    formValues[field.label] || "";
                                  const hasOtherOption = field.options?.some(
                                    (opt) =>
                                      opt.label
                                        .toLowerCase()
                                        .includes("أخرى") ||
                                      opt.label
                                        .toLowerCase()
                                        .includes("اخرى") ||
                                      opt.label.toLowerCase().includes("other")
                                  );
                                  const isOtherSelected =
                                    selectedValue &&
                                    (selectedValue
                                      .toLowerCase()
                                      .includes("أخرى") ||
                                      selectedValue
                                        .toLowerCase()
                                        .includes("اخرى") ||
                                      selectedValue
                                        .toLowerCase()
                                        .includes("other"));

                                  if (hasOtherOption && isOtherSelected) {
                                    return (
                                      <input
                                        type="text"
                                        className="w-full mt-3 p-4 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] focus:outline-none text-lg"
                                        placeholder="يرجى تحديد القيمة"
                                        value={
                                          formValues[
                                            `${field.label}_other_text`
                                          ] || ""
                                        }
                                        onChange={(e) =>
                                          handleFormChange(
                                            `${field.label}_other_text`,
                                            e.target.value
                                          )
                                        }
                                        required={field.required}
                                      />
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* <div className="text-xl font-bold text-[hsl(173,100%,25%)] text-center">
                      السعر النهائي: {calculateFinalPrice()} ر.س
                    </div> */}

                      <div className="flex justify-center pt-6">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full max-w-md cursor-pointer bg-[hsl(173,100%,25%)] text-white py-4 rounded-lg font-semibold text-xl hover:bg-[hsl(173,100%,20%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {submitting ? "جاري الحفظ..." : "ارسال النموذج"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </>
  );
};

export default Umrah;
