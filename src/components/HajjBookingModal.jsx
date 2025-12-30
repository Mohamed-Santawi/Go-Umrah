import React, { useState, useEffect, useCallback, useRef } from "react";
import { getFormFields } from "../services/formFieldsApi";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import ImageUploader from "./ImageUploader";

// Helper function to parse price values
const parsePrice = (value) => {
  if (!value) return 0;
  const numStr = value.toString().replace(/[^\d.-]/g, "");
  const parsed = parseFloat(numStr);
  return isNaN(parsed) ? 0 : parsed;
};

const HajjBookingModal = ({ isOpen, onClose, product, category }) => {
  const { addToCart } = useCart();
  const [formData, setFormData] = useState({});
  const [formFields, setFormFields] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(true);
  // Initialize with initialTotalPrice from page - this includes all pre-selected options
  const [calculatedTotalPrice, setCalculatedTotalPrice] = useState(() => {
    const initialTotalPrice = parsePrice(
      product?.initialTotalPrice || product?.price || 0
    );
    return initialTotalPrice;
  });
  const navigate = useNavigate();
  const hasLoadedRef = useRef(false);
  const lastCategoryRef = useRef(null);

  const loadFormFields = useCallback(async () => {
    setLoading(true);
    try {
      // Map category to correct form key
      let formKey;
      if (category === "hajj_domestic") {
        formKey = "hajj-domestic";
      } else if (category === "hajj_international") {
        formKey = "hajj-international";
      } else {
        formKey = `hajj-${category}`;
      }

      const fields = await getFormFields(formKey);

      // Use all fields without filtering, or fallback if empty
      let filteredFields = fields || [];

      // If no fields were loaded (due to permission error or missing data), use fallback
      if (filteredFields.length === 0) {
        // Fallback form fields when API fails or returns empty
        filteredFields = [
          { label: "اسم الحاج", type: "text", required: true, options: [] },
          { label: "رقم الجوال", type: "tel", required: true, options: [] },
          {
            label: "تاريخ السفر المطلوب",
            type: "date",
            required: true,
            options: [],
          },
          {
            label: "عدد البالغين",
            type: "text",
            required: true,
            placeholder: "عدد البالغين (فوق 11 سنة)",
            options: [],
          },
          {
            label: "عدد الاطفال",
            type: "text",
            required: true,
            placeholder: "عدد الاطفال ( من 2-11) سنة",
            options: [],
          },
          {
            label: "عدد الرضع",
            type: "text",
            required: true,
            placeholder: "عدد الرضع ( من (0-2) سنة",
            options: [],
          },
          {
            label: "مدة الفترة المدنية",
            type: "text",
            required: true,
            placeholder: "اكتب مدة الفترة المدنية",
            options: [],
          },
          {
            label: "مدة الفترة المكيه",
            type: "text",
            required: true,
            placeholder: "مدة الفترة المكية",
            options: [],
          },
          {
            label: "مدة البرنامج",
            type: "text",
            required: true,
            placeholder: "مدة فترة البرنامج",
            options: [],
          },
          {
            label: "صورة من جواز السفر",
            type: "image",
            required: true,
            options: [],
          },
          {
            label: "إختر الخدمات المطلوبة",
            type: "checkbox",
            required: false,
            options: [],
          },
          {
            label: "إختر الفنادق المطلوبة",
            type: "checkbox",
            required: false,
            options: [],
          },
          {
            label:
              "هل لديك ملاحظات إضافية على البرنامج أو مقترحات تساعدنا على تحسين الخدمة؟",
            type: "textarea",
            required: false,
            options: [],
          },
        ];
      }

      setFormFields(filteredFields);

      // Initialize form data with empty values
      const initialData = {};
      filteredFields.forEach((field) => {
        if (field.type === "checkbox") {
          initialData[field.label] = [];
        } else {
          initialData[field.label] = "";
        }
      });

      // REMOVED: Auto-loading pre-selected options
      // User should select their options manually in the modal
      // FormData starts empty, and user makes their own selections

      // Load saved form data from localStorage if exists
      const storageKey = `hajj_booking_form_${product?.id || "default"}`;
      try {
        const savedFormData = localStorage.getItem(storageKey);
        if (savedFormData) {
          const parsedData = JSON.parse(savedFormData);
          // Merge saved data with initial data (saved data takes precedence)
          const mergedData = { ...initialData, ...parsedData };
          setFormData(mergedData);
        } else {
          setFormData(initialData);
        }
      } catch (error) {
        console.error("❌ Error loading form data from localStorage:", error);
        setFormData(initialData);
      }
    } catch (error) {
      console.error("❌ Error loading form fields:", error);
      setError("حدث خطأ في تحميل النموذج");
    } finally {
      setLoading(false);
    }
  }, [category, product?.id]);

  useEffect(() => {
    if (isOpen && category) {
      // Only load if modal just opened or category changed
      if (!hasLoadedRef.current || lastCategoryRef.current !== category) {
        hasLoadedRef.current = true;
        lastCategoryRef.current = category;
        loadFormFields();
      }
    } else if (!isOpen) {
      // Reset when modal closes
      hasLoadedRef.current = false;
      lastCategoryRef.current = null;
    }
  }, [isOpen, category, loadFormFields]);

  // REMOVED: Auto-loading pre-selected options
  // User should select their options manually in the modal

  // Clean and simple price calculation
  // Always calculate from basePrice + all selected options in formData
  const calculateTotalPrice = useCallback(() => {
    if (!product || !formFields || formFields.length === 0) {
      const fallbackPrice = parsePrice(
        product?.initialTotalPrice || product?.price || 0
      );
      return fallbackPrice;
    }

    const basePrice = parsePrice(product.basePrice || product.price || 0);
    const initialTotalPrice = parsePrice(
      product.initialTotalPrice || product.price || 0
    );

    // Strategy: Start from initialTotalPrice (includes pre-selected options from page)
    // Then calculate the difference based on current formData selections
    let totalPrice = initialTotalPrice; // Start from total price from page
    let addedOptions = [];

    // Calculate price from current formData selections
    formFields.forEach((field) => {
      if (!field?.type || !field?.options) return;

      // Radio or Select (single selection)
      if (
        (field.type === "radio" || field.type === "select") &&
        Array.isArray(field.options)
      ) {
        const selectedValue = formData[field.label];
        if (selectedValue) {
          const option = field.options.find(
            (opt) => opt?.label === selectedValue
          );
          if (option?.extra) {
            const extraPrice = parsePrice(option.extra);
            totalPrice += extraPrice;
            addedOptions.push(
              `${field.label}: ${option.label} (+${extraPrice})`
            );
          }
        }
      }

      // Checkbox (multiple selections)
      if (field.type === "checkbox" && Array.isArray(field.options)) {
        const selectedValues = formData[field.label] || [];
        if (Array.isArray(selectedValues)) {
          selectedValues.forEach((selectedLabel) => {
            const option = field.options.find(
              (opt) => opt?.label === selectedLabel
            );
            if (option?.extra) {
              const extraPrice = parsePrice(option.extra);
              totalPrice += extraPrice;
              addedOptions.push(
                `${field.label}: ${selectedLabel} (+${extraPrice})`
              );
            }
          });
        }
      }
    });

    // Apply discount if exists
    if (product.hasDiscount && product.discountValue) {
      const discountValue = parsePrice(product.discountValue);
      if (product.discountType === "percentage") {
        totalPrice = Math.round((totalPrice * (100 - discountValue)) / 100);
      } else if (product.discountType === "amount") {
        totalPrice = Math.max(0, totalPrice - discountValue);
      }
    }

    const finalPrice = totalPrice > 0 ? totalPrice : basePrice;
    return finalPrice;
  }, [product, formFields, formData]);

  // Update price whenever formData or formFields change
  useEffect(() => {
    if (!isOpen || !product) {
      return;
    }

    // If formFields not loaded yet, use initialTotalPrice from page
    if (formFields.length === 0) {
      const initialTotalPrice = parsePrice(
        product.initialTotalPrice || product.price || 0
      );
      setCalculatedTotalPrice(initialTotalPrice);
      return;
    }

    // Calculate price based on current selections
    const calculatedTotal = calculateTotalPrice();
    setCalculatedTotalPrice(calculatedTotal);
  }, [isOpen, product, formData, formFields, calculateTotalPrice]);

  const handleInputChange = (fieldLabel, value) => {
    setFormData((prev) => ({
      ...prev,
      [fieldLabel]: value,
    }));
  };

  const handleCheckboxChange = (fieldLabel, optionLabel, checked) => {
    setFormData((prev) => {
      const currentValues = prev[fieldLabel] || [];
      if (checked) {
        return {
          ...prev,
          [fieldLabel]: [...currentValues, optionLabel],
        };
      } else {
        return {
          ...prev,
          [fieldLabel]: currentValues.filter((item) => item !== optionLabel),
        };
      }
    });
  };

  const handleOtherTextChange = (fieldLabel, value) => {
    setFormData((prev) => ({
      ...prev,
      [`${fieldLabel}_other_text`]: value,
    }));
  };

  const handleOtherCheckboxChange = (fieldLabel, checked) => {
    setFormData((prev) => ({
      ...prev,
      [`${fieldLabel}_other`]: checked,
    }));
  };

  const handleImageUpload = (fieldLabel, file) => {
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFormData((prev) => ({
          ...prev,
          [fieldLabel]: e.target.result,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const validateForm = () => {
    for (const field of formFields) {
      if (field.required) {
        const value = formData[field.label];
        if (!value || (Array.isArray(value) && value.length === 0)) {
          setError(`يرجى ملء الحقل المطلوب: ${field.label}`);
          return false;
        }
      }
    }
    return true;
  };

  const handleContinuePayment = () => {
    setShowForm(true);
  };

  // Helper function to save form data to localStorage
  const saveFormDataToLocalStorage = useCallback(() => {
    if (!product?.id || !formData || Object.keys(formData).length === 0) return;

    const storageKey = `hajj_booking_form_${product.id}`;
    try {
      // Only save if formData has some values (not completely empty)
      const hasData = Object.keys(formData).some((key) => {
        const value = formData[key];
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === "string") return value.trim() !== "";
        return value !== null && value !== undefined;
      });

      if (hasData) {
        // Remove image data from saved form (too large for localStorage)
        const formDataToSave = { ...formData };
        formFields.forEach((field) => {
          if (field.type === "image") {
            delete formDataToSave[field.label];
          }
        });

        localStorage.setItem(storageKey, JSON.stringify(formDataToSave));
      }
    } catch (error) {
      console.error("❌ Error saving form data to localStorage:", error);
    }
  }, [formData, formFields, product?.id]);

  // Save form data when modal closes
  useEffect(() => {
    if (!isOpen && formData && Object.keys(formData).length > 0) {
      saveFormDataToLocalStorage();
    }
  }, [isOpen, formData, saveFormDataToLocalStorage]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      // Extract images from form data safely
      const hajjImages = {};
      if (formFields && Array.isArray(formFields)) {
        formFields.forEach((field) => {
          if (
            field &&
            field.type === "image" &&
            field.label &&
            formData[field.label]
          ) {
            try {
              hajjImages[field.label] = formData[field.label];
            } catch (imgError) {
              console.error("Error processing image field:", imgError);
            }
          }
        });
      }

      // Prepare selected options from form fields (for price calculation display)
      const selectedOptions = [];

      // Add options from formFields
      formFields.forEach((field) => {
        if (field.type === "radio" || field.type === "select") {
          const selectedValue = formData[field.label];
          if (selectedValue && field.options?.length) {
            const selectedOption = field.options.find(
              (opt) => opt.label === selectedValue
            );
            if (selectedOption && selectedOption.extra) {
              selectedOptions.push({
                name: field.label,
                label: selectedOption.label,
                value: selectedOption.label,
                price: Number(selectedOption.extra) || 0,
              });
            }
          }
        }
        if (field.type === "checkbox" && field.options?.length) {
          const selectedValues = formData[field.label] || [];
          selectedValues.forEach((selectedLabel) => {
            const option = field.options.find(
              (opt) => opt.label === selectedLabel
            );
            if (option && option.extra) {
              selectedOptions.push({
                name: field.label,
                label: option.label,
                value: option.label,
                price: Number(option.extra) || 0,
              });
            }
          });
        }
      });

      // Prepare cart item
      const cartItem = {
        id: product.id,
        cartItemId: `trip-${product.id}-${Date.now()}`,
        name: product.name,
        price: calculatedTotalPrice || product.price || 0,
        basePrice: product.basePrice || product.price || 0,
        quantity: 1,
        image: product.image || "https://via.placeholder.com/300x200",
        description: product.description,
        productType: "trip",
        selectedOptions: selectedOptions,
        hajjCategory: category,
        containerType: product.containerType || category,
        isHajjProduct: true,
        // Store form data for checkout
        hajjFormData: formData || {},
        hajjImages: hajjImages,
        // Store original product data
        productData: {
          id: product.id,
          name: product.name,
          description: product.description,
          image: product.image,
          category: category,
          customFields: product.customFields || [],
        },
      };

      // Add to cart
      addToCart(cartItem);

      // Clear saved form data from localStorage after successful submission
      const storageKey = `hajj_booking_form_${product.id}`;
      try {
        localStorage.removeItem(storageKey);
      } catch (error) {
        console.error("❌ Error clearing form data from localStorage:", error);
      }

      // Close modal
      if (onClose && typeof onClose === "function") {
        onClose();
      }

      // Navigate to cart page
      if (navigate && typeof navigate === "function") {
        navigate("/cart");
      } else {
        throw new Error("Navigation function is not available");
      }
    } catch (error) {
      console.error("Error in handleSubmit:", error);
      setError(
        error.message ||
          "حدث خطأ في إضافة المنتج إلى السلة. يرجى المحاولة مرة أخرى."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field) => {
    const value = formData[field.label] || "";

    switch (field.type) {
      case "text":
      case "tel":
      case "email":
        return (
          <input
            type={field.type}
            value={value}
            onChange={(e) => handleInputChange(field.label, e.target.value)}
            placeholder={field.placeholder || ""}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          />
        );

      case "date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleInputChange(field.label, e.target.value)}
            min={new Date().toISOString().split("T")[0]}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          />
        );

      case "textarea":
        return (
          <textarea
            value={value}
            onChange={(e) => handleInputChange(field.label, e.target.value)}
            placeholder={field.placeholder || ""}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent h-24"
            required={field.required}
          />
        );

      case "image":
        return (
          <ImageUploader
            images={value ? [{ url: value }] : []}
            onUpload={(e) => handleImageUpload(field.label, e.target.files[0])}
            onRemove={() => handleInputChange(field.label, "")}
            onReorder={() => {}}
            uploading={false}
            multiple={false}
            label={field.placeholder || "اضغط أو اسحب الصورة هنا للرفع"}
            accept="image/*"
          />
        );

      case "radio":
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label
                key={index}
                onClick={(e) => {
                  // Allow deselection by clicking the label again
                  if (value === option.label) {
                    e.preventDefault();
                    handleInputChange(field.label, "");
                  }
                }}
                className="flex items-center gap-3 p-3 bg-gray-100 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors"
              >
                <input
                  type="radio"
                  name={field.label}
                  value={option.label}
                  checked={value === option.label}
                  onChange={(e) => {
                    // If clicking the same option, deselect it
                    if (value === option.label) {
                      handleInputChange(field.label, "");
                    } else {
                      handleInputChange(field.label, e.target.value);
                    }
                  }}
                  className="w-4 h-4 text-[hsl(173,100%,25%)]"
                  required={field.required}
                />
                <span className="flex-1 text-[hsl(173,100%,25%)]">
                  {option.label}
                </span>
                {option.extra > 0 && (
                  <span className="text-sm text-[hsl(173,100%,25%)]">
                    +{option.extra} ر.س
                  </span>
                )}
              </label>
            ))}
          </div>
        );

      case "select":
        return (
          <select
            value={value}
            onChange={(e) => handleInputChange(field.label, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          >
            <option value="">اختر...</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option.label}>
                {option.label} {option.extra > 0 && `(+${option.extra} ر.س)`}
              </option>
            ))}
          </select>
        );

      case "checkbox":
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label
                key={index}
                className="flex items-center gap-3 p-3 bg-gray-100 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={(value || []).includes(option.label)}
                  onChange={(e) =>
                    handleCheckboxChange(
                      field.label,
                      option.label,
                      e.target.checked
                    )
                  }
                  className="w-4 h-4 text-[hsl(173,100%,25%)]"
                />
                <span className="flex-1 text-[hsl(173,100%,25%)]">
                  {option.label}
                </span>
                {option.extra > 0 && (
                  <span className="text-sm text-[hsl(173,100%,25%)]">
                    +{option.extra} ر.س
                  </span>
                )}
              </label>
            ))}
            {field.hasOtherOption && (
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 bg-gray-100 rounded-lg hover:bg-gray-200 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={formData[`${field.label}_other`] || false}
                    onChange={(e) =>
                      handleOtherCheckboxChange(field.label, e.target.checked)
                    }
                    className="w-4 h-4 text-[hsl(173,100%,25%)]"
                  />
                  <span className="flex-1 text-[hsl(173,100%,25%)]">أخرى:</span>
                </label>
                {formData[`${field.label}_other`] && (
                  <input
                    type="text"
                    value={formData[`${field.label}_other_text`] || ""}
                    onChange={(e) =>
                      handleOtherTextChange(field.label, e.target.value)
                    }
                    placeholder="اكتب هنا..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                )}
              </div>
            )}
          </div>
        );

      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => handleInputChange(field.label, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          />
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
              حجز الباقة:{" "}
              {category === "hajj_domestic" ? "حج الداخل" : "حج الخارج"}
            </h2>
            <button
              onClick={() => {
                saveFormDataToLocalStorage();
                onClose();
              }}
              className="text-gray-500 hover:text-red-600 text-2xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-50 transition-colors"
            >
              ×
            </button>
          </div>

          {/* Product Info */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-lg text-[hsl(173,100%,25%)] mb-2">
              {product.name}
            </h3>
            <p className="text-gray-600 mb-2">{product.description}</p>

            {/* Price breakdown */}
            <div className="space-y-2">
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-800">
                    المجموع الحالي:
                  </span>
                  <span className="text-xl font-bold text-[hsl(45,85%,60%)]">
                    {calculatedTotalPrice > 0
                      ? calculatedTotalPrice
                      : parsePrice(
                          product.basePrice || product.price || 0
                        )}{" "}
                    ر.س
                  </span>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg border border-red-200">
              {error}
            </div>
          )}

          {!showForm ? (
            // Confirmation View
            <div className="space-y-6">
              <div className="text-center py-4">
                <p className="text-gray-600">
                  هل تريد المتابعة مع حجز هذه الباقة؟
                </p>
              </div>

              <div className="flex gap-4 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    saveFormDataToLocalStorage();
                    onClose();
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleContinuePayment}
                  className="flex-1 px-6 py-3 cursor-pointer bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,30%)] transition-colors"
                >
                  متابعة الدفع
                </button>
              </div>
            </div>
          ) : (
            // Form View
            <>
              {loading ? (
                <div className="text-center py-8">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
                  <p className="mt-2 text-[hsl(173,100%,25%)]">
                    جاري تحميل النموذج...
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {formFields.map((field, index) => (
                    <div key={index}>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        {field.label}
                        {field.required && (
                          <span className="text-red-500 mr-1">*</span>
                        )}
                      </label>
                      {renderField(field)}
                    </div>
                  ))}

                  {/* Total Price Section */}
                  <div className="mt-8 pt-6 border-t border-gray-200">
                    <div className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,35%)] rounded-lg p-4 text-white">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-semibold">
                          المجموع الكلي:
                        </span>
                        <span className="text-2xl font-bold">
                          {calculatedTotalPrice > 0
                            ? calculatedTotalPrice
                            : parsePrice(
                                product.initialTotalPrice || product.price || 0
                              )}{" "}
                          ر.س
                        </span>
                      </div>
                      {(() => {
                        // Only show discount info if admin has enabled discount
                        if (product.hasDiscount && product.discountValue) {
                          const basePrice =
                            parsePrice(product.basePrice) ||
                            parsePrice(product.price);
                          const currentTotal =
                            calculatedTotalPrice ||
                            parsePrice(product.basePrice) ||
                            parsePrice(product.price);
                          // Show base price only if there's actually a discount applied
                          if (currentTotal < basePrice) {
                            return (
                              <div className="mt-2 text-sm text-white/80">
                                <span className="line-through mr-2">
                                  {basePrice} ر.س
                                </span>
                                <span>السعر الأساسي</span>
                              </div>
                            );
                          }
                        }
                        return null;
                      })()}
                    </div>
                  </div>

                  <div className="flex gap-4 pt-6">
                    <button
                      type="button"
                      onClick={() => {
                        saveFormDataToLocalStorage();
                        onClose();
                      }}
                      className="flex-1 px-6 py-3 cursor-pointer border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 px-6 py-3 cursor-pointer bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,30%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? "جاري الإضافة..." : "اضف الي السلة"}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default HajjBookingModal;
