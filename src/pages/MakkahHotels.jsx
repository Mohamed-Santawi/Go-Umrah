import { useState, useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import HotelCard from "../components/HotelCard";
import { FaWifi, FaParking, FaSwimmingPool, FaUtensils } from "react-icons/fa";
import { Link } from "react-router-dom";
import {
  FaStar,
  FaMapMarkerAlt,
  FaSpa,
  FaDumbbell,
  FaConciergeBell,
  FaBusAlt,
  FaSearch,
  FaCalendarAlt,
  FaUsers,
  FaExclamationTriangle,
} from "react-icons/fa";
import { searchHotels, generateMockHotels } from "../services/hotelApi";
import makkah1 from "../assets/hotels/makkah1.jpg";
import makkah2 from "../assets/hotels/makkah2.jpg";
import makkah3 from "../assets/hotels/makkah3.jpg";
import makkah4 from "../assets/hotels/makkah4.jpg";
import makkah5 from "../assets/hotels/makkah5.webp";
import makkah6 from "../assets/hotels/makkah6.jpg";

const MakkahHotels = () => {
  const [searchFilters, setSearchFilters] = useState({
    location: "makkah",
    checkIn: "",
    checkOut: "",
    guests: 2,
  });
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [apiSource, setApiSource] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  // Default hotels data (fallback)
  const defaultHotelImages = [makkah1, makkah2, makkah3, makkah4, makkah5, makkah6];
  
  const getDefaultHotels = () => [
    {
      id: 1,
      name: "فندق مكة هيلتون",
      location: searchFilters.location === "makkah" ? "مكة المكرمة - حي العزيزية" : "المدينة المنورة - حي العوالي",
      rating: 4.8,
      price: "1,200 ريال",
      image: makkah1,
      amenities: [
        { name: "واي فاي", icon: <FaWifi /> },
        { name: "موقف سيارات", icon: <FaParking /> },
        { name: "مسبح", icon: <FaSwimmingPool /> },
        { name: "مطعم", icon: <FaUtensils /> },
      ],
    },
    {
      id: 2,
      name: "فندق روتانا",
      location: searchFilters.location === "makkah" ? "مكة المكرمة - حي العزيزية" : "المدينة المنورة - حي العوالي",
      rating: 4.7,
      price: "1,500 ريال",
      image: makkah2,
      amenities: [
        { name: "واي فاي", icon: <FaWifi /> },
        { name: "موقف سيارات", icon: <FaParking /> },
        { name: "مسبح", icon: <FaSwimmingPool /> },
        { name: "مطعم", icon: <FaUtensils /> },
      ],
    },
    {
      id: 3,
      name: "فندق شيراتون",
      location: searchFilters.location === "makkah" ? "مكة المكرمة - حي العزيزية" : "المدينة المنورة - حي العوالي",
      rating: 4.6,
      price: "1,800 ريال",
      image: makkah3,
      amenities: [
        { name: "واي فاي", icon: <FaWifi /> },
        { name: "موقف سيارات", icon: <FaParking /> },
        { name: "مسبح", icon: <FaSwimmingPool /> },
        { name: "مطعم", icon: <FaUtensils /> },
      ],
    },
    {
      id: 4,
      name: "فندق ماريوت",
      location: searchFilters.location === "makkah" ? "مكة المكرمة - حي العزيزية" : "المدينة المنورة - حي العوالي",
      rating: 4.9,
      price: "2,000 ريال",
      image: makkah4,
      amenities: [
        { name: "واي فاي", icon: <FaWifi /> },
        { name: "موقف سيارات", icon: <FaParking /> },
        { name: "مسبح", icon: <FaSwimmingPool /> },
        { name: "مطعم", icon: <FaUtensils /> },
      ],
    },
    {
      id: 5,
      name: "فندق ميلينيوم",
      location: searchFilters.location === "makkah" ? "مكة المكرمة - حي العزيزية" : "المدينة المنورة - حي العوالي",
      rating: 4.8,
      price: "2,500 ريال",
      image: makkah5,
      amenities: [
        { name: "واي فاي", icon: <FaWifi /> },
        { name: "موقف سيارات", icon: <FaParking /> },
        { name: "مسبح", icon: <FaSwimmingPool /> },
        { name: "مطعم", icon: <FaUtensils /> },
      ],
    },
    {
      id: 6,
      name: "فندق أبراج الكسوة",
      location: searchFilters.location === "makkah" ? "مكة المكرمة - حي العزيزية" : "المدينة المنورة - حي العوالي",
      rating: 4.9,
      price: "3,000 ريال",
      image: makkah6,
      amenities: [
        { name: "واي فاي", icon: <FaWifi /> },
        { name: "موقف سيارات", icon: <FaParking /> },
        { name: "مسبح", icon: <FaSwimmingPool /> },
        { name: "مطعم", icon: <FaUtensils /> },
      ],
    },
  ];

  const amenities = [
    { icon: <FaWifi />, title: "واي فاي مجاني" },
    { icon: <FaUtensils />, title: "مطاعم متنوعة" },
    { icon: <FaConciergeBell />, title: "خدمة الغرف" },
    { icon: <FaParking />, title: "موقف سيارات" },
    { icon: <FaDumbbell />, title: "صالة رياضية" },
    { icon: <FaSwimmingPool />, title: "مسبح" },
    { icon: <FaSpa />, title: "سبا" },
    { icon: <FaBusAlt />, title: "خدمة النقل" },
  ];

  // Format date for API (YYYY-MM-DD)
  const formatDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  };

  // Search hotels using real API or mock data
  const searchHotelsAPI = async () => {
    if (!searchFilters.checkIn || !searchFilters.checkOut) {
      setError("يرجى اختيار تاريخ الوصول والمغادرة");
      return;
    }

    setLoading(true);
    setError("");
    setApiSource("");
    setHasSearched(true);

    try {
      console.log("بدء البحث عن الفنادق...", searchFilters);
      
      // Try to use real API first
      const result = await searchHotels(searchFilters);
      
      if (result && result.hotels && result.hotels.length > 0) {
        // Add default amenities and fallback images
        const processedHotels = result.hotels.map((hotel, index) => ({
          ...hotel,
          image: hotel.image || defaultHotelImages[index % defaultHotelImages.length],
          amenities: hotel.amenities?.length > 0 ? hotel.amenities.map(amenity => ({
            name: amenity,
            icon: getAmenityIcon(amenity)
          })) : [
            { name: "واي فاي", icon: <FaWifi /> },
            { name: "موقف سيارات", icon: <FaParking /> },
            { name: "مسبح", icon: <FaSwimmingPool /> },
            { name: "مطعم", icon: <FaUtensils /> },
          ]
        }));
        
        setHotels(processedHotels);
        setApiSource(result.source);
        setError("");
      } else {
        throw new Error("لا توجد نتائج");
      }
      
    } catch (error) {
      console.error('خطأ في API:', error);
      
      // Fallback to mock data
      console.log("استخدام البيانات التجريبية...");
      const mockHotels = generateMockHotels(searchFilters);
      const processedMockHotels = mockHotels.map((hotel, index) => ({
        ...hotel,
        image: defaultHotelImages[index % defaultHotelImages.length],
        amenities: [
          { name: "واي فاي", icon: <FaWifi /> },
          { name: "موقف سيارات", icon: <FaParking /> },
          { name: "مسبح", icon: <FaSwimmingPool /> },
          { name: "مطعم", icon: <FaUtensils /> },
        ]
      }));
      
      setHotels(processedMockHotels);
      setApiSource("تجريبي");
      setError("تم استخدام بيانات تجريبية. لاستخدام البيانات الفعلية، يرجى إعداد مفاتيح API.");
    } finally {
      setLoading(false);
    }
  };

  // Get icon for amenity
  const getAmenityIcon = (amenityName) => {
    const iconMap = {
      'wifi': <FaWifi />,
      'parking': <FaParking />,
      'pool': <FaSwimmingPool />,
      'restaurant': <FaUtensils />,
      'gym': <FaDumbbell />,
      'spa': <FaSpa />,
      'service': <FaConciergeBell />,
      'transport': <FaBusAlt />,
    };
    
    const lowerName = amenityName.toLowerCase();
    if (lowerName.includes('wifi') || lowerName.includes('internet')) return iconMap.wifi;
    if (lowerName.includes('parking') || lowerName.includes('موقف')) return iconMap.parking;
    if (lowerName.includes('pool') || lowerName.includes('مسبح')) return iconMap.pool;
    if (lowerName.includes('restaurant') || lowerName.includes('مطعم')) return iconMap.restaurant;
    if (lowerName.includes('gym') || lowerName.includes('رياضة')) return iconMap.gym;
    if (lowerName.includes('spa') || lowerName.includes('سبا')) return iconMap.spa;
    if (lowerName.includes('service') || lowerName.includes('خدمة')) return iconMap.service;
    if (lowerName.includes('transport') || lowerName.includes('نقل')) return iconMap.transport;
    
    return <FaWifi />; // Default icon
  };

  // Calculate number of nights
  const calculateNights = () => {
    if (!searchFilters.checkIn || !searchFilters.checkOut) return 0;
    const checkIn = new Date(searchFilters.checkIn);
    const checkOut = new Date(searchFilters.checkOut);
    const diffTime = Math.abs(checkOut - checkIn);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Initialize with default hotels
  useEffect(() => {
    // Don't load default hotels anymore, wait for user search
    if (!hasSearched) {
      setHotels([]);
    }
  }, [searchFilters.location, hasSearched]);

  const handleFilterChange = (key, value) => {
    setSearchFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];
  
  // Get minimum checkout date (day after checkin)
  const getMinCheckOut = () => {
    if (!searchFilters.checkIn) return today;
    const checkInDate = new Date(searchFilters.checkIn);
    checkInDate.setDate(checkInDate.getDate() + 1);
    return checkInDate.toISOString().split('T')[0];
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="px-4 py-12 mx-auto mt-12 max-w-7xl sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-12">
          <h1 className="text-4xl font-bold text-gray-900">
            {searchFilters.location === "makkah" ? "فنادق مكة المكرمة" : "فنادق المدينة المنورة"}
          </h1>
        </div>

        {/* Advanced Search Section */}
        <div className="p-8 mb-8 bg-white rounded-lg shadow-lg">
          <h2 className="mb-6 text-2xl font-bold text-center text-gray-800">
            ابحث عن فندقك المثالي
          </h2>
          
          {error && (
            <div className="p-4 mb-4 text-red-700 bg-red-100 border border-red-400 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 mb-6 md:grid-cols-2 lg:grid-cols-5">
            {/* Location Selection */}
            <div className="space-y-2">
              <label className="flex items-center text-sm font-medium text-gray-700">
                <FaMapMarkerAlt className="ml-2 text-[#0c8a4d]" />
                الوجهة
              </label>
              <select
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                value={searchFilters.location}
                onChange={(e) => handleFilterChange("location", e.target.value)}
              >
                <option value="makkah">مكة المكرمة</option>
                <option value="madinah">المدينة المنورة</option>
              </select>
            </div>

            {/* Check-in Date */}
            <div className="space-y-2">
              <label className="flex items-center text-sm font-medium text-gray-700">
                <FaCalendarAlt className="ml-2 text-[#0c8a4d]" />
                تاريخ الوصول
              </label>
              <input
                type="date"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                value={searchFilters.checkIn}
                min={today}
                onChange={(e) => handleFilterChange("checkIn", e.target.value)}
              />
            </div>

            {/* Check-out Date */}
            <div className="space-y-2">
              <label className="flex items-center text-sm font-medium text-gray-700">
                <FaCalendarAlt className="ml-2 text-[#0c8a4d]" />
                تاريخ المغادرة
              </label>
              <input
                type="date"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                value={searchFilters.checkOut}
                min={getMinCheckOut()}
                onChange={(e) => handleFilterChange("checkOut", e.target.value)}
              />
            </div>

            {/* Number of Guests */}
            <div className="space-y-2">
              <label className="flex items-center text-sm font-medium text-gray-700">
                <FaUsers className="ml-2 text-[#0c8a4d]" />
                عدد الأفراد
              </label>
              <select
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                value={searchFilters.guests}
                onChange={(e) => handleFilterChange("guests", parseInt(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map(num => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? "فرد" : "أفراد"}
                  </option>
                ))}
              </select>
            </div>

            {/* Search Button */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-transparent">
                البحث
              </label>
              <button
                onClick={searchHotelsAPI}
                disabled={loading}
                className="w-full bg-[#0c8a4d] text-white px-6 py-3 rounded-lg hover:bg-[#0a6e3d] transition-colors duration-300 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-b-2 border-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    <FaSearch className="ml-2" />
                    بحث
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Tips */}
          <div className="p-4 rounded-lg bg-gray-50">
            <p className="text-sm text-center text-gray-600">
              💡 نصيحة: احجز مبكراً للحصول على أفضل الأسعار والخيارات المتاحة
            </p>
            {apiSource && (
              <p className="mt-2 text-xs text-center text-gray-500">
                مصدر البيانات: {apiSource}
              </p>
            )}
          </div>
        </div>

        {/* API Status Alert */}
        {error && (
          <div className="flex items-center p-4 mb-6 text-yellow-700 bg-yellow-100 border border-yellow-400 rounded-lg">
            <FaExclamationTriangle className="ml-2 text-lg" />
            <span>{error}</span>
          </div>
        )}

        {/* Results Summary */}
        {hotels.length > 0 && (
          <div className="mb-6">
            <p className="text-lg text-gray-700">
              تم العثور على <span className="font-bold text-[#0c8a4d]">{hotels.length}</span> فندق
              {searchFilters.checkIn && searchFilters.checkOut && (
                <span className="mr-2 text-sm text-gray-500">
                  من {new Date(searchFilters.checkIn).toLocaleDateString('ar-SA')} إلى {new Date(searchFilters.checkOut).toLocaleDateString('ar-SA')}
                  ({calculateNights()} {calculateNights() === 1 ? "ليلة" : "ليال"})
                </span>
              )}
            </p>
          </div>
        )}

        {/* Amenities Section */}
        <div className="mb-12">
          <h2 className="mb-6 text-2xl font-bold text-center text-gray-900">
            خدمات الفنادق
          </h2>
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {amenities.map((amenity, index) => (
              <div
                key={index}
                className="p-6 text-center transition-shadow bg-white border border-gray-100 rounded-lg hover:shadow-lg"
              >
                <div className="text-4xl text-[#0c8a4d] mb-4 flex justify-center">
                  {amenity.icon}
                </div>
                <h4 className="text-lg font-semibold text-gray-900">
                  {amenity.title}
                </h4>
              </div>
            ))}
          </div>
        </div>

        {/* Hotels Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#0c8a4d]"></div>
            <span className="mr-4 text-lg text-gray-600">جاري البحث عن الفنادق...</span>
          </div>
        ) : hotels.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {hotels.map((hotel) => (
              <HotelCard key={hotel.id} hotel={hotel} />
            ))}
          </div>
        ) : hasSearched ? (
          <div className="py-20 text-center">
            <FaMapMarkerAlt className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="mb-2 text-xl font-semibold text-gray-600">
              لم يتم العثور على فنادق
            </h3>
            <p className="mb-4 text-gray-500">
              جرب تغيير معايير البحث أو التواريخ
            </p>
            <button
              onClick={searchHotelsAPI}
              className="px-6 py-3 bg-[#0c8a4d] text-white rounded-lg hover:bg-[#0a6e3d] transition-colors duration-300"
            >
              ابحث مرة أخرى
            </button>
          </div>
        ) : (
          <div className="py-20 text-center">
            <FaSearch className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="mb-2 text-xl font-semibold text-gray-600">
              ابدأ البحث عن فندقك المثالي
            </h3>
            <p className="mb-4 text-gray-500">
              اختر التواريخ والمعايير أعلاه ثم اضغط على "بحث"
            </p>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default MakkahHotels;
