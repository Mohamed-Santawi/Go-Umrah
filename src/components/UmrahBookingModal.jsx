import React, { useState, useEffect, useCallback, useRef } from "react";
import { getFormFields } from "../services/formFieldsApi";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import ImageUploader from "./ImageUploader";

const UmrahBookingModal = ({ isOpen, onClose, product, category }) => {
  const { addToCart } = useCart();
  const [formData, setFormData] = useState({});
  const [formFields, setFormFields] = useState([]);
  const [customFieldsData, setCustomFieldsData] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [calculatedTotalPrice, setCalculatedTotalPrice] = useState(0);
  const hasLoadedRef = useRef(false);
  const lastCategoryRef = useRef(null);
  const [countryCodes] = useState([
    { code: "+966", country: "السعودية", flag: "🇸🇦" },
    { code: "+20", country: "مصر", flag: "🇪🇬" },
    { code: "+971", country: "الإمارات", flag: "🇦🇪" },
    { code: "+965", country: "الكويت", flag: "🇰🇼" },
    { code: "+974", country: "قطر", flag: "🇶🇦" },
    { code: "+973", country: "البحرين", flag: "🇧🇭" },
    { code: "+968", country: "عمان", flag: "🇴🇲" },
    { code: "+962", country: "الأردن", flag: "🇯🇴" },
    { code: "+961", country: "لبنان", flag: "🇱🇧" },
    { code: "+963", country: "سوريا", flag: "🇸🇾" },
    { code: "+964", country: "العراق", flag: "🇮🇶" },
    { code: "+212", country: "المغرب", flag: "🇲🇦" },
    { code: "+213", country: "الجزائر", flag: "🇩🇿" },
    { code: "+216", country: "تونس", flag: "🇹🇳" },
    { code: "+218", country: "ليبيا", flag: "🇱🇾" },
    { code: "+249", country: "السودان", flag: "🇸🇩" },
    { code: "+967", country: "اليمن", flag: "🇾🇪" },
    { code: "other", country: "أخرى", flag: "🌍" },
  ]);
  const navigate = useNavigate();

  const loadFormFields = useCallback(async () => {
    setLoading(true);
    try {
      // Map category to correct form key
      let formKey;
      if (category === "domestic") {
        formKey = "trip-domestic";
      } else if (category === "international") {
        formKey = "trip-international";
      } else {
        formKey = `trip-${category}`;
      }

      const fields = await getFormFields(formKey);

      // Filter out "اسم المعتمر" and "رقم الجوال" for domestic and international, or use fallback if empty
      let filteredFields = fields || [];

      // If no fields were loaded (due to permission error or missing data), use fallback
      if (filteredFields.length === 0) {
        // Fallback form fields when API fails or returns empty
        filteredFields = [
          { label: "اسم المعتمر", type: "text", required: true, options: [] },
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

      // No filtering - show all fields configured by admin

      setFormFields(filteredFields);

      // Initialize form data with empty values
      const initialData = {};
      filteredFields.forEach((field) => {
        if (field.type === "checkbox") {
          initialData[field.label] = [];
        } else {
          initialData[field.label] = "";
        }
        // Initialize country code for phone fields
        if (field.type === "tel") {
          initialData[`${field.label}_countryCode`] = "+966";
        }
      });
      setFormData(initialData);

      // Initialize custom fields data
      const initialCustomData = {};
      if (product.customFields && product.customFields.length > 0) {
        product.customFields.forEach((field) => {
          if (field.type === "checkbox") {
            initialCustomData[field.label] = [];
          } else {
            initialCustomData[field.label] = "";
          }
          // Initialize country code for phone fields
          if (field.type === "tel") {
            initialCustomData[`${field.label}_countryCode`] = "+966";
          }
        });
      }
      setCustomFieldsData(initialCustomData);

      // Initialize calculated price with base product price
      if (product) {
        setCalculatedTotalPrice(Number(product.price) || 0);
      }
    } catch (err) {
      console.error("Error loading form fields:", err);
      setError("حدث خطأ في تحميل نموذج الحجز");
    } finally {
      setLoading(false);
    }
  }, [category, product]);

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

  // Calculate total price including option extras
  const calculateTotalPrice = useCallback(() => {
    if (!product) return 0;

    let basePrice = Number(product.price) || 0;

    // Calculate price from formFields (main form fields)
    formFields.forEach((field) => {
      if (field.type === "radio" || field.type === "select") {
        const selectedValue = formData[field.label];
        if (selectedValue && field.options?.length) {
          const selectedOption = field.options.find(
            (opt) => opt.label === selectedValue
          );
          if (selectedOption && selectedOption.extra) {
            basePrice += Number(selectedOption.extra) || 0;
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
            basePrice += Number(option.extra) || 0;
          }
        });
      }
    });

    // Calculate price from customFields (product custom fields)
    if (product.customFields && product.customFields.length > 0) {
      product.customFields.forEach((field) => {
        if (field.type === "radio" || field.type === "select") {
          const selectedValue = customFieldsData[field.label];
          if (selectedValue && field.options?.length) {
            const selectedOption = field.options.find(
              (opt) => opt.label === selectedValue
            );
            if (selectedOption && selectedOption.extra) {
              basePrice += Number(selectedOption.extra) || 0;
            }
          }
        }

        if (field.type === "checkbox" && field.options?.length) {
          const selectedValues = customFieldsData[field.label] || [];
          selectedValues.forEach((selectedLabel) => {
            const option = field.options.find(
              (opt) => opt.label === selectedLabel
            );
            if (option && option.extra) {
              basePrice += Number(option.extra) || 0;
            }
          });
        }
      });
    }

    return basePrice;
  }, [product, formFields, formData, customFieldsData]);

  // Recalculate price when formData, customFieldsData, or formFields change
  useEffect(() => {
    if (product) {
      const total = calculateTotalPrice();
      setCalculatedTotalPrice(total);
    }
  }, [product, formData, customFieldsData, formFields, calculateTotalPrice]);

  const handleInputChange = (fieldLabel, value) => {
    // Format phone number as user types
    if (fieldLabel.includes("جوال") || fieldLabel.includes("هاتف")) {
      // Remove any non-digit characters for phone number input
      const digitsOnly = value.replace(/\D/g, "");

      // Limit phone number to reasonable length (15 digits max)
      const limitedDigits = digitsOnly.slice(0, 15);

      setFormData((prev) => ({
        ...prev,
        [fieldLabel]: limitedDigits,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [fieldLabel]: value,
      }));
    }
  };

  const handleCustomFieldChange = (fieldLabel, value) => {
    // Format phone number as user types
    if (fieldLabel.includes("جوال") || fieldLabel.includes("هاتف")) {
      // Remove any non-digit characters for phone number input
      const digitsOnly = value.replace(/\D/g, "");

      // Limit phone number to reasonable length (15 digits max)
      const limitedDigits = digitsOnly.slice(0, 15);

      setCustomFieldsData((prev) => ({
        ...prev,
        [fieldLabel]: limitedDigits,
      }));
    } else {
      setCustomFieldsData((prev) => ({
        ...prev,
        [fieldLabel]: value,
      }));
    }
  };

  const handleCountryCodeChange = (fieldLabel, countryCode) => {
    setFormData((prev) => ({
      ...prev,
      [`${fieldLabel}_countryCode`]: countryCode,
    }));
  };

  const handleCustomCountryCodeChange = (fieldLabel, countryCode) => {
    setCustomFieldsData((prev) => ({
      ...prev,
      [`${fieldLabel}_countryCode`]: countryCode,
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
    // Validate main form fields
    for (const field of formFields) {
      if (field.required) {
        const value = formData[field.label];
        if (!value || (Array.isArray(value) && value.length === 0)) {
          setError(`يرجى ملء الحقل المطلوب: ${field.label}`);
          return false;
        }
      }

      // Date validation - check if date is in the past
      if (field.type === "date" && formData[field.label]) {
        const selectedDate = new Date(formData[field.label]);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison

        if (selectedDate < today) {
          setError(`لا يمكن اختيار تاريخ في الماضي: ${field.label}`);
          return false;
        }
      }

      // Phone number validation
      if (field.type === "tel" && formData[field.label]) {
        const phoneNumber = formData[field.label];
        const countryCode = formData[`${field.label}_countryCode`];
        const customCountryCode = formData[`${field.label}_customCountryCode`];

        // Basic validation - phone number should be at least 7 digits
        if (phoneNumber.length < 7) {
          setError(
            `رقم الجوال يجب أن يحتوي على 7 أرقام على الأقل: ${field.label}`
          );
          return false;
        }

        // If "other" country is selected, validate custom country code
        if (countryCode === "other") {
          if (!customCountryCode || !customCountryCode.startsWith("+")) {
            setError(
              `يجب إدخال رمز الدولة بصيغة صحيحة (مثل: +1, +44): ${field.label}`
            );
            return false;
          }
        }

        // If country code is selected, validate the format
        if (countryCode && countryCode !== "other") {
          // For Saudi numbers with +966, validate Saudi format
          if (countryCode === "+966") {
            const saudiPattern = /^(05|06|07)[0-9]{8}$/;
            if (!saudiPattern.test(phoneNumber)) {
              setError(
                `رقم الجوال السعودي يجب أن يبدأ بـ 05 أو 06 أو 07 ويحتوي على 10 أرقام: ${field.label}`
              );
              return false;
            }
          }
        }
      }
    }

    // Validate custom fields
    if (product.customFields && product.customFields.length > 0) {
      for (const field of product.customFields) {
        if (field.required) {
          const value = customFieldsData[field.label];
          if (!value || (Array.isArray(value) && value.length === 0)) {
            setError(`يرجى ملء الحقل المطلوب: ${field.label}`);
            return false;
          }
        }

        // Date validation for custom fields
        if (field.type === "date" && customFieldsData[field.label]) {
          const selectedDate = new Date(customFieldsData[field.label]);
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          if (selectedDate < today) {
            setError(`لا يمكن اختيار تاريخ في الماضي: ${field.label}`);
            return false;
          }
        }

        // Phone number validation for custom fields
        if (field.type === "tel" && customFieldsData[field.label]) {
          const phoneNumber = customFieldsData[field.label];
          const countryCode = customFieldsData[`${field.label}_countryCode`];
          const customCountryCode =
            customFieldsData[`${field.label}_customCountryCode`];

          // Basic validation - phone number should be at least 7 digits
          if (phoneNumber.length < 7) {
            setError(
              `رقم الجوال يجب أن يحتوي على 7 أرقام على الأقل: ${field.label}`
            );
            return false;
          }

          // If "other" country is selected, validate custom country code
          if (countryCode === "other") {
            if (!customCountryCode || !customCountryCode.startsWith("+")) {
              setError(
                `يجب إدخال رمز الدولة بصيغة صحيحة (مثل: +1, +44): ${field.label}`
              );
              return false;
            }
          }

          // If country code is selected, validate the format
          if (countryCode && countryCode !== "other") {
            // For Saudi numbers with +966, validate Saudi format
            if (countryCode === "+966") {
              const saudiPattern = /^(05|06|07)[0-9]{8}$/;
              if (!saudiPattern.test(phoneNumber)) {
                setError(
                  `رقم الجوال السعودي يجب أن يبدأ بـ 05 أو 06 أو 07 ويحتوي على 10 أرقام: ${field.label}`
                );
                return false;
              }
            }
          }
        }
      }
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      // Validate required data
      if (!product || !product.id) {
        throw new Error("Product data is missing");
      }

      // Extract images from form data safely
      const tripImages = {};
      if (formFields && Array.isArray(formFields)) {
        formFields.forEach((field) => {
          if (
            field &&
            field.type === "image" &&
            field.label &&
            formData[field.label]
          ) {
            try {
              tripImages[field.label] = formData[field.label];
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

      // Add options from customFields
      if (product.customFields && product.customFields.length > 0) {
        product.customFields.forEach((field) => {
          if (field.type === "radio" || field.type === "select") {
            const selectedValue = customFieldsData[field.label];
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
            const selectedValues = customFieldsData[field.label] || [];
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
      }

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
        tripCategory: category || "international",
        containerType: product.containerType || category || "international",
        isUmrahProduct: true,
        // Store form data for checkout
        tripFormData: formData || {},
        tripImages: tripImages,
        customFieldsData: customFieldsData || {},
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

  const renderCustomField = (field) => {
    const value = customFieldsData[field.label] || "";

    switch (field.type) {
      case "text":
      case "email":
      case "number":
        return (
          <input
            type={field.type}
            value={value}
            onChange={(e) =>
              handleCustomFieldChange(field.label, e.target.value)
            }
            placeholder={field.placeholder || ""}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          />
        );
      case "tel": {
        const selectedCountryCode =
          customFieldsData[`${field.label}_countryCode`] || "+966";
        const isOtherCountry = selectedCountryCode === "other";

        return (
          <div className="space-y-2">
            <div className="flex gap-2">
              <select
                value={selectedCountryCode}
                onChange={(e) =>
                  handleCustomCountryCodeChange(field.label, e.target.value)
                }
                className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent bg-white min-w-[120px]"
              >
                {countryCodes.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag}{" "}
                    {country.code === "other" ? country.country : country.code}
                  </option>
                ))}
              </select>
              {isOtherCountry ? (
                <input
                  type="text"
                  value={
                    customFieldsData[`${field.label}_customCountryCode`] || ""
                  }
                  onChange={(e) =>
                    handleCustomFieldChange(
                      `${field.label}_customCountryCode`,
                      e.target.value
                    )
                  }
                  placeholder="+123"
                  maxLength={6}
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent bg-white min-w-[100px]"
                />
              ) : null}
              <input
                type="tel"
                value={value}
                onChange={(e) =>
                  handleCustomFieldChange(field.label, e.target.value)
                }
                placeholder={
                  field.placeholder ||
                  (selectedCountryCode === "+966" ? "05xxxxxxxx" : "رقم الجوال")
                }
                maxLength={15}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                required={field.required}
              />
            </div>
            {isOtherCountry && (
              <p className="text-xs text-gray-500">
                أدخل رمز الدولة (مثل: +1, +44, +33) ثم رقم الجوال
              </p>
            )}
          </div>
        );
      }
      case "date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) =>
              handleCustomFieldChange(field.label, e.target.value)
            }
            min={new Date().toISOString().split("T")[0]}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          />
        );
      case "textarea":
        return (
          <textarea
            value={value}
            onChange={(e) =>
              handleCustomFieldChange(field.label, e.target.value)
            }
            placeholder={field.placeholder || ""}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent h-24"
            required={field.required}
          />
        );
      case "image":
        return (
          <ImageUploader
            images={value ? [{ url: value }] : []}
            onUpload={(e) => {
              if (e.target.files[0]) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  handleCustomFieldChange(field.label, event.target.result);
                };
                reader.readAsDataURL(e.target.files[0]);
              }
            }}
            onRemove={() => handleCustomFieldChange(field.label, "")}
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
                    handleCustomFieldChange(field.label, "");
                  }
                }}
                className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                <input
                  type="radio"
                  name={field.label}
                  value={option.label}
                  checked={value === option.label}
                  onChange={(e) => {
                    // If clicking the same option, deselect it
                    if (value === option.label) {
                      handleCustomFieldChange(field.label, "");
                    } else {
                      handleCustomFieldChange(field.label, e.target.value);
                    }
                  }}
                  className="w-4 h-4 text-[hsl(173,100%,25%)]"
                  required={field.required}
                />
                <span className="flex-1">{option.label}</span>
                {option.extra > 0 && (
                  <span className="text-sm text-gray-500">
                    +{option.extra} ر.س
                  </span>
                )}
              </label>
            ))}
          </div>
        );
      case "select":
        return (
          <div className="space-y-2">
            <select
              value={value}
              onChange={(e) =>
                handleCustomFieldChange(field.label, e.target.value)
              }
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
            {/* Show custom input if "أخرى" is selected and hasOtherOption is true */}
            {field.hasOtherOption && value === "أخرى" && (
              <input
                type="text"
                value={formData[`${field.label}_other`] || ""}
                onChange={(e) =>
                  handleInputChange(`${field.label}_other`, e.target.value)
                }
                placeholder="يرجى تحديد الوجهة"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                required
              />
            )}
          </div>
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
                  onChange={(e) => {
                    const currentValues = customFieldsData[field.label] || [];
                    if (e.target.checked) {
                      handleCustomFieldChange(field.label, [
                        ...currentValues,
                        option.label,
                      ]);
                    } else {
                      handleCustomFieldChange(
                        field.label,
                        currentValues.filter((item) => item !== option.label)
                      );
                    }
                  }}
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
          </div>
        );
      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) =>
              handleCustomFieldChange(field.label, e.target.value)
            }
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
            required={field.required}
          />
        );
    }
  };

  const renderField = (field) => {
    const value = formData[field.label] || "";

    switch (field.type) {
      case "text":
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
      case "tel": {
        const selectedCountryCode =
          formData[`${field.label}_countryCode`] || "+966";
        const isOtherCountry = selectedCountryCode === "other";

        return (
          <div className="space-y-2">
            <div className="flex gap-2">
              <select
                value={selectedCountryCode}
                onChange={(e) =>
                  handleCountryCodeChange(field.label, e.target.value)
                }
                className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent bg-white min-w-[120px]"
              >
                {countryCodes.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.flag}{" "}
                    {country.code === "other" ? country.country : country.code}
                  </option>
                ))}
              </select>
              {isOtherCountry ? (
                <input
                  type="text"
                  value={formData[`${field.label}_customCountryCode`] || ""}
                  onChange={(e) =>
                    handleInputChange(
                      `${field.label}_customCountryCode`,
                      e.target.value
                    )
                  }
                  placeholder="+123"
                  maxLength={6}
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent bg-white min-w-[100px]"
                />
              ) : null}
              <input
                type="tel"
                value={value}
                onChange={(e) => handleInputChange(field.label, e.target.value)}
                placeholder={
                  field.placeholder ||
                  (selectedCountryCode === "+966" ? "05xxxxxxxx" : "رقم الجوال")
                }
                maxLength={15}
                className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                required={field.required}
              />
            </div>
            {isOtherCountry && (
              <p className="text-xs text-gray-500">
                أدخل رمز الدولة (مثل: +1, +44, +33) ثم رقم الجوال
              </p>
            )}
          </div>
        );
      }

      case "date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => handleInputChange(field.label, e.target.value)}
            min={new Date().toISOString().split("T")[0]} // Set minimum date to today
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

      case "select": {
        const hasOther = field.options?.some(
          (opt) =>
            opt.label.toLowerCase().includes("أخرى") ||
            opt.label.toLowerCase().includes("اخرى") ||
            opt.label.toLowerCase().includes("other")
        );
        const isOtherSelected =
          value &&
          (value.toLowerCase().includes("أخرى") ||
            value.toLowerCase().includes("اخرى") ||
            value.toLowerCase().includes("other"));

        return (
          <div className="space-y-2">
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
            {hasOther && isOtherSelected && (
              <input
                type="text"
                value={formData[`${field.label}_other_text`] || ""}
                onChange={(e) =>
                  handleInputChange(`${field.label}_other_text`, e.target.value)
                }
                placeholder="يرجى تحديد الوجهة"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                required={field.required}
              />
            )}
          </div>
        );
      }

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
              {category === "domestic" ? "عمرة الداخل" : "عمرة الخارج"}
            </h2>
            <button
              onClick={onClose}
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
            <div className="space-y-1">
              {calculatedTotalPrice !== Number(product.price) ? (
                <>
                  <p className="text-lg text-gray-500 line-through">
                    {product.price} ر.س
                  </p>
                  <p className="text-xl font-bold text-[hsl(45,85%,60%)]">
                    {calculatedTotalPrice} ر.س
                  </p>
                </>
              ) : (
                <p className="text-xl font-bold text-[hsl(45,85%,60%)]">
                  {calculatedTotalPrice || product.price} ر.س
                </p>
              )}
            </div>
            {product.selectedOptions && product.selectedOptions.length > 0 && (
              <div className="mt-2">
                <p className="text-sm text-gray-600 mb-1">الخيارات المختارة:</p>
                <div className="space-y-1">
                  {product.selectedOptions.map((option, index) => (
                    <div key={index} className="text-sm text-gray-700">
                      {option.label}: +{option.price} ر.س
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg border border-red-200">
              {error}
            </div>
          )}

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

              {/* Custom Fields Section */}
              {(() => {
                // Filter valid custom fields (must have label and type, and be properly configured)
                const validCustomFields =
                  product.customFields && Array.isArray(product.customFields)
                    ? product.customFields.filter((field) => {
                        // Must be a valid object
                        if (!field || typeof field !== "object") return false;

                        // Must have a label (non-empty string)
                        if (
                          !field.label ||
                          typeof field.label !== "string" ||
                          field.label.trim() === ""
                        ) {
                          return false;
                        }

                        // Must have a type (non-empty string)
                        if (
                          !field.type ||
                          typeof field.type !== "string" ||
                          field.type.trim() === ""
                        ) {
                          return false;
                        }

                        return true;
                      })
                    : [];

                // Only show section if there are valid custom fields
                return validCustomFields.length > 0 ? (
                  <div className="mt-8 pt-6 border-t border-gray-200">
                    <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-4">
                      معلومات إضافية
                    </h3>
                    <div className="space-y-4">
                      {validCustomFields.map((field, index) => (
                        <div key={field.id || index}>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            {field.label}
                            {field.required && (
                              <span className="text-red-500 mr-1">*</span>
                            )}
                          </label>
                          {renderCustomField(field)}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null;
              })()}

              {/* Total Price Section */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,35%)] rounded-lg p-4 text-white">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold">
                      المجموع الكلي:
                    </span>
                    <span className="text-2xl font-bold">
                      {calculatedTotalPrice || product.price} ر.س
                    </span>
                  </div>
                  {(() => {
                    // Only show discount info if admin has enabled discount
                    if (product.hasDiscount && product.discountValue) {
                      const basePrice = Number(
                        product.basePrice || product.price
                      );
                      const currentTotal =
                        calculatedTotalPrice || Number(product.price);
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
                  onClick={onClose}
                  className="flex-1 px-6 py-3 cursor-pointer border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-6 cursor-pointer py-3 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,30%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "جاري الإضافة..." : "اضف الي السلة"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default UmrahBookingModal;
