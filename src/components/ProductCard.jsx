import React from "react";
import { FaStar, FaStarHalfAlt, FaRegStar } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useCurrency } from "../context/CurrencyContext";

// Helper function to format date in Arabic numerals (Gregorian calendar)
const formatDateArabic = (dateString) => {
  try {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    // Convert to Arabic numerals
    const arabicNumerals = {
      0: "٠",
      1: "١",
      2: "٢",
      3: "٣",
      4: "٤",
      5: "٥",
      6: "٦",
      7: "٧",
      8: "٨",
      9: "٩",
    };

    const formatNumber = (num) => {
      return num
        .toString()
        .split("")
        .map((digit) => arabicNumerals[digit] || digit)
        .join("");
    };

    return `${formatNumber(day)}-${formatNumber(month)}-${formatNumber(year)}`;
  } catch {
    return dateString;
  }
};

const ProductCard = ({
  id,
  image,
  title,
  description,
  shortDescription,
  price,
  originalPrice,
  salePrice,
  rating,
  badge,
  features = [],
  customFields = [],
  cardSections = [],
  cardPrice,
  cardButton,
  cardButtonText,
  containerType: _containerType = "international", // "international" or "domestic"
  category, // Add category prop to determine navigation
  hasDiscount, // New prop for discount
  discountType, // "percentage" or "amount"
  discountValue, // Discount value
  onClick, // Optional onClick handler for store products
  isStoreProduct = false, // Flag to indicate if this is a store product
  productFilters = [], // Product filters configuration
  product = {}, // Full product object to access filter values
}) => {
  const { convertPrice, getCurrencySymbol } = useCurrency();

  // Debug log for discount props
  if (isStoreProduct) {
    console.log(`ProductCard [${title}]:`, {
      hasDiscount,
      discountType,
      discountValue,
      price,
      salePrice,
      badge,
      badgeType,
      originalPrice
    });
  }
  const [totalPrice, setTotalPrice] = React.useState(Number(price) || 0);

  // Parse option price, removing any non-numeric characters
  const parseOptionPrice = (value) => {
    if (!value) return 0;
    // Remove all non-numeric characters except decimal point
    const numStr = value.toString().replace(/[^\d.-]/g, "");
    const parsed = parseFloat(numStr);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Update total price when price changes
  React.useEffect(() => {
    // Use current price (which might already be discounted if originalPrice exists)
    let basePrice = parseOptionPrice(price);

    // Apply discount code if enabled (applies to current price, even if already discounted)
    if (hasDiscount && discountValue !== undefined && discountValue !== null && discountValue !== "") {
      const discountVal = parseOptionPrice(discountValue);
      if (!isNaN(discountVal) && discountVal > 0) {
        if (discountType === "percentage") {
          // Percentage discount - apply to current price
          basePrice = Math.round((basePrice * (100 - discountVal)) / 100);
        } else if (discountType === "amount") {
          // Fixed amount discount - apply to current price
          basePrice = Math.max(0, basePrice - discountVal);
        }
      }
    } else if (salePrice && salePrice !== price) {
      // Fallback to salePrice if discount is not set
      basePrice = parseOptionPrice(salePrice);
    } else if (badge && !hasDiscount) {
      // Try to extract a percentage from the badge string (e.g., 'خصم 10%')
      // Only if discount code is not active
      const match = badge.match(/(\d+)%/);
      if (match && price) {
        const percent = parseFloat(match[1]);
        if (!isNaN(percent)) {
          basePrice = Math.round(
            (parseOptionPrice(price) * (100 - percent)) / 100
          );
        }
      }
    }

    setTotalPrice(basePrice);
  }, [price, salePrice, badge, hasDiscount, discountType, discountValue, originalPrice]);

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(<FaStar key={i} className="text-yellow-400" />);
      } else if (i === fullStars && hasHalfStar) {
        stars.push(<FaStarHalfAlt key={i} className="text-yellow-400" />);
      } else {
        stars.push(<FaRegStar key={i} className="text-yellow-400" />);
      }
    }

    return stars;
  };

  // Badge style is now uniform for all badges
  const getBadgeStyle = () => {
    return "bg-[hsl(173,100%,25%)] text-white";
  };

  // Calculate discount if applicable - product-level discounts first, then discount code on top
  // If product has originalPrice, that's the true original, and price is already discounted
  // If no originalPrice, then price is the base price
  const trueOriginalPrice = originalPrice ? parseOptionPrice(originalPrice) : parseOptionPrice(price);
  const basePrice = parseOptionPrice(price); // This might already be discounted if originalPrice exists

  let displayPrice = basePrice;
  let displayOriginalPrice = trueOriginalPrice;
  let showDiscount = false;

  // Step 1: Apply product-level discounts first (salePrice, badge, originalPrice)
  if (salePrice && salePrice !== price) {
    // Product has a sale price
    displayOriginalPrice = parseOptionPrice(price);
    displayPrice = parseOptionPrice(salePrice);
    showDiscount = true;
    console.log(`ProductCard [${title}] salePrice discount applied:`, { price, salePrice, displayPrice, displayOriginalPrice });
  } else if (badge) {
    // Product has a discount badge (e.g., "خصم 10%")
    // Check if badge contains a percentage discount
    const match = badge.match(/(\d+)%/);
    if (match && price) {
      const percent = parseFloat(match[1]);
      if (!isNaN(percent)) {
        displayOriginalPrice = parseOptionPrice(price);
        displayPrice = Math.round((parseOptionPrice(price) * (100 - percent)) / 100);
        showDiscount = true;
        console.log(`ProductCard [${title}] badge discount applied:`, { badge, percent, displayPrice, displayOriginalPrice });
      }
    }
  } else if (originalPrice && originalPrice !== price) {
    // Product has originalPrice (price is already discounted)
    displayOriginalPrice = parseOptionPrice(originalPrice);
    displayPrice = parseOptionPrice(price);
    showDiscount = true;
    console.log(`ProductCard [${title}] originalPrice discount applied:`, { originalPrice, price, displayPrice, displayOriginalPrice });
  }

  // Step 2: Apply discount code on top of the current price (which might already have product discount)
  if (hasDiscount && discountValue != null && discountValue !== "") {
    const discountVal = parseOptionPrice(discountValue);
    console.log(`ProductCard [${title}] discount code check:`, {
      hasDiscount,
      discountValue,
      discountType,
      discountVal,
      currentDisplayPrice: displayPrice,
      isValid: !isNaN(discountVal) && discountVal > 0
    });

    if (!isNaN(discountVal) && discountVal > 0) {
      // Apply discount code to the current display price (which might already be discounted)
      let finalPrice = displayPrice;

      if (discountType === "percentage") {
        // Calculate discount and preserve decimals
        const discounted = (displayPrice * (100 - discountVal)) / 100;
        finalPrice = discounted; // Keep decimal precision
        console.log(`ProductCard [${title}] discount code percentage applied:`, {
          beforeDiscount: displayPrice,
          discountVal,
          calculated: discounted,
          afterDiscount: finalPrice,
          originalPrice: displayOriginalPrice
        });
      } else if (discountType === "amount") {
        finalPrice = Math.max(0, displayPrice - discountVal);
        console.log(`ProductCard [${title}] discount code amount applied:`, {
          beforeDiscount: displayPrice,
          discountVal,
          afterDiscount: finalPrice,
          originalPrice: displayOriginalPrice
        });
      }

      // Update display price with the additional discount code discount
      displayPrice = finalPrice;
      showDiscount = true; // Always show discount when discount code is active

      // Keep the original price as the strikethrough (true original, not the product-level discounted price)
      if (!displayOriginalPrice || displayOriginalPrice === basePrice) {
        displayOriginalPrice = trueOriginalPrice;
      }

      console.log(`ProductCard [${title}] final discount applied:`, {
        displayOriginalPrice,
        displayPrice,
        showDiscount,
        productDiscount: basePrice !== trueOriginalPrice,
        codeDiscount: displayPrice < basePrice
      });
    } else {
      console.log(`ProductCard [${title}] discount code NOT applied - invalid value:`, { discountVal, isNaN: isNaN(discountVal) });
    }
  }

  // Dynamic className based on container type
  const getCardClassName = () => {
    const baseClasses =
      "bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 p-2";

    // Use the same responsive width for both domestic and international
    return `${baseClasses} w-full max-w-md`;
  };

  return (
    <div className={getCardClassName()}>
      <div className="relative">
        <img
          src={image}
          alt={title}
          className="w-full h-48 sm:h-56 md:h-64 object-cover"
          style={{
            width: "100%",
            height: "auto",
            aspectRatio: "1/1",
            objectFit: "cover",
          }}
        />
        {badge && (
          <span
            className={`absolute top-2 right-2 px-3 py-1 rounded-full text-sm font-semibold ${getBadgeStyle()}`}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="p-4">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-semibold text-[hsl(173,100%,25%)]">
            {title}
          </h3>
          <div className="flex">{renderStars(rating)}</div>
        </div>

        {/* Short Description */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
          {shortDescription ||
            (description && description.length > 150
              ? `${description.substring(0, 150)}...`
              : description)}
        </p>

        {/* Custom Fields */}
        {customFields && customFields.length > 0 && (
          <div className="mb-4 space-y-2">
            {customFields.map((field, index) => {
              if (!field || !field.value) return null;

              // Skip price field - it's displayed separately in the price section
              const fieldLabel = field.label ? String(field.label).trim() : "";
              const fieldValue = field.value ? String(field.value).trim() : "";

              // Check if label or value contains price-related keywords (case-insensitive)
              // Remove colons, Arabic comma, and extra spaces for comparison
              const labelNormalized = fieldLabel.replace(/[:،\s]/g, "").trim();
              const labelLower = fieldLabel.toLowerCase();
              const valueLower = fieldValue.toLowerCase();

              // Check if the label matches common price field patterns
              // This includes: "السعر", "سعر", "السعر:", "سعر:", "price", etc.
              const isPriceField =
                labelNormalized === "السعر" ||
                labelNormalized === "سعر" ||
                labelLower === "السعر" ||
                labelLower === "سعر" ||
                labelLower.startsWith("السعر") ||
                labelLower.startsWith("سعر") ||
                labelLower.includes("السعر") ||
                labelLower.includes("سعر") ||
                labelLower.includes("price") ||
                valueLower.includes("السعر") ||
                /^السعر\s*[:،]?\s*$/i.test(fieldLabel) ||
                /^سعر\s*[:،]?\s*$/i.test(fieldLabel);

              if (isPriceField) {
                return null;
              }

              // Ensure value is not an object
              if (typeof field.value === "object" && field.value !== null && !Array.isArray(field.value)) {

                return null;
              }

              // Handle h1, h2, h3, and h4 types
              if (field.type === "h1") {
                return (
                  <h1
                    key={index}
                    className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-2"
                  >
                    {String(field.value)}
                  </h1>
                );
              }

              if (field.type === "h2") {
                return (
                  <h2
                    key={index}
                    className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-2"
                  >
                    {String(field.value)}
                  </h2>
                );
              }

              if (field.type === "h3") {
                return (
                  <h3
                    key={index}
                    className="text-lg font-semibold text-[hsl(173,100%,25%)] mb-2"
                  >
                    {String(field.value)}
                  </h3>
                );
              }

              if (field.type === "h4") {
                return (
                  <h4
                    key={index}
                    className="text-base font-medium text-[hsl(173,100%,25%)] mb-2"
                  >
                    {String(field.value)}
                  </h4>
                );
              }

              let displayValue = "";

              // Handle different field types
              if (field.type === "checkbox" && Array.isArray(field.value)) {
                displayValue =
                  field.value.length > 0 ? field.value.join(", ") : null;
              } else if (field.type === "select" || field.type === "radio") {
                displayValue = field.value ? String(field.value) : null;
              } else if (field.type === "date" && field.value) {
                displayValue = formatDateArabic(String(field.value));
              } else if (field.type === "textarea" && field.value) {
                const valueStr = String(field.value);
                displayValue =
                  valueStr.length > 100
                    ? `${valueStr.substring(0, 100)}...`
                    : valueStr;
              } else {
                displayValue = field.value ? String(field.value) : null;
              }

              if (!displayValue) return null;

              return (
                <div key={index} className="text-xs text-gray-600">
                  {field.label && (
                    <span className="font-medium text-[hsl(173,100%,25%)]">
                      {field.label}:{" "}
                    </span>
                  )}
                  {displayValue}
                </div>
              );
            })}
          </div>
        )}

        {/* Product Filters */}
        {productFilters && productFilters.length > 0 && product && (
          <div className="mb-4 space-y-2">
            {productFilters.map((filter) => {
              if (!filter || !filter.name) return null;

              // Skip price filter - it's displayed separately in the price section
              const isPriceFilter = filter.name === "price" || filter.name === "السعر" ||
                                    (filter.label && (filter.label.includes("السعر") || filter.label.includes("سعر")));
              if (isPriceFilter) {
                return null;
              }

              // Get filter value from product
              const filterValue = product[filter.name];

              // Only show filter if product has a value for it
              // Check for empty string, null, undefined, or empty array
              if (
                filterValue === undefined ||
                filterValue === null ||
                filterValue === "" ||
                (Array.isArray(filterValue) && filterValue.length === 0)
              ) {
                return null;
              }

              // Find the option label for the selected value
              let displayValue = String(filterValue);
              if (filter.options && Array.isArray(filter.options) && filter.options.length > 0) {
                const selectedOption = filter.options.find((opt) => {
                  if (typeof opt === "object" && opt !== null) {
                    const optValue = opt.value || opt.label || "";
                    // Try both exact match and case-insensitive match
                    return (
                      String(optValue) === String(filterValue) ||
                      String(optValue).toLowerCase() === String(filterValue).toLowerCase()
                    );
                  }
                  return (
                    String(opt) === String(filterValue) ||
                    String(opt).toLowerCase() === String(filterValue).toLowerCase()
                  );
                });
                if (selectedOption) {
                  if (typeof selectedOption === "object" && selectedOption !== null) {
                    displayValue = selectedOption.label || selectedOption.value || String(filterValue);
                  } else {
                    displayValue = String(selectedOption);
                  }
                }
              }

              return (
                <div key={filter.id} className="text-xs text-gray-600">
                  <span className="font-medium text-[hsl(173,100%,25%)]">
                    {filter.label}:{" "}
                  </span>
                  {displayValue}
                </div>
              );
            })}
          </div>
        )}

        {/* Card Sections */}
        {cardSections && cardSections.length > 0 && (
          <div className="mb-4 space-y-3">
            {cardSections.map((section, index) => {
              if (!section.title) return null;

              return (
                <div
                  key={section.id || index}
                  className="border-t border-gray-200 pt-3"
                >
                  <h4 className="font-semibold mb-2 text-[hsl(173,100%,25%)] text-sm">
                    {section.title}
                  </h4>
                  {section.type === "text" && section.content && (
                    <p className="text-gray-600 text-xs line-clamp-2">
                      {section.content}
                    </p>
                  )}
                  {section.type === "textarea" && section.content && (
                    <p className="text-gray-600 text-xs line-clamp-2">
                      {section.content}
                    </p>
                  )}
                  {(section.type === "tel" ||
                    section.type === "email" ||
                    section.type === "number") &&
                    section.content && (
                      <p className="text-gray-600 text-xs">
                        {section.content}
                      </p>
                    )}
                  {section.type === "date" && section.content && (
                    <p className="text-gray-600 text-xs">
                      {formatDateArabic(section.content)}
                    </p>
                  )}
                  {section.type === "image" && section.content && (
                    <img
                      src={section.content}
                      alt={section.title}
                      className="w-full h-24 object-cover rounded"
                    />
                  )}
                  {(section.type === "select" || section.type === "radio") && (
                    <div className="text-gray-600 text-xs">
                      {(() => {
                        const options = Array.isArray(section.options)
                          ? section.options
                              .map((opt) =>
                                typeof opt === "string"
                                  ? { value: opt, label: opt, price: "" }
                                  : opt
                              )
                              .filter((opt) => opt && (opt.value || opt.label))
                          : [];

                        if (options.length === 0) {
                          return null;
                        }

                        // Show all options with selection state
                        return (
                          <div className="space-y-1">
                            {options.map((opt, optIndex) => {
                              const isSelected = section.value === opt.value;
                              return (
                                <div
                                  key={optIndex}
                                  className={`flex items-center justify-between gap-2 p-2 rounded-lg border ${
                                    isSelected
                                      ? "bg-[hsl(173,100%,95%)] border-[hsl(173,100%,25%)]"
                                      : "bg-white border-gray-200"
                                  }`}
                                >
                                  <span className="text-gray-700 text-xs flex-1">
                                    {opt.label || opt.value}
                                    {opt.price &&
                                      String(opt.price).trim() !== "" && (
                                        <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                          {" "}
                                          -{convertPrice(opt.price)} {getCurrencySymbol()}
                                        </span>
                                      )}
                                  </span>
                                  <span
                                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                                      isSelected
                                        ? "border-[hsl(173,100%,25%)]"
                                        : "border-gray-400"
                                    }`}
                                  >
                                    {isSelected && (
                                      <span className="w-2 h-2 rounded-full bg-[hsl(173,100%,25%)]"></span>
                                    )}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                  {section.type === "checkbox" && (
                    <div className="space-y-1">
                      {(() => {
                        const options = Array.isArray(section.options)
                          ? section.options
                              .map((opt) =>
                                typeof opt === "string"
                                  ? { value: opt, label: opt, price: "" }
                                  : opt
                              )
                              .filter((opt) => opt && (opt.value || opt.label))
                          : [];

                        if (options.length === 0) {
                          return null;
                        }

                        const selectedValues = Array.isArray(section.value)
                          ? section.value
                          : [];

                        // Show all options with selection state
                        return options.map((opt, optIndex) => {
                          const isSelected = selectedValues.includes(opt.value);
                          return (
                            <div
                              key={optIndex}
                              className={`flex items-center justify-between gap-2 p-2 rounded-lg border ${
                                isSelected
                                  ? "bg-[hsl(173,100%,95%)] border-[hsl(173,100%,25%)]"
                                  : "bg-white border-gray-200"
                              }`}
                            >
                              <span className="text-gray-700 text-xs flex-1">
                                {opt.label || opt.value}
                                {opt.price &&
                                  String(opt.price).trim() !== "" && (
                                    <span className="text-xs text-[hsl(173,100%,25%)] font-semibold mr-1">
                                      {" "}
                                      -{convertPrice(opt.price)} {getCurrencySymbol()}
                                    </span>
                                  )}
                              </span>
                              <span
                                className={`w-4 h-4 border-2 rounded flex items-center justify-center flex-shrink-0 ${
                                  isSelected
                                    ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,25%)]"
                                    : "border-gray-400 bg-white"
                                }`}
                              >
                                {isSelected && (
                                  <span className="text-white text-xs">✓</span>
                                )}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )}
                  {section.type === "list" &&
                    section.listItems &&
                    Array.isArray(section.listItems) &&
                    section.listItems.length > 0 && (
                      <ul className="space-y-1">
                        {(() => {
                          // Filter out empty items and convert to objects
                          const processedItems = section.listItems
                            .map((item) => {
                              if (typeof item === "string") {
                                return item.trim() !== ""
                                  ? { value: item, label: item, price: "" }
                                  : null;
                              }
                              if (item && typeof item === "object") {
                                const hasLabel =
                                  item.label &&
                                  String(item.label).trim() !== "";
                                const hasPrice =
                                  item.price &&
                                  String(item.price).trim() !== "";
                                return hasLabel || hasPrice
                                  ? {
                                      value: item.value || "",
                                      label: item.label || "",
                                      price: item.price || "",
                                    }
                                  : null;
                              }
                              return null;
                            })
                            .filter((item) => item !== null);

                          if (processedItems.length === 0) {
                            return null;
                          }

                          return (
                            <>
                              {processedItems.slice(0, 3).map((itemObj, itemIndex) => {
                                const label =
                                  itemObj.label ||
                                  itemObj.value ||
                                  "عنصر بدون نص";
                                const price =
                                  itemObj.price &&
                                  String(itemObj.price).trim() !== ""
                                    ? itemObj.price
                                    : null;
                                return (
                                  <li
                                    key={itemIndex}
                                    className="text-gray-600 text-xs flex items-start gap-2"
                                  >
                                    <span className="text-[hsl(173,100%,25%)] mt-1">
                                      •
                                    </span>
                                    <span>
                                      {price ? `${label}-${convertPrice(price)} ${getCurrencySymbol()}` : label}
                                    </span>
                                  </li>
                                );
                              })}
                              {processedItems.length > 3 && (
                                <li className="text-gray-400 text-xs">
                                  + {processedItems.length - 3} عنصر إضافي
                                </li>
                              )}
                            </>
                          );
                        })()}
                      </ul>
                    )}
                </div>
              );
            })}
          </div>
        )}

        {/* Short Features Preview */}
        {features && features.length > 0 && (
          <div className="mb-4">
            <h4 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
              المميزات الرئيسية:
            </h4>
            <ul className="space-y-1">
              {features.slice(0, 3).map((feature, index) => (
                <li
                  key={index}
                  className="text-gray-600 text-sm flex items-start gap-2"
                >
                  <span className="text-[hsl(173,100%,25%)] mt-1">•</span>
                  {feature}
                </li>
              ))}
              {features.length > 3 && (
                <li className="text-[hsl(173,100%,25%)] text-sm font-medium">
                  + {features.length - 3} مميزات أخرى
                </li>
              )}
            </ul>
          </div>
        )}

        {/* Price Section */}
        {cardPrice !== false && (
          <div className="flex flex-col gap-4 mt-4">
            <div className="flex justify-between items-center">
              <div>
                {(() => {
                  // Show discount if:
                  // 1. showDiscount is true AND prices are different, OR
                  // 2. hasDiscount is true (discount code active) - show even if rounded price is same
                  const hasPriceDifference = displayOriginalPrice && displayPrice && displayPrice !== displayOriginalPrice;
                  const shouldShowDiscount = showDiscount && (hasPriceDifference || hasDiscount) && !cardPrice;

                  console.log(`ProductCard [${title}] price display check:`, {
                    showDiscount,
                    hasDiscount,
                    displayOriginalPrice,
                    displayPrice,
                    hasPriceDifference,
                    cardPrice,
                    shouldShowDiscount,
                    willShowStrikethrough: shouldShowDiscount
                  });

                  // Format price using Math.ceil to round up to nearest integer
                  const formatPrice = (price) => {
                    if (typeof price !== 'number') return price;
                    return Math.ceil(price).toString();
                  };

                  // Convert prices based on selected currency
                  const convertedOriginalPrice = convertPrice(displayOriginalPrice);
                  const convertedDisplayPrice = convertPrice(displayPrice);
                  const currencySymbol = getCurrencySymbol();

                  if (shouldShowDiscount) {
                    return (
                      <div className="flex flex-col gap-1">
                        <span className="text-gray-500 line-through text-sm">
                          {formatPrice(convertedOriginalPrice)} {currencySymbol}
                        </span>
                        <span className="text-[hsl(173,100%,25%)] font-bold text-xl">
                          {formatPrice(convertedDisplayPrice)} {currencySymbol}
                        </span>
                      </div>
                    );
                  } else {
                    const finalPrice = cardPrice ? convertPrice(cardPrice) : convertedDisplayPrice;
                    return (
                      <span className="text-[hsl(173,100%,25%)] font-bold text-xl">
                        {formatPrice(finalPrice)} {currencySymbol}
                      </span>
                    );
                  }
                })()}
              </div>
            </div>
          </div>
        )}
        {/* Button Section */}
        {cardButton !== false && (
          <>
            {isStoreProduct || onClick ? (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (onClick) {
                    onClick();
                  }
                }}
                className="w-full bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded-md hover:bg-[hsl(173,100%,35%)] transition-all duration-300 hover:scale-105 text-center block mt-4"
              >
                {cardButtonText || "عرض التفاصيل"}
              </button>
            ) : (
              <Link
                to={
                  category === "hajj_domestic" || category === "hajj_international"
                    ? `/hajj-package/${id}`
                    : `/umrah-package/${id}`
                }
                className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded-md hover:bg-[hsl(173,100%,35%)] transition-all duration-300 hover:scale-105 text-center block mt-4"
              >
                {cardButtonText || "عرض التفاصيل"}
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductCard;
