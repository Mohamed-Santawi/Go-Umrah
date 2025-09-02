import React from "react";
import { FaStar, FaStarHalfAlt, FaRegStar } from "react-icons/fa";
import { motion } from "framer-motion";
import { scrollAnimationVariants } from "../utils/useScrollAnimation";
import { useNavigate } from "react-router-dom";

const ProductCard = ({
  id,
  image,
  title,
  description,
  price,
  originalPrice,
  rating,
  badge,
  badgeType = "bestseller",
  features = [],
  options = [],
  productType,
  badgeStyle,
  currentExchangeRate = 8.5,
}) => {
  const navigate = useNavigate();
  const [selectedOptions, setSelectedOptions] = React.useState({});
  const [totalPrice, setTotalPrice] = React.useState(Number(price) || 0);

  // Handle option selection
  const handleOptionSelect = React.useCallback((optionIndex) => {
    console.log("Option selected:", optionIndex);
    setSelectedOptions((prev) => {
      const newOptions = { ...prev, [optionIndex]: !prev[optionIndex] };
      console.log("New selected options:", newOptions);
      return newOptions;
    });
  }, []);

  // Parse option price, removing any non-numeric characters
  const parseOptionPrice = (value) => {
    if (!value) return 0;
    // Remove all non-numeric characters except decimal point
    const numStr = value.toString().replace(/[^\d.-]/g, "");
    const parsed = parseFloat(numStr);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Update total price when selections change
  React.useEffect(() => {
    const basePrice = parseOptionPrice(price);
    let newTotal = basePrice;

    console.log("Starting price calculation with base price:", basePrice);

    options.forEach((option, index) => {
      if (selectedOptions[index]) {
        const optionPrice = parseOptionPrice(option.values?.[0]);
        console.log(
          `Option ${index} (${option.label}) is selected, price:`,
          optionPrice
        );
        newTotal += optionPrice;
      }
    });

    console.log("Price calculation details:", {
      basePrice,
      selectedOptions,
      optionPrices: options.map((opt) => ({
        label: opt.label,
        value: opt.values?.[0],
        parsedPrice: parseOptionPrice(opt.values?.[0]),
      })),
      finalTotal: newTotal,
    });

    setTotalPrice(newTotal);
  }, [selectedOptions, options, price]);

  const handleCheckout = () => {
    console.log("[DEBUG] ProductCard received props:", {
      id,
      title,
      price: totalPrice, // Use the updated total price
      description,
      image,
      selectedOptions: Object.entries(selectedOptions)
        .filter(([_, isSelected]) => isSelected)
        .map(([index]) => ({
          ...options[index],
          price: parseOptionPrice(options[index].values?.[0]),
        })),
    });

    // Verify the type of id
    console.log("[DEBUG] Product ID type:", typeof id);
    console.log("[DEBUG] Product ID value:", id);

    if (!id) {
      console.error("[ERROR] Product ID is missing or invalid!", { id });
      return;
    }

    // Prepare checkout data
    const checkoutData = {
      productId: id,
      productName: title,
      productType: productType || "store",
      basePrice: parseOptionPrice(price),
      totalPrice,
      selectedOptions: Object.entries(selectedOptions)
        .filter(([_, isSelected]) => isSelected)
        .map(([index]) => ({
          label: options[index].label,
          price: parseOptionPrice(options[index].values?.[0]),
          values: options[index].values,
        })),
      createdAt: new Date().toISOString(),
    };

    console.log("[DEBUG] Storing checkout data:", checkoutData);

    // Store the selected options and total price in session storage
    sessionStorage.setItem("checkoutData", JSON.stringify(checkoutData));

    console.log(
      "[DEBUG] Checkout data stored in sessionStorage:",
      sessionStorage.getItem("checkoutData")
    );

    const checkoutUrl = `/checkout/${id}`;
    console.log("[DEBUG] Navigating to:", checkoutUrl);
    navigate(checkoutUrl);
  };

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

  const getBadgeStyle = () => {
    switch (badgeType) {
      case "bestseller":
        return "bg-[hsl(173,100%,25%)] text-white";
      case "discount":
        return "bg-red-500 text-white";
      case "new":
        return "bg-blue-500 text-white";
      default:
        return "bg-[hsl(173,100%,25%)] text-white";
    }
  };

  // Calculate discount if applicable
  let displayPrice = price;
  let displayOriginalPrice = originalPrice;
  if (badgeType === "discount" && badge) {
    // Try to extract a percentage from the badge string (e.g., 'خصم 10%')
    const match = badge.match(/(\d+)%/);
    if (match && price) {
      const percent = parseFloat(match[1]);
      if (!isNaN(percent)) {
        displayOriginalPrice = price;
        displayPrice = Math.round((price * (100 - percent)) / 100);
      }
    }
  }

  return (
    <motion.div
      className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 p-4"
      variants={scrollAnimationVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      custom={0}
    >
      <div className="relative">
        <img
          src={image}
          alt={title}
          className="w-full h-48 sm:h-56 md:h-64 object-cover"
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

        {/* Description */}
        <p className="text-gray-600 text-sm mb-4">{description}</p>

        {/* Features List */}
        {features && features.length > 0 && (
          <div className="mb-4">
            <h4 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
              المميزات ({features.length}):
            </h4>
            <ul className="list-disc list-inside space-y-1">
              {features.map((feature, index) => (
                <li key={index} className="text-gray-600 text-sm">
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Product Options */}
        {options && options.length > 0 && (
          <div className="mb-4">
            <h4 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
              المميزات والخيارات:
            </h4>
            <ul className="space-y-3">
              {options.map((option, index) => (
                <li
                  key={index}
                  className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 hover:bg-gray-50"
                >
                  <label className="flex items-center gap-3 w-full cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedOptions[index] || false}
                      onChange={() => handleOptionSelect(index)}
                      className="w-4 h-4 accent-[hsl(173,100%,25%)] cursor-pointer"
                    />
                    <div className="flex-grow">
                      <div className="font-medium text-[hsl(173,100%,25%)]">
                        {option.label}
                      </div>
                      {option.values && option.values[0] && (
                        <div className="text-sm text-gray-600">
                          {parseOptionPrice(option.values[0]).toLocaleString()}{" "}
                          ريال
                        </div>
                      )}
                    </div>
                  </label>

                  {option.type === "list" &&
                    option.values &&
                    option.values.length > 1 && (
                      <div className="mt-2 mr-7">
                        <div className="text-gray-500 text-sm mb-1">
                          تفاصيل إضافية:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {option.values.slice(1).map((value, idx) => (
                            <span
                              key={idx}
                              className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-sm"
                            >
                              {value}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  {option.required && (
                    <div className="mt-1 text-red-500 text-xs mr-7">
                      * مطلوب
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Price Section */}
        <div className="flex flex-col gap-4 mt-4">
          <div className="flex justify-between items-center">
            <div>
              {badgeType === "discount" && displayOriginalPrice ? (
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 line-through text-sm">
                    {displayOriginalPrice} ريال
                  </span>
                  <span className="text-[hsl(173,100%,25%)] font-bold text-xl">
                    {totalPrice} ريال
                  </span>
                </div>
              ) : (
                <span className="text-[hsl(173,100%,25%)] font-bold text-xl">
                  {totalPrice} ريال
                </span>
              )}
            </div>
          </div>
          <button
            onClick={handleCheckout}
            className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-4 py-2 rounded-md hover:bg-[hsl(173,100%,35%)] transition-all duration-300 hover:scale-105"
          >
            متابعة الدفع
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
