import React, { useState } from "react";
import { FaTimes } from "react-icons/fa";
import { useCart } from "../context/CartContext";

const StoreProductModal = ({
  product,
  category: _category,
  discountInfo,
  onClose,
}) => {
  // Initialize selected color - if using multiple images, select first color if available
  const getInitialColor = () => {
    if (
      product.colorDisplayMethod === "multipleImages" &&
      product.colors &&
      product.colors.length > 0
    ) {
      return product.colors[0];
    }
    return "";
  };

  const [selectedColor, setSelectedColor] = useState(getInitialColor());
  const [selectedSize, setSelectedSize] = useState("");
  const [customText, setCustomText] = useState("");
  const { addToCart } = useCart();

  // Calculate discounted price - preserve decimals
  const calculateDiscountedPrice = (originalPrice) => {
    if (!discountInfo || !originalPrice) return originalPrice;

    const price = Number(originalPrice);
    if (isNaN(price)) return originalPrice;

    if (discountInfo.type === "percent") {
      const discountValue = Number(discountInfo.value);
      // Preserve decimal precision
      return (price * (100 - discountValue)) / 100;
    } else if (discountInfo.type === "fixed") {
      const discountValue = Number(discountInfo.value);
      return Math.max(0, price - discountValue);
    }
    return originalPrice;
  };

  // Format price to show decimals when needed
  const formatPrice = (price) => {
    if (typeof price !== "number") return price;
    // If price has decimals, show 2 decimal places, otherwise show as integer
    if (price % 1 !== 0) {
      return price.toFixed(2);
    }
    return price.toString();
  };

  const originalPrice = Number(product.price) || 0;
  const discountedPrice = calculateDiscountedPrice(originalPrice);
  const hasDiscount = discountInfo && discountedPrice < originalPrice;

  // Get the product image based on color display method
  const getProductImage = () => {
    // If using multiple images and a color is selected, use the color-specific image
    if (
      product.colorDisplayMethod === "multipleImages" &&
      selectedColor &&
      product.colorImages &&
      product.colorImages[selectedColor]
    ) {
      // Return the image for the selected color
      return product.colorImages[selectedColor];
    }
    // If using multiple images but no color selected or no image for that color, use base image
    if (
      product.colorDisplayMethod === "multipleImages" &&
      selectedColor &&
      (!product.colorImages || !product.colorImages[selectedColor])
    ) {
      // Fallback to base image if color image doesn't exist
      return product.image;
    }
    // If using multiple images but no color selected yet, use base image
    if (product.colorDisplayMethod === "multipleImages" && !selectedColor) {
      return product.image;
    }
    // Otherwise use the base image (for baseImage method or no color selected)
    return product.image;
  };

  // Check if we should use color replacement filters
  const shouldUseColorReplacement = () => {
    return (
      product.colorDisplayMethod === "baseImage" &&
      selectedColor &&
      product.colors &&
      product.colors.length > 0
    );
  };

  const handleAddToCart = () => {
    // Get the correct image based on color display method
    const productImage = getProductImage();

    // Calculate final price with discount
    const finalPrice = hasDiscount ? discountedPrice : originalPrice;

    // Prepare selected options
    const selectedOptions = [
      ...(selectedColor
        ? [
            {
              name: "اللون",
              label: selectedColor,
              value: selectedColor,
              price: 0,
            },
          ]
        : []),
      ...(selectedSize
        ? [
            {
              name: "المقاس",
              label: selectedSize,
              value: selectedSize,
              price: 0,
            },
          ]
        : []),
      ...(customText && product.customTextEnabled
        ? [
            {
              name: "النص المخصص",
              label: customText,
              value: customText,
              price: 0,
            },
          ]
        : []),
    ];

    // Create unique cart item ID based on product ID and selected options
    const cartItemId = `${product.id}-${JSON.stringify(selectedOptions)}`;

    // Prepare cart item
    const cartItem = {
      id: product.id,
      cartItemId: cartItemId,
      name: product.title,
      price: finalPrice,
      basePrice: originalPrice,
      shippingPrice: product.shippingPrice
        ? Number(product.shippingPrice)
        : undefined, // Include shipping price if available
      quantity: 1,
      image: productImage,
      description: product.description,
      productType: "store",
      discountInfo: hasDiscount ? discountInfo : null,
      selectedOptions: selectedOptions,
      selectedColor: selectedColor || null,
      selectedSize: selectedSize || null,
      customText: customText || null,
    };

    // Add to cart
    addToCart(cartItem);

    // Close modal
    onClose();
  };

  // Color mapping for preview
  const colorMap = {
    أحمر: "#FF0000",
    أزرق: "#0000FF",
    أخضر: "#00FF00",
    أسود: "#000000",
    أبيض: "#FFFFFF",
    رمادي: "#808080",
    بني: "#A52A2A",
    أصفر: "#FFFF00",
    وردي: "#FFC0CB",
    برتقالي: "#FFA500",
    بنفسجي: "#800080",
    احمر: "#FF0000", // Alternative spelling
    ازرق: "#0000FF",
    اخضر: "#00FF00",
  };

  const getColorHex = (colorName) => {
    return colorMap[colorName] || "#CCCCCC";
  };

  // Get CSS filter - convert to grayscale for better color replacement
  const getImageFilter = (colorName) => {
    if (!colorName) return "none";
    // Convert to grayscale so we can apply color cleanly
    // This preserves the image structure while allowing color replacement
    return "grayscale(100%)";
  };

  // Get overlay style for color replacement
  const getOverlayStyle = (colorName) => {
    if (!colorName) return { display: "none" };

    const color = getColorHex(colorName);

    // Use 'color' blend mode which replaces the grayscale with the selected color
    // This preserves lightness (white stays white, dark stays dark) but changes color
    return {
      backgroundColor: color,
      opacity: 1,
      mixBlendMode: "color", // Replaces grayscale color while preserving lightness
    };
  };

  // Get secondary overlay for better color intensity
  const getSecondaryOverlayStyle = (colorName) => {
    if (!colorName) return { display: "none" };

    const color = getColorHex(colorName);

    // Use 'overlay' to add depth and intensity to the colored product
    return {
      backgroundColor: color,
      opacity: 0.2,
      mixBlendMode: "overlay", // Adds depth without affecting white background
    };
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
            {product.title}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 cursor-pointer"
          >
            <FaTimes size={24} />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Side - Product Image and Preview */}
          <div className="space-y-4">
            {/* Main Product Image */}
            <div className="relative overflow-hidden rounded-lg bg-white border border-gray-200 shadow-sm">
              <div className="flex items-center justify-center bg-gray-50 p-4 min-h-[400px]">
                <img
                  key={`product-image-${selectedColor || "default"}`}
                  src={getProductImage()}
                  alt={product.title}
                  className="max-w-full max-h-[400px] w-auto h-auto object-contain rounded-lg transition-all duration-300"
                  style={{
                    filter: shouldUseColorReplacement()
                      ? getImageFilter(selectedColor)
                      : "none",
                  }}
                  onError={(e) => {
                    // Fallback to base image if color image fails to load
                    if (product.colorDisplayMethod === "multipleImages") {
                      e.target.src = product.image;
                    }
                  }}
                />
              </div>
              {/* Primary Color Overlay - Only if using base image method */}
              {shouldUseColorReplacement() && (
                <div
                  className="absolute inset-0 rounded-lg pointer-events-none transition-all duration-300"
                  style={getOverlayStyle(selectedColor)}
                ></div>
              )}
              {/* Secondary Overlay - Only if using base image method */}
              {shouldUseColorReplacement() && (
                <div
                  className="absolute inset-0 rounded-lg pointer-events-none transition-all duration-300"
                  style={getSecondaryOverlayStyle(selectedColor)}
                ></div>
              )}
              {/* Color Indicator Badge */}
              {selectedColor && (
                <div className="absolute top-2 right-2 bg-white rounded-full p-2 shadow-lg flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-full border-2 border-gray-300"
                    style={{
                      backgroundColor: getColorHex(selectedColor),
                    }}
                  ></div>
                  <span className="text-sm font-medium text-gray-800">
                    {selectedColor}
                  </span>
                </div>
              )}
            </div>

            {/* Preview Section */}
            <div className="bg-gray-50 rounded-lg p-4 border-2 border-gray-200">
              <h3 className="font-semibold mb-3 text-[hsl(173,100%,25%)]">
                معاينة المنتج
              </h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">اللون المختار:</span>
                  {selectedColor ? (
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded-full border border-gray-300"
                        style={{
                          backgroundColor: getColorHex(selectedColor),
                        }}
                      ></div>
                      <span className="text-sm font-medium">
                        {selectedColor}
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400">
                      لم يتم الاختيار
                    </span>
                  )}
                </div>
                {selectedSize && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600">
                      المقاس المختار:
                    </span>
                    <span className="text-sm font-medium">{selectedSize}</span>
                  </div>
                )}
                {customText && product.customTextEnabled && (
                  <div className="mt-3 p-3 bg-white rounded border border-gray-300">
                    <span className="text-sm text-gray-600 block mb-1">
                      النص المخصص:
                    </span>
                    <span className="text-sm font-medium">{customText}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Side - Product Details and Options */}
          <div className="space-y-4">
            {/* Product Description */}
            <div>
              <h3 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
                الوصف
              </h3>
              <p className="text-gray-600 text-sm">{product.description}</p>
            </div>

            {/* Price */}
            <div>
              <h3 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
                السعر
              </h3>
              {hasDiscount ? (
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 line-through text-lg">
                    {formatPrice(originalPrice)} ريال
                  </span>
                  <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                    {formatPrice(discountedPrice)} ريال
                  </p>
                  <span className="text-sm text-green-600 font-medium">
                    خصم:{" "}
                    {discountInfo.type === "percent"
                      ? `${discountInfo.value}%`
                      : `${discountInfo.value} ريال`}
                  </span>
                </div>
              ) : (
                <p className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                  {originalPrice} ريال
                </p>
              )}
            </div>

            {/* Color Selection */}
            {product.colors && product.colors.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
                  اختر اللون
                </h3>
                <select
                  value={selectedColor}
                  onChange={(e) => {
                    setSelectedColor(e.target.value);
                    // If using multiple images, the image will update automatically via getProductImage()
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  dir="rtl"
                >
                  <option value="">اختر لون</option>
                  {product.colors.map((color, index) => (
                    <option key={index} value={color}>
                      {color}
                    </option>
                  ))}
                </select>
                {selectedColor && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm text-gray-600">
                      اللون المختار:
                    </span>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-6 h-6 rounded-full border border-gray-300"
                        style={{
                          backgroundColor: getColorHex(selectedColor),
                        }}
                      ></div>
                      <span className="text-sm font-medium">
                        {selectedColor}
                      </span>
                    </div>
                  </div>
                )}
                {/* Show message if using multiple images but no image uploaded for selected color */}
                {product.colorDisplayMethod === "multipleImages" &&
                  selectedColor &&
                  (!product.colorImages ||
                    !product.colorImages[selectedColor]) && (
                    <p className="mt-2 text-xs text-amber-600">
                      ⚠️ لم يتم رفع صورة لهذا اللون بعد
                    </p>
                  )}
              </div>
            )}

            {/* Size Selection */}
            {product.sizes && product.sizes.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
                  اختر المقاس
                </h3>
                <select
                  value={selectedSize}
                  onChange={(e) => setSelectedSize(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  dir="rtl"
                >
                  <option value="">اختر مقاس</option>
                  {product.sizes.map((size, index) => (
                    <option key={index} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                {selectedSize && (
                  <div className="mt-2">
                    <span className="text-sm text-gray-600">
                      المقاس المختار:{" "}
                    </span>
                    <span className="text-sm font-medium">{selectedSize}</span>
                  </div>
                )}
              </div>
            )}

            {/* Custom Text Input */}
            {product.customTextEnabled && (
              <div>
                <h3 className="font-semibold mb-2 text-[hsl(173,100%,25%)]">
                  أضف نصك المخصص
                </h3>
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="اكتب النص الذي تريد طباعته على المنتج"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  dir="rtl"
                />
                <p className="text-xs text-gray-500 mt-1">
                  سيتم طباعة هذا النص على المنتج حسب التصميم
                </p>
              </div>
            )}

            {/* Add to Cart Button */}
            <button
              onClick={handleAddToCart}
              className="w-full bg-[hsl(173,100%,25%)] text-white py-3 rounded-lg font-semibold text-lg hover:bg-[hsl(173,100%,35%)] transition-colors cursor-pointer mt-4"
            >
              أضف إلى السلة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StoreProductModal;
