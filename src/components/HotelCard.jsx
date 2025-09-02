import React from "react";
import {
  FaStar,
  FaMapMarkerAlt,
  FaWifi,
  FaParking,
  FaSwimmingPool,
  FaUtensils,
} from "react-icons/fa";
import { MdLocationOn } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion"; // eslint-disable-line no-unused-vars

import { scrollAnimationVariants } from "../utils/useScrollAnimation";

const HotelCard = ({ hotel, nights = 1, checkIn, checkOut, roomCounts }) => {
  const navigate = useNavigate();

  // Debug log
  console.log("[DEBUG] HotelCard hotel:", hotel);
  console.log("[DEBUG] HotelCard options field:", hotel?.options);
  if (!hotel.imageUrl) {
    console.warn("[DEBUG] HotelCard: No imageUrl for hotel", hotel.name, hotel);
  } else {
    console.log("[DEBUG] HotelCard: imageUrl:", hotel.imageUrl);
  }

  // Calculate total and per-night price based on props
  // Prefer detailed pricing breakdown if provided

  let totalPrice = hotel.price || 0;

  // Options selection state (multi-select)
  const [selectedOptionIndexes, setSelectedOptionIndexes] = React.useState([]);

  const availableOptions = Array.isArray(hotel.options) ? hotel.options : [];
  console.log(
    "[DEBUG] HotelCard availableOptions:",
    availableOptions,
    "length:",
    availableOptions.length,
    "for hotel:",
    hotel?.id,
    hotel?.name
  );

  const selectedOptions = selectedOptionIndexes
    .map((idx) => availableOptions[idx])
    .filter(Boolean)
    .map((opt) => ({ name: opt.name, price: Number(opt.price) || 0 }));

  const extraOptionsTotal = selectedOptions.reduce(
    (sum, opt) => sum + (Number(opt.price) || 0),
    0
  );

  const displayedTotal = (Number(totalPrice) || 0) + extraOptionsTotal;

  // Weekend breakdown calculation for display
  const [breakdown, setBreakdown] = React.useState(null);
  React.useEffect(() => {
    try {
      if (!hotel.weekendEnabled || !hotel.pricingDetails || nights <= 0) {
        setBreakdown(null);
        return;
      }

      const {
        normalNights,
        weekendNights,
        normalPricePerNight,
        weekendPricePerNight,
      } = hotel.pricingDetails;

      setBreakdown({
        normalNights,
        weekendNights,
        normalPricePerNight,
        weekendPricePerNight,
        optionsTotal: extraOptionsTotal,
      });
    } catch (e) {
      console.warn("[DEBUG] breakdown calc error:", e);
      setBreakdown(null);
    }
  }, [hotel.weekendEnabled, hotel.pricingDetails, nights, extraOptionsTotal]);

  // Get amenity icon based on name
  const getAmenityIcon = (amenityName) => {
    const iconMap = {
      "واي فاي": <FaWifi />,
      "موقف سيارات": <FaParking />,
      مسبح: <FaSwimmingPool />,
      مطعم: <FaUtensils />,
    };
    return iconMap[amenityName] || <FaWifi />;
  };

  const toggleOption = (index) => {
    setSelectedOptionIndexes((prev) => {
      if (prev.includes(index)) return prev.filter((i) => i !== index);
      return [...prev, index];
    });
  };

  const handleBookNowClick = () => {
    // Store hotel booking data in session storage
    const bookingData = {
      productId: hotel.id,
      productName: hotel.name,
      productType: "hotel",
      basePrice: hotel.pricePerNight || hotel.price || 0,
      totalPrice: displayedTotal, // Includes selected options
      originalPrice: hotel.originalPrice,
      discountInfo: hotel.discountInfo,
      nights: nights,
      checkInDate: checkIn || hotel.checkIn, // pass-through if available
      checkOutDate: checkOut || hotel.checkOut,
      hotelData: {
        name: hotel.name,
        location: hotel.location,
        rating: hotel.rating,
        amenities: hotel.amenities,
        address: hotel.address,
        description: hotel.description,
        imageUrl: hotel.imageUrl,
        roomPrices: hotel.roomPrices,
        weekendEnabled: hotel.weekendEnabled,
        weekendDays: hotel.weekendDays,
        weekendPrices: hotel.weekendPrices,
        pricingDetails: hotel.pricingDetails,
        roomCounts: roomCounts,
        distanceToHaram: hotel.distanceToHaram,
      },
      selectedOptions: selectedOptions.map((opt) => ({
        name: opt.name,
        label: opt.name,
        price: Number(opt.price) || 0,
      })),
      createdAt: new Date().toISOString(),
    };

    sessionStorage.setItem("checkoutData", JSON.stringify(bookingData));
    navigate(`/checkout/${hotel.id}`);
  };

  return (
    <motion.div
      className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300"
      variants={scrollAnimationVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      custom={0}
    >
      <div className="relative">
        <img
          src={hotel.imageUrl}
          alt={hotel.name}
          className="w-full h-48 object-cover"
        />
        <motion.div
          className="absolute top-10 right-4 bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded-full"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
        >
          {hotel.rating} <FaStar className="inline-block ml-1" />
        </motion.div>
        {hotel.distanceToHaram && (
          <motion.div
            className="absolute top-2 right-3 bg-[hsl(173,100%,25%)] text-white px-2 py-1 rounded-full text-xs"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
          >
            {hotel.distanceToHaram} كم من الحرم
          </motion.div>
        )}
      </div>

      <div className="p-6">
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-semibold text-[hsl(173,100%,25%)]">
            {hotel.name}
          </h3>
          <div className="flex items-center">
            <FaStar className="text-yellow-400 ml-1" />
            <span className="text-sm font-bold text-[hsl(173,100%,25%)]">
              {hotel.rating}
            </span>
          </div>
        </div>

        <div className="flex items-center text-gray-600 mb-4">
          <FaMapMarkerAlt className="ml-2 text-[hsl(173,100%,25%)]" />
          <span>{hotel.location}</span>
        </div>

        <div className="text-gray-600 text-sm mb-4 line-clamp-2">
          {hotel.description}
        </div>

        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-900 mb-2">
            الخدمات المتاحة:
          </h4>
          <div className="flex flex-wrap gap-2">
            {(hotel.amenities || []).map((amenity, index) => (
              <div
                key={index}
                className="flex items-center text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded"
              >
                <span className="ml-1 text-[hsl(173,100%,25%)]">
                  {getAmenityIcon(amenity)}
                </span>
                {amenity}
              </div>
            ))}
          </div>
        </div>

        {availableOptions.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-gray-900 mb-2">
              خيارات إضافية:
            </h4>
            <div className="flex flex-col gap-2">
              {availableOptions.map((opt, index) => (
                <label key={index} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedOptionIndexes.includes(index)}
                    onChange={() => toggleOption(index)}
                    className="cursor-pointer rounded border-gray-300 text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)]"
                  />
                  <span className="flex-1">{opt.name}</span>
                  <span className="text-[hsl(173,100%,25%)] font-semibold whitespace-nowrap">
                    + {Number(opt.price) || 0} ر.س
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Weekend breakdown */}
        {/* {hotel.weekendEnabled && breakdown && (
          <div className="mb-4 p-3 rounded-lg bg-gray-50 border text-sm">
            <div className="font-medium text-[hsl(173,100%,25%)] mb-2">
              تفاصيل التسعير حسب الأيام:
            </div>
            <div className="flex flex-col gap-1 text-gray-700">
              <div>
                ليالي عادية: {breakdown.normalNights} ×{" "}
                {Math.round(breakdown.normalPricePerNight)} ر.س
              </div>
              <div>
                ليالي نهاية الأسبوع (الخميس والجمعة): {breakdown.weekendNights}{" "}
                × {Math.round(breakdown.weekendPricePerNight)} ر.س
              </div>
              {extraOptionsTotal > 0 && (
                <div>
                  إجمالي خيارات إضافية: +{Math.round(extraOptionsTotal)} ر.س
                </div>
              )}
            </div>
          </div>
        )} */}

        <div className="flex justify-between items-center mt-8">
          <div className="text-left">
            <div className="text-2xl font-bold flex items-center gap-2">
              {hotel.originalPrice && hotel.originalPrice > hotel.price && (
                <span className="text-gray-400 line-through text-lg">
                  {Math.round(hotel.originalPrice)} ريال
                </span>
              )}
              <span className="text-[hsl(173,100%,25%)]">
                {Math.round(displayedTotal)} ريال
              </span>
            </div>
            <div className="text-sm text-gray-500">
              لـ {nights} {nights === 1 ? "ليلة" : "ليالي"}
            </div>
            {nights > 1 && (
              <div className="text-xs text-gray-400 flex items-center gap-2">
                {/* <span>{Math.round(pricePerNight)} ريال لليلة الواحدة</span> */}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleBookNowClick}
              className="px-3 py-2 mt-4 cursor-pointer bg-[hsl(173,100%,25%)] text-white rounded-lg font-semibold hover:bg-[hsl(173,100%,20%)] transition-colors"
            >
              احجز الآن
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default HotelCard;
