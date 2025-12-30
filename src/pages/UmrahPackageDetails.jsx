import React, { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import UmrahBookingModal from "../components/UmrahBookingModal";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { motion, useInView } from "framer-motion";
import {
  FaStar,
  FaStarHalfAlt,
  FaRegStar,
  FaArrowRight,
  FaCheck,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";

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

// Scroll animation component
const ScrollFadeIn = ({ children, delay = 0 }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 50 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
      transition={{ duration: 0.6, delay }}
    >
      {children}
    </motion.div>
  );
};

const UmrahPackageDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  // State to track selected options for checkbox and radio sections
  const [selectedOptions, setSelectedOptions] = useState({});
  // State to track current image index for each gallery
  const [galleryIndices, setGalleryIndices] = useState({});
  // State to track if auto-play is paused for each gallery
  const [pausedGalleries, setPausedGalleries] = useState({});
  // Refs to store interval IDs for each gallery
  const galleryIntervals = useRef({});

  const fetchProduct = useCallback(async () => {
    try {
      const productDoc = await getDoc(doc(db, "products", id));
      if (productDoc.exists()) {
        const productData = { id: productDoc.id, ...productDoc.data() };
        setProduct(productData);
        setTotalPrice(Number(productData.price) || 0);
      } else {
        setError("الباقة غير موجودة");
      }
    } catch (err) {
      setError("حدث خطأ في تحميل الباقة");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  const parseOptionPrice = (value) => {
    if (!value) return 0;
    const numStr = value.toString().replace(/[^\d.-]/g, "");
    const parsed = parseFloat(numStr);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Update total price when product or selected options change
  useEffect(() => {
    if (!product) return;

    let basePrice = parseOptionPrice(product.price);
    let newTotal = basePrice;

    // Add prices from selected options in custom content sections (select, radio, checkbox)
    if (product.customContentSections) {
      product.customContentSections.forEach((section) => {
        // Handle checkbox (multiple selections)
        if (
          section.type === "checkbox" &&
          section.options &&
          Array.isArray(section.options)
        ) {
          const sectionSelectedOptions = selectedOptions[section.id] || [];
          section.options.forEach((opt) => {
            const optionObj =
              typeof opt === "string"
                ? { value: opt, label: opt, price: "" }
                : opt;
            if (sectionSelectedOptions.includes(optionObj.value)) {
              const optionPrice = parseOptionPrice(optionObj.price || 0);
              newTotal += optionPrice;
            }
          });
        }
        // Handle radio (single selection)
        else if (
          section.type === "radio" &&
          section.options &&
          Array.isArray(section.options)
        ) {
          const sectionSelectedOptions = selectedOptions[section.id] || [];
          if (sectionSelectedOptions.length > 0) {
            const selectedValue = sectionSelectedOptions[0];
            section.options.forEach((opt) => {
              const optionObj =
                typeof opt === "string"
                  ? { value: opt, label: opt, price: "" }
                  : opt;
              if (optionObj.value === selectedValue) {
                const optionPrice = parseOptionPrice(optionObj.price || 0);
                newTotal += optionPrice;
              }
            });
          }
        }
        // Handle select (single selection)
        else if (
          section.type === "select" &&
          section.options &&
          Array.isArray(section.options)
        ) {
          const sectionSelectedOptions = selectedOptions[section.id] || [];
          const selectedValue =
            sectionSelectedOptions.length > 0
              ? sectionSelectedOptions[0]
              : section.value;
          if (selectedValue) {
            section.options.forEach((opt) => {
              const optionObj =
                typeof opt === "string"
                  ? { value: opt, label: opt, price: "" }
                  : opt;
              if (optionObj.value === selectedValue) {
                const optionPrice = parseOptionPrice(optionObj.price || 0);
                newTotal += optionPrice;
              }
            });
          }
        }
      });
    }

    // Apply discount after adding option prices
    if (product.hasDiscount && product.discountValue) {
      const discountValue = parseOptionPrice(product.discountValue);
      if (product.discountType === "percentage") {
        // Percentage discount
        newTotal = Math.round((newTotal * (100 - discountValue)) / 100);
      } else if (product.discountType === "amount") {
        // Fixed amount discount
        newTotal = Math.max(0, newTotal - discountValue);
      }
    } else if (product.salePrice && product.salePrice !== product.price) {
      // Legacy: Apply discount if there's a salePrice
      basePrice = parseOptionPrice(product.salePrice);
      newTotal = basePrice;
    } else if (product.badgeType === "discount" && product.badge) {
      // Legacy: Apply discount from badge
      const match = product.badge.match(/(\d+)%/);
      if (match && product.price) {
        const percent = parseFloat(match[1]);
        if (!isNaN(percent)) {
          basePrice = Math.round(
            (parseOptionPrice(product.price) * (100 - percent)) / 100
          );
          newTotal = basePrice;
        }
      }
    }

    setTotalPrice(newTotal);
  }, [product, selectedOptions]);

  // Auto-play slider for galleries
  useEffect(() => {
    if (!product?.customContentSections) return;

    // Clear all existing intervals
    Object.values(galleryIntervals.current).forEach((interval) => {
      if (interval) clearInterval(interval);
    });
    galleryIntervals.current = {};

    // Set up auto-play for each gallery
    product.customContentSections.forEach((section) => {
      if (
        section.type === "gallery" &&
        section.galleryImages &&
        section.galleryImages.length > 1
      ) {
        const galleryId = section.id;

        // Only start auto-play if not paused
        if (!pausedGalleries[galleryId]) {
          galleryIntervals.current[galleryId] = setInterval(() => {
            setGalleryIndices((prev) => {
              const currentIndex = prev[galleryId] || 0;
              const nextIndex =
                currentIndex === section.galleryImages.length - 1
                  ? 0
                  : currentIndex + 1;
              return {
                ...prev,
                [galleryId]: nextIndex,
              };
            });
          }, 4000); // Change image every 4 seconds
        }
      }
    });

    // Cleanup on unmount
    return () => {
      Object.values(galleryIntervals.current).forEach((interval) => {
        if (interval) clearInterval(interval);
      });
    };
  }, [product, pausedGalleries]);

  const handleBookNow = () => {
    setShowBookingModal(true);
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
    switch (product?.badgeType) {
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

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-20">
          <div className="container mx-auto px-4 py-20">
            <div className="text-center text-gray-500 text-xl">
              جاري التحميل...
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-20">
          <div className="container mx-auto px-4 py-20">
            <div className="text-center text-red-600 text-xl">
              {error || "الباقة غير موجودة"}
            </div>
            <div className="text-center mt-4">
              <button
                onClick={() => navigate(-1)}
                className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded hover:bg-[hsl(173,100%,35%)] transition-colors"
              >
                العودة
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 pt-20">
        <div className="container mx-auto px-4 py-8">
          {/* Breadcrumb */}
          <div className="mb-6">
            <nav className="flex items-center space-x-2 text-sm text-gray-600">
              <button
                onClick={() => navigate("/")}
                className="hover:text-[hsl(173,100%,25%)] transition-colors"
              >
                الرئيسية
              </button>
              <FaArrowRight className="text-xs" />
              <button
                onClick={() => {
                  // Navigate based on product category
                  if (
                    product.category === "hajj_domestic" ||
                    product.category === "hajj_international"
                  ) {
                    navigate("/alhaj");
                  } else {
                    navigate("/umrah");
                  }
                }}
                className="hover:text-[hsl(173,100%,25%)] transition-colors"
              >
                {product.category === "hajj_domestic" ||
                product.category === "hajj_international"
                  ? "الحج"
                  : "العمرة"}
              </button>
              {/* Show Umrah category (domestic/international) for Umrah products */}
              {product.category !== "hajj_domestic" &&
                product.category !== "hajj_international" && (
                  <>
                    <FaArrowRight className="text-xs" />
                    <button
                      onClick={() => {
                        if (product.category === "domestic") {
                          navigate("/umrah/domestic");
                        } else if (product.category === "international") {
                          navigate("/umrah/international");
                        } else {
                          navigate("/umrah");
                        }
                      }}
                      className="hover:text-[hsl(173,100%,25%)] transition-colors"
                    >
                      {product.category === "domestic"
                        ? "عمرة الداخل"
                        : product.category === "international"
                        ? "عمرة الخارج"
                        : "العمرة"}
                    </button>
                  </>
                )}
              <FaArrowRight className="text-xs" />
              <span className="text-gray-800">
                {product.category === "hajj_domestic"
                  ? "حج داخل"
                  : product.category === "hajj_international"
                  ? "حج خارج"
                  : product.name}
              </span>
            </nav>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Product Image */}
            <motion.div
              className="relative"
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <img
                src={
                  product.images?.[0]?.url ||
                  "https://via.placeholder.com/600x400"
                }
                alt={product.name}
                className="w-full h-96 object-cover rounded-lg shadow-lg"
              />
              {product.badge && (
                <motion.span
                  className={`absolute top-4 right-4 px-4 py-2 rounded-full text-sm font-semibold ${getBadgeStyle()}`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring" }}
                >
                  {product.badge}
                </motion.span>
              )}
            </motion.div>

            {/* Product Info */}
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              {/* Title and Rating */}
              <div>
                <motion.h1
                  className="text-3xl lg:text-4xl font-bold text-[hsl(173,100%,25%)] mb-3"
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  {product.name}
                </motion.h1>
                <motion.div
                  className="flex items-center gap-2 mb-6"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                >
                  <div className="flex">{renderStars(product.rating || 5)}</div>
                  <span className="text-gray-600 text-lg">
                    ({product.rating || 5})
                  </span>
                </motion.div>
              </div>

              {/* Short Summary */}
              {(() => {
                // Find "نبذة سريعة عن الباقة" section from customContentSections
                const quickOverviewSection =
                  product.customContentSections?.find(
                    (section) =>
                      section.isQuickOverview ||
                      section.title === "نبذة سريعة عن الباقة"
                  );
                const overviewContent =
                  quickOverviewSection?.content ||
                  product.shortDescription ||
                  product.description ||
                  "باقة مميزة توفر لك تجربة رائعة مع أفضل الخدمات والرعاية";

                return (
                  <motion.div
                    className="max-w-2xl mx-auto"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                  >
                    <div className="bg-gradient-to-br from-[hsl(173,100%,25%)] via-[hsl(173,100%,30%)] to-[hsl(173,100%,35%)] p-6 md:p-8 rounded-2xl shadow-2xl text-white border-2 border-white/20 backdrop-blur-sm">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="bg-white/20 p-2 rounded-lg">
                          <span className="text-2xl">✨</span>
                        </div>
                        <h3 className="text-xl md:text-2xl font-bold">
                          نبذة سريعة عن الباقة
                        </h3>
                      </div>
                      <p className="text-white/95 leading-relaxed text-base md:text-lg mb-4 line-clamp-4">
                        {overviewContent}
                      </p>

                      {/* Key Highlights */}
                      {product.features && product.features.length > 0 && (
                        <div className="mt-5 pt-5 border-t border-white/30">
                          <h4 className="font-semibold mb-3 text-lg flex items-center gap-2">
                            <span className="text-yellow-300">⭐</span>
                            أبرز المميزات
                          </h4>
                          <ul className="space-y-2.5">
                            {product.features
                              .slice(0, 3)
                              .map((feature, index) => (
                                <li
                                  key={index}
                                  className="flex items-start gap-3 text-white/95 bg-white/10 p-2 rounded-lg backdrop-blur-sm"
                                >
                                  <span className="text-green-300 mt-0.5 text-lg flex-shrink-0">
                                    ✓
                                  </span>
                                  <span className="text-sm md:text-base">
                                    {feature}
                                  </span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })()}

              {/* Scroll Down Arrow */}
              <motion.div
                className="flex justify-center pt-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.8 }}
              >
                <motion.button
                  onClick={() => {
                    const detailsSection =
                      document.getElementById("details-section");
                    if (detailsSection) {
                      detailsSection.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }
                  }}
                  className="flex flex-col cursor-pointer items-center gap-2 text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,35%)] transition-colors group"
                  whileHover={{ y: 5 }}
                  animate={{ y: [0, 10, 0] }}
                  transition={{
                    y: {
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    },
                  }}
                >
                  <span className="text-sm font-medium">
                    عرض التفاصيل الكاملة
                  </span>
                  <motion.div
                    className="text-3xl"
                    animate={{ y: [0, 5, 0] }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  >
                    ↓
                  </motion.div>
                </motion.button>
              </motion.div>
            </motion.div>
          </div>

          {/* Custom Content Sections */}
          {product.customContentSections &&
            product.customContentSections.length > 0 && (
              <div className="mt-12 space-y-8">
                {product.customContentSections
                  .sort((a, b) => (a.order || 0) - (b.order || 0))
                  .filter(
                    (section) =>
                      !section.isQuickOverview &&
                      section.title !== "نبذة سريعة عن الباقة"
                  )
                  .map((section, index) => {
                    // Get the index of this section in the original sorted array
                    const originalIndex = product.customContentSections
                      .sort((a, b) => (a.order || 0) - (b.order || 0))
                      .findIndex((s) => s.id === section.id);
                    return (
                      <ScrollFadeIn key={section.id} delay={index * 0.2}>
                        <div
                          id={
                            originalIndex === 0 ? "details-section" : undefined
                          }
                          className="bg-white p-8 rounded-lg shadow-md"
                        >
                          <h2 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-6 border-b-2 border-[hsl(173,100%,25%)] pb-3">
                            {section.title}
                          </h2>

                          {/* Text Content */}
                          {section.type === "text" && (
                            <div className="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg">
                              {section.content}
                            </div>
                          )}

                          {/* Tel Content */}
                          {section.type === "tel" && section.content && (
                            <div className="text-gray-700 text-lg">
                              <span className="font-semibold">
                                رقم الجوال:{" "}
                              </span>
                              <a
                                href={`tel:${section.content}`}
                                className="text-[hsl(173,100%,25%)] hover:underline"
                              >
                                {section.content}
                              </a>
                            </div>
                          )}

                          {/* Email Content */}
                          {section.type === "email" && section.content && (
                            <div className="text-gray-700 text-lg">
                              <span className="font-semibold">
                                البريد الإلكتروني:{" "}
                              </span>
                              <a
                                href={`mailto:${section.content}`}
                                className="text-[hsl(173,100%,25%)] hover:underline"
                              >
                                {section.content}
                              </a>
                            </div>
                          )}

                          {/* Date Content */}
                          {section.type === "date" && section.content && (
                            <div className="text-gray-700 text-lg">
                              <span className="font-semibold">التاريخ: </span>
                              {formatDateArabic(section.content)}
                            </div>
                          )}

                          {/* Textarea Content */}
                          {section.type === "textarea" && (
                            <div className="text-gray-700 leading-relaxed whitespace-pre-wrap text-lg">
                              {section.content}
                            </div>
                          )}

                          {/* Image Content */}
                          {section.type === "image" && section.content && (
                            <div className="mt-4">
                              <img
                                src={section.content}
                                alt={section.title}
                                className="w-full max-w-2xl mx-auto h-auto object-cover rounded-lg shadow-md hover:shadow-lg transition-shadow"
                              />
                            </div>
                          )}

                          {/* Select Content - Interactive */}
                          {section.type === "select" &&
                            section.options &&
                            Array.isArray(section.options) &&
                            section.options.length > 0 && (
                              <div className="mt-4 flex justify-center">
                                <div className="w-full max-w-md">
                                  <select
                                    value={
                                      (selectedOptions[section.id] || [])[0] ||
                                      section.value ||
                                      ""
                                    }
                                    onChange={(e) => {
                                      setSelectedOptions((prev) => ({
                                        ...prev,
                                        [section.id]: [e.target.value],
                                      }));
                                    }}
                                    className="w-full border-2 border-gray-300 rounded-xl px-5 py-3.5 text-lg font-medium bg-white shadow-md hover:shadow-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] cursor-pointer transition-all duration-200"
                                  >
                                    <option value="">اختر القيمة</option>
                                    {section.options.map((opt, optIndex) => {
                                      const optionObj =
                                        typeof opt === "string"
                                          ? {
                                              value: opt,
                                              label: opt,
                                              price: "",
                                            }
                                          : opt;
                                      return (
                                        <option
                                          key={optIndex}
                                          value={optionObj.value}
                                        >
                                          {optionObj.label || optionObj.value}
                                          {optionObj.price &&
                                            String(optionObj.price).trim() !==
                                              "" &&
                                            ` - ${optionObj.price} ريال`}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              </div>
                            )}

                          {/* Radio Content - Interactive */}
                          {section.type === "radio" &&
                            section.options &&
                            Array.isArray(section.options) &&
                            section.options.length > 0 && (
                              <div className="mt-4 flex justify-center">
                                <div className="w-full max-w-md space-y-3">
                                  {section.options.map((opt, optIndex) => {
                                    const optionObj =
                                      typeof opt === "string"
                                        ? { value: opt, label: opt, price: "" }
                                        : opt;
                                    const isSelected =
                                      (selectedOptions[section.id] || [])[0] ===
                                      optionObj.value;
                                    return (
                                      <label
                                        key={optIndex}
                                        onClick={(e) => {
                                          // Prevent default behavior to handle deselection
                                          if (isSelected) {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setSelectedOptions((prev) => ({
                                              ...prev,
                                              [section.id]: [],
                                            }));
                                          }
                                        }}
                                        className={`flex items-center justify-between gap-4 p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                                          isSelected
                                            ? "border-[hsl(173,100%,25%)] bg-[hsl(173,100%,95%)] shadow-md"
                                            : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 hover:shadow-sm"
                                        }`}
                                      >
                                        <div className="flex items-center gap-3 flex-1">
                                          <span className="text-gray-800 text-base font-medium">
                                            {optionObj.label || optionObj.value}
                                            {optionObj.price &&
                                              String(optionObj.price).trim() !==
                                                "" && (
                                                <span className="text-[hsl(173,100%,25%)] font-semibold mr-2">
                                                  {" "}
                                                  - {optionObj.price} ريال
                                                </span>
                                              )}
                                          </span>
                                        </div>
                                        <input
                                          type="radio"
                                          name={`radio-${section.id}`}
                                          value={optionObj.value}
                                          checked={isSelected}
                                          onChange={(e) => {
                                            setSelectedOptions((prev) => ({
                                              ...prev,
                                              [section.id]: [e.target.value],
                                            }));
                                          }}
                                          className="w-5 h-5 text-[hsl(173,100%,25%)] cursor-pointer flex-shrink-0"
                                        />
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                          {/* Checkbox Content - Interactive */}
                          {section.type === "checkbox" &&
                            section.options &&
                            Array.isArray(section.options) &&
                            section.options.length > 0 && (
                              <div className="mt-4 flex justify-center">
                                <div className="w-full max-w-md space-y-2">
                                  {section.options.map((opt, optIndex) => {
                                    const optionObj =
                                      typeof opt === "string"
                                        ? { value: opt, label: opt, price: "" }
                                        : opt;
                                    const selectedValues =
                                      selectedOptions[section.id] || [];
                                    const isSelected = selectedValues.includes(
                                      optionObj.value
                                    );
                                    return (
                                      <label
                                        key={optIndex}
                                        className={`flex items-center gap-3 p-3 bg-gray-100 rounded-lg cursor-pointer transition-colors ${
                                          isSelected
                                            ? "bg-[hsl(173,100%,20%)] bg-opacity-10"
                                            : "hover:bg-gray-200"
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={(e) => {
                                            const currentValues =
                                              selectedOptions[section.id] || [];
                                            if (e.target.checked) {
                                              setSelectedOptions((prev) => ({
                                                ...prev,
                                                [section.id]: [
                                                  ...currentValues,
                                                  optionObj.value,
                                                ],
                                              }));
                                            } else {
                                              setSelectedOptions((prev) => ({
                                                ...prev,
                                                [section.id]:
                                                  currentValues.filter(
                                                    (v) => v !== optionObj.value
                                                  ),
                                              }));
                                            }
                                          }}
                                          className="w-4 h-4 text-[hsl(173,100%,25%)] cursor-pointer"
                                        />
                                        <span className="flex-1 text-[hsl(173,100%,25%)]">
                                          {optionObj.label || optionObj.value}
                                          {optionObj.price &&
                                            String(optionObj.price).trim() !==
                                              "" && (
                                              <span className="text-sm text-[hsl(173,100%,25%)] mr-1">
                                                {" "}
                                                - {optionObj.price} ريال
                                              </span>
                                            )}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                          {/* List Content */}
                          {section.type === "list" &&
                            section.listItems &&
                            Array.isArray(section.listItems) &&
                            section.listItems.length > 0 && (
                              <ul className="list-disc list-inside space-y-3 text-gray-700">
                                {section.listItems
                                  .filter(
                                    (item) =>
                                      item !== null && item !== undefined
                                  )
                                  .map((item, itemIndex) => {
                                    // Handle both string and object formats
                                    let itemObj;
                                    if (typeof item === "string") {
                                      itemObj = {
                                        value: item,
                                        label: item,
                                        price: "",
                                      };
                                    } else if (
                                      typeof item === "object" &&
                                      item !== null
                                    ) {
                                      itemObj = {
                                        value: item.value || "",
                                        label: item.label || item.value || "",
                                        price: item.price || "",
                                      };
                                    } else {
                                      return null;
                                    }

                                    const label = String(
                                      itemObj.label ||
                                        itemObj.value ||
                                        "عنصر بدون نص"
                                    ).trim();
                                    const priceStr = itemObj.price
                                      ? String(itemObj.price).trim()
                                      : "";
                                    const price =
                                      priceStr !== "" ? priceStr : null;

                                    if (!label) return null;

                                    return (
                                      <li
                                        key={itemIndex}
                                        className="text-lg leading-relaxed"
                                      >
                                        {price
                                          ? `${label}-${price} ريال`
                                          : label}
                                      </li>
                                    );
                                  })
                                  .filter((item) => item !== null)}
                              </ul>
                            )}

                          {/* Gallery Content */}
                          {section.type === "gallery" &&
                            section.galleryImages &&
                            section.galleryImages.length > 0 && (
                              <div className="mt-6 flex justify-center">
                                <div
                                  className="relative w-full max-w-2xl mx-auto"
                                  onMouseEnter={() => {
                                    // Pause auto-play on hover
                                    if (section.galleryImages.length > 1) {
                                      setPausedGalleries((prev) => ({
                                        ...prev,
                                        [section.id]: true,
                                      }));
                                    }
                                  }}
                                  onMouseLeave={() => {
                                    // Resume auto-play when mouse leaves
                                    if (section.galleryImages.length > 1) {
                                      setPausedGalleries((prev) => ({
                                        ...prev,
                                        [section.id]: false,
                                      }));
                                    }
                                  }}
                                >
                                  {/* Main Image Display */}
                                  <div className="relative w-full h-64 md:h-80 rounded-xl overflow-hidden shadow-2xl bg-gradient-to-br from-gray-100 to-gray-200 border-4 border-white">
                                    <motion.img
                                      key={galleryIndices[section.id] || 0}
                                      src={
                                        section.galleryImages[
                                          galleryIndices[section.id] || 0
                                        ]?.url
                                      }
                                      alt={`Gallery ${
                                        (galleryIndices[section.id] || 0) + 1
                                      }`}
                                      className="w-full h-full object-contain"
                                      initial={{ opacity: 0, scale: 0.95 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      exit={{ opacity: 0, scale: 0.95 }}
                                      transition={{ duration: 0.4 }}
                                    />

                                    {/* Image Counter */}
                                    {section.galleryImages.length > 1 && (
                                      <div className="absolute top-3 left-3 bg-black/60 text-white px-3 py-1 rounded-full text-sm font-semibold backdrop-blur-sm">
                                        {(galleryIndices[section.id] || 0) + 1}{" "}
                                        / {section.galleryImages.length}
                                      </div>
                                    )}

                                    {/* Navigation Buttons */}
                                    {section.galleryImages.length > 1 && (
                                      <>
                                        {/* Previous Button */}
                                        <button
                                          onClick={() => {
                                            // Pause auto-play temporarily
                                            setPausedGalleries((prev) => ({
                                              ...prev,
                                              [section.id]: true,
                                            }));
                                            const currentIndex =
                                              galleryIndices[section.id] || 0;
                                            const newIndex =
                                              currentIndex === 0
                                                ? section.galleryImages.length -
                                                  1
                                                : currentIndex - 1;
                                            setGalleryIndices({
                                              ...galleryIndices,
                                              [section.id]: newIndex,
                                            });
                                            // Resume after 5 seconds
                                            setTimeout(() => {
                                              setPausedGalleries((prev) => ({
                                                ...prev,
                                                [section.id]: false,
                                              }));
                                            }, 5000);
                                          }}
                                          className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-[hsl(173,100%,25%)] p-2 md:p-3 rounded-full shadow-xl transition-all duration-300 hover:scale-125 hover:shadow-2xl cursor-pointer z-10 border-2 border-[hsl(173,100%,25%)]/20"
                                          aria-label="الصورة السابقة"
                                        >
                                          <FaChevronLeft className="text-lg md:text-xl" />
                                        </button>

                                        {/* Next Button */}
                                        <button
                                          onClick={() => {
                                            // Pause auto-play temporarily
                                            setPausedGalleries((prev) => ({
                                              ...prev,
                                              [section.id]: true,
                                            }));
                                            const currentIndex =
                                              galleryIndices[section.id] || 0;
                                            const newIndex =
                                              currentIndex ===
                                              section.galleryImages.length - 1
                                                ? 0
                                                : currentIndex + 1;
                                            setGalleryIndices({
                                              ...galleryIndices,
                                              [section.id]: newIndex,
                                            });
                                            // Resume after 5 seconds
                                            setTimeout(() => {
                                              setPausedGalleries((prev) => ({
                                                ...prev,
                                                [section.id]: false,
                                              }));
                                            }, 5000);
                                          }}
                                          className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-[hsl(173,100%,25%)] p-2 md:p-3 rounded-full shadow-xl transition-all duration-300 hover:scale-125 hover:shadow-2xl cursor-pointer z-10 border-2 border-[hsl(173,100%,25%)]/20"
                                          aria-label="الصورة التالية"
                                        >
                                          <FaChevronRight className="text-lg md:text-xl" />
                                        </button>
                                      </>
                                    )}
                                  </div>

                                  {/* Bullet Navigation (Dots) */}
                                  {section.galleryImages.length > 1 && (
                                    <div className="flex justify-center gap-2 mt-4">
                                      {section.galleryImages.map(
                                        (image, imgIndex) => (
                                          <button
                                            key={imgIndex}
                                            onClick={() => {
                                              // Pause auto-play temporarily
                                              setPausedGalleries((prev) => ({
                                                ...prev,
                                                [section.id]: true,
                                              }));
                                              setGalleryIndices({
                                                ...galleryIndices,
                                                [section.id]: imgIndex,
                                              });
                                              // Resume after 5 seconds
                                              setTimeout(() => {
                                                setPausedGalleries((prev) => ({
                                                  ...prev,
                                                  [section.id]: false,
                                                }));
                                              }, 5000);
                                            }}
                                            className={`w-2.5 h-2.5 md:w-3 md:h-3 rounded-full transition-all duration-300 ${
                                              (galleryIndices[section.id] ||
                                                0) === imgIndex
                                                ? "bg-[hsl(173,100%,25%)] scale-150 shadow-lg"
                                                : "bg-gray-400 hover:bg-gray-600 hover:scale-125"
                                            }`}
                                            aria-label={`انتقل إلى الصورة ${
                                              imgIndex + 1
                                            }`}
                                          />
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                          {/* Testimonials Content */}
                          {section.type === "testimonials" &&
                            section.testimonials &&
                            section.testimonials.length > 0 && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                                {section.testimonials.map(
                                  (testimonial, index) => (
                                    <div
                                      key={testimonial.id || index}
                                      className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-lg shadow-md border border-gray-200"
                                    >
                                      <div className="flex items-center gap-4 mb-4">
                                        {testimonial.image && (
                                          <img
                                            src={testimonial.image}
                                            alt={testimonial.name}
                                            className="w-16 h-16 object-cover rounded-full border-2 border-[hsl(173,100%,25%)]"
                                          />
                                        )}
                                        <div>
                                          <h4 className="font-bold text-lg text-gray-800">
                                            {testimonial.name}
                                          </h4>
                                          <div className="flex items-center gap-1 mt-1">
                                            {(() => {
                                              const rating = testimonial.rating;
                                              let ratingNum = 5;
                                              if (
                                                rating !== null &&
                                                rating !== undefined
                                              ) {
                                                ratingNum =
                                                  typeof rating === "number"
                                                    ? rating
                                                    : parseInt(
                                                        String(rating),
                                                        10
                                                      );
                                                if (
                                                  isNaN(ratingNum) ||
                                                  ratingNum < 1
                                                )
                                                  ratingNum = 5;
                                                if (ratingNum > 5)
                                                  ratingNum = 5;
                                              }
                                              return Array.from({
                                                length: ratingNum,
                                              }).map((_, i) => (
                                                <FaStar
                                                  key={i}
                                                  className="text-yellow-400 text-sm"
                                                />
                                              ));
                                            })()}
                                          </div>
                                        </div>
                                      </div>
                                      <p className="text-gray-700 leading-relaxed text-base">
                                        {testimonial.text}
                                      </p>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                        </div>
                      </ScrollFadeIn>
                    );
                  })}
              </div>
            )}

          {/* Price and Book Now Button */}
          <ScrollFadeIn delay={0.3}>
            <div className="mt-12 bg-white p-8 rounded-lg shadow-md">
              <div className="flex flex-col items-center gap-6">
                {/* Price */}
                <motion.div
                  className="text-center"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                >
                  <h3 className="text-2xl font-semibold text-gray-800 mb-3">
                    السعر
                  </h3>
                  {(() => {
                    // Calculate base total without discount
                    let baseTotal = parseOptionPrice(product.price);
                    if (product.customContentSections) {
                      product.customContentSections.forEach((section) => {
                        if (
                          section.type === "checkbox" &&
                          section.options &&
                          Array.isArray(section.options)
                        ) {
                          const sectionSelectedOptions =
                            selectedOptions[section.id] || [];
                          section.options.forEach((opt) => {
                            const optionObj =
                              typeof opt === "string"
                                ? { value: opt, label: opt, price: "" }
                                : opt;
                            if (
                              sectionSelectedOptions.includes(optionObj.value)
                            ) {
                              baseTotal += parseOptionPrice(
                                optionObj.price || 0
                              );
                            }
                          });
                        } else if (
                          section.type === "radio" &&
                          section.options &&
                          Array.isArray(section.options)
                        ) {
                          const sectionSelectedOptions =
                            selectedOptions[section.id] || [];
                          if (sectionSelectedOptions.length > 0) {
                            const selectedValue = sectionSelectedOptions[0];
                            section.options.forEach((opt) => {
                              const optionObj =
                                typeof opt === "string"
                                  ? { value: opt, label: opt, price: "" }
                                  : opt;
                              if (optionObj.value === selectedValue) {
                                baseTotal += parseOptionPrice(
                                  optionObj.price || 0
                                );
                              }
                            });
                          }
                        } else if (
                          section.type === "select" &&
                          section.options &&
                          Array.isArray(section.options)
                        ) {
                          const sectionSelectedOptions =
                            selectedOptions[section.id] || [];
                          const selectedValue =
                            sectionSelectedOptions.length > 0
                              ? sectionSelectedOptions[0]
                              : section.value;
                          if (selectedValue) {
                            section.options.forEach((opt) => {
                              const optionObj =
                                typeof opt === "string"
                                  ? { value: opt, label: opt, price: "" }
                                  : opt;
                              if (optionObj.value === selectedValue) {
                                baseTotal += parseOptionPrice(
                                  optionObj.price || 0
                                );
                              }
                            });
                          }
                        }
                      });
                    }

                    // Check if there's a discount
                    const hasDiscount =
                      product.hasDiscount &&
                      product.discountValue &&
                      totalPrice < baseTotal;

                    if (
                      hasDiscount ||
                      (product.salePrice && product.salePrice !== product.price)
                    ) {
                      return (
                        <div className="space-y-2">
                          <div className="text-gray-500 line-through text-xl">
                            {baseTotal} ريال
                          </div>
                          <div className="text-4xl font-bold text-[hsl(173,100%,25%)]">
                            {totalPrice} ريال
                          </div>
                        </div>
                      );
                    } else {
                      return (
                        <div className="text-4xl font-bold text-[hsl(173,100%,25%)]">
                          {totalPrice} ريال
                        </div>
                      );
                    }
                  })()}
                </motion.div>

                {/* Book Now Button */}
                <motion.button
                  onClick={handleBookNow}
                  className="cursor-pointer bg-[hsl(173,100%,25%)] text-white py-3 px-12 md:w-[400px] rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors font-semibold text-lg"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                >
                  احجز الآن
                </motion.button>
              </div>
            </div>
          </ScrollFadeIn>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <UmrahBookingModal
          isOpen={showBookingModal}
          onClose={() => setShowBookingModal(false)}
          product={{
            id: product.id,
            name: product.name,
            description: product.description,
            price: totalPrice,
            basePrice: parseOptionPrice(product.price),
            image:
              product.images?.[0]?.url || "https://via.placeholder.com/300x200",
            selectedOptions: [],
            containerType: product.category,
            customFields: product.customFields || [],
          }}
          category={product.category}
        />
      )}
    </>
  );
};

export default UmrahPackageDetails;
