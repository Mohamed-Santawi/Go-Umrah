import { useState, useEffect, useRef } from "react";
import Header from "../components/Header";

import HotelCard from "../components/HotelCard";
import {
  FaWifi,
  FaUtensils,
  FaParking,
  FaSwimmingPool,
  FaMapMarkerAlt,
  FaSearch,
  FaCalendarAlt,
  FaUsers,
  FaUserFriends,
  FaBed,
  FaChild,
  FaUser,
} from "react-icons/fa";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FaStar,
  FaSpa,
  FaDumbbell,
  FaConciergeBell,
  FaBusAlt,
} from "react-icons/fa";

import { db } from "../firebase/config";
import { collection, getDocs } from "firebase/firestore";

const amenities = [
  { icon: <FaWifi />, title: "واي فاي مجاني" },
  { icon: <FaUtensils />, title: "مطاعم متنوعة" },
  { icon: <FaParking />, title: "موقف سيارات" },
  { icon: <FaSwimmingPool />, title: "مسبح" },
  { icon: <FaMapMarkerAlt />, title: "موقع مميز" },
  { icon: <FaSearch />, title: "سهولة البحث" },
  { icon: <FaCalendarAlt />, title: "مرونة التواريخ" },
  { icon: <FaUsers />, title: "مناسب للعائلات" },
];

const MadinahHotels = () => {
  // Set initial state from localStorage if available
  const getInitialFilters = () => {
    const saved = localStorage.getItem("hotelSearchFilters");
    return saved
      ? JSON.parse(saved)
      : { location: "madinah", checkIn: "", checkOut: "", guests: 2 };
  };
  const getInitialTravellers = () => {
    const saved = localStorage.getItem("hotelTravellers");
    return saved ? JSON.parse(saved) : { rooms: 1, adults: 2, children: 0 };
  };
  const [searchFilters, setSearchFilters] = useState(getInitialFilters);
  const [travellers, setTravellers] = useState(getInitialTravellers);
  const [adminHotels, setAdminHotels] = useState([]);
  const [adminHotelsLoading, setAdminHotelsLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [discountCode, setDiscountCode] = useState("");
  const [discountInfo, setDiscountInfo] = useState(null);
  const [discountError, setDiscountError] = useState("");
  const [travellersOpen, setTravellersOpen] = useState(false);
  const travellersRef = useRef();
  const location = useLocation();

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (travellersRef.current && !travellersRef.current.contains(e.target)) {
        setTravellersOpen(false);
      }
    }
    if (travellersOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [travellersOpen]);

  useEffect(() => {
    if (
      location.pathname === "/makkah-hotels" &&
      searchFilters.location !== "makkah"
    ) {
      setSearchFilters((prev) => ({ ...prev, location: "makkah" }));
    }
    if (
      location.pathname === "/madina-hotels" &&
      searchFilters.location !== "madinah"
    ) {
      setSearchFilters((prev) => ({ ...prev, location: "madinah" }));
    }
  }, [location.pathname]);

  const updateTravellers = (key, delta) => {
    setTravellers((t) => {
      let val = t[key] + delta;
      if (key === "rooms") val = Math.max(1, val);
      if (key === "adults") val = Math.max(1, val);
      if (key === "children") val = Math.max(0, val);
      return { ...t, [key]: val };
    });
  };

  // Persist searchFilters to localStorage
  useEffect(() => {
    localStorage.setItem("hotelSearchFilters", JSON.stringify(searchFilters));
  }, [searchFilters]);
  // Persist travellers to localStorage
  useEffect(() => {
    localStorage.setItem("hotelTravellers", JSON.stringify(travellers));
  }, [travellers]);

  useEffect(() => {
    const fetchAdminHotels = async () => {
      setAdminHotelsLoading(true);
      try {
        // Fetch from both collections to ensure we get all hotels
        const [hotelsSnapshot, adminHotelsSnapshot] = await Promise.all([
          getDocs(collection(db, "hotels")),
          getDocs(collection(db, "adminHotels")),
        ]);

        const hotelsData = [
          ...hotelsSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })),
          ...adminHotelsSnapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          })),
        ];

        setAdminHotels(hotelsData);
      } catch (error) {

      } finally {
        setAdminHotelsLoading(false);
      }
    };
    fetchAdminHotels();
  }, []);

  // Calculate number of nights
  const calculateNights = () => {
    if (!searchFilters.checkIn || !searchFilters.checkOut) return 1;
    const checkIn = new Date(searchFilters.checkIn);
    const checkOut = new Date(searchFilters.checkOut);
    const diffTime = Math.abs(checkOut - checkIn);
    return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  };
  const nights = calculateNights();

  // Filter admin hotels by location and availability
  const filteredHotels = adminHotels.filter((hotel) => {
    // First filter by location
    if (hotel.location !== searchFilters.location) {
      return false;
    }

    // Then filter by availability dates
    const { checkIn, checkOut } = searchFilters;

    // If no dates selected, show all hotels
    if (!checkIn && !checkOut) {
      return true;
    }

    // Check if hotel has availability restrictions
    const availableFrom = hotel.availableFrom;
    const availableTo = hotel.availableTo;

    // If no availability restrictions, show the hotel
    if (!availableFrom && !availableTo) {
      return true;
    }

    // If user selected check-in date, check if hotel is available
    if (checkIn) {
      if (availableFrom && new Date(checkIn) < new Date(availableFrom)) {
        return false;
      }
      if (availableTo && new Date(checkIn) > new Date(availableTo)) {
        return false;
      }
    }

    // If user selected check-out date, check if hotel is available
    if (checkOut) {
      if (availableFrom && new Date(checkOut) < new Date(availableFrom)) {
        return false;
      }
      if (availableTo && new Date(checkOut) > new Date(availableTo)) {
        return false;
      }
    }

    return true;
  });

  const today = new Date().toISOString().split("T")[0];
  const getMinCheckOut = () => {
    if (!searchFilters.checkIn) return today;
    const checkInDate = new Date(searchFilters.checkIn);
    checkInDate.setDate(checkInDate.getDate() + 1);
    return checkInDate.toISOString().split("T")[0];
  };

  const handleFilterChange = (key, value) => {
    if (key === "location" && value === "makkah") {
      navigate("/makkah-hotels");
      return;
    }
    setSearchFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setLoading(true);
    // Simulate async filtering/fetching
    setTimeout(() => {
      // Your filtering logic here (if any)
      setLoading(false);
    }, 800); // Adjust duration as needed
  };

  // Check discount code
  const checkDiscountCode = async () => {
    setDiscountError("");
    setDiscountInfo(null);
    if (!discountCode) return;
    try {
      const snapshot = await getDocs(collection(db, "discountCodes"));
      const found = snapshot.docs.find((doc) => doc.id === discountCode.trim());
      if (found) {
        const data = found.data();
        // Handle both old format (single category string) and new format (array)
        const codeCategories = data.categories && Array.isArray(data.categories)
          ? data.categories
          : data.category
          ? [data.category]
          : [];

        if (codeCategories.includes("الفنادق")) {
          setDiscountInfo(data);
        } else {
          setDiscountError("كود الخصم غير صالح لهذا القسم");
          setDiscountInfo(null);
        }
      } else {
        setDiscountError("كود الخصم غير صالح");
        setDiscountInfo(null);
      }
    } catch {
      setDiscountError("حدث خطأ أثناء التحقق من الكود");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 mt-12">
        <h1 className="text-4xl font-bold text-[hsl(173,100%,25%)] mb-12 text-center relative">
          فنادق المدينة المنورة
          <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
          <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
        </h1>
        {/* Navigation Links */}
        <div className="flex justify-center gap-4 mb-6">
          <Link
            to="/makkah-hotels"
            onClick={() => handleFilterChange("location", "makkah")}
            className="px-4 py-2 rounded-lg font-bold text-[hsl(173,100%,25%)] bg-white border border-[hsl(173,100%,25%)] shadow hover:bg-gray-100 transition-colors"
          >
            مكة المكرمة
          </Link>
          <Link
            to="/madina-hotels"
            onClick={() => handleFilterChange("location", "madinah")}
            className="px-4 py-2 rounded-lg font-bold text-white bg-[hsl(173,100%,25%)] shadow hover:bg-[hsl(173,100%,20%)] transition-colors"
          >
            المدينة المنورة
          </Link>
        </div>
        {/* Search Form */}
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-center text-[hsl(173,100%,25%)] mb-6">
            ابحث عن فندقك المثالي
          </h2>
        </div>
        <form
          onSubmit={handleSearch}
          className="p-8 mb-8 bg-white rounded-2xl shadow-xl border border-gray-100 grid grid-cols-1 lg:grid-cols-5 gap-3 items-end h-full"
        >
          {/* Destination */}
          <div className="lg:col-span-1 w-full min-w-[120px] max-w-[190px]">
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              الوجهة
            </label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 text-sm"
              value={searchFilters.location}
              onChange={(e) => handleFilterChange("location", e.target.value)}
            >
              <option value="makkah">مكة المكرمة</option>
              <option value="madinah">المدينة المنورة</option>
            </select>
          </div>
          {/* Check-in */}
          <div className="lg:col-span-1 w-full min-w-[120px] max-w-[190px]">
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              تاريخ الوصول
            </label>
            <input
              type="date"
              className="w-full px-3 py-3 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 text-sm"
              value={searchFilters.checkIn}
              min={today}
              onChange={(e) => handleFilterChange("checkIn", e.target.value)}
            />
          </div>
          {/* Check-out */}
          <div className="lg:col-span-1 w-full min-w-[120px] max-w-[190px]">
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              تاريخ المغادرة
            </label>
            <input
              type="date"
              className="w-full px-3 py-3 border border-gray-300 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 text-sm"
              value={searchFilters.checkOut}
              min={getMinCheckOut()}
              onChange={(e) => handleFilterChange("checkOut", e.target.value)}
            />
          </div>
          {/* Travellers Dropdown */}
          <div
            className="lg:col-span-1 relative w-full min-w-[120px] max-w-[190px] flex flex-col justify-end h-full"
            ref={travellersRef}
          >
            <label className="text-sm font-medium text-gray-700 block mb-2 text-right">
              المسافرين
            </label>
            <button
              type="button"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border border-gray-300 bg-white hover:bg-[hsl(173,100%,25%)] hover:text-white h-[48px] cursor-pointer px-3 w-full justify-end font-normal shadow-sm"
              aria-haspopup="dialog"
              aria-expanded={travellersOpen}
              aria-controls="travellers-menu"
              data-state={travellersOpen ? "open" : "closed"}
              onClick={() => setTravellersOpen((v) => !v)}
            >
              <FaUserFriends className="text-[hsl(173,100%,25%)] text-lg" />
              <span>
                {travellers.rooms} غرفة، {travellers.adults} بالغين،{" "}
                {travellers.children} أطفال
              </span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mr-2 h-5 w-5 text-gray-400"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </button>
            {travellersOpen && (
              <div
                id="travellers-menu"
                className="absolute z-20 bg-white border border-[hsl(173,100%,25%)] rounded-xl shadow-2xl mt-2 w-64 rtl text-right p-4 space-y-4 animate-fade-in"
              >
                {[
                  {
                    label: "غرف",
                    key: "rooms",
                    min: 1,
                    icon: (
                      <FaBed className="text-[hsl(173,100%,25%)] ml-2 mr-2" />
                    ),
                  },
                  {
                    label: "بالغين",
                    key: "adults",
                    min: 1,
                    icon: (
                      <FaUser className="text-[hsl(173,100%,25%)] ml-2 mr-2" />
                    ),
                  },
                  {
                    label: "أطفال",
                    key: "children",
                    min: 0,
                    icon: (
                      <FaChild className="text-[hsl(173,100%,25%)] ml-2 mr-2" />
                    ),
                  },
                ].map((opt) => (
                  <div
                    key={opt.key}
                    className="flex items-center justify-between"
                  >
                    <span className="font-medium flex items-center">
                      {opt.icon}
                      {opt.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border border-gray-300 bg-white hover:bg-[hsl(173,100%,25%)] hover:text-white h-8 w-8"
                        onClick={() => updateTravellers(opt.key, -1)}
                        disabled={travellers[opt.key] <= opt.min}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                        >
                          <path d="M5 12h14"></path>
                        </svg>
                      </button>
                      <span className="w-4 text-center font-bold text-lg">
                        {travellers[opt.key]}
                      </span>
                      <button
                        type="button"
                        className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 border border-gray-300 bg-white hover:bg-[hsl(173,100%,25%)] hover:text-white h-8 w-8"
                        onClick={() => updateTravellers(opt.key, 1)}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                        >
                          <path d="M5 12h14"></path>
                          <path d="M12 5v14"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* Discount Code Input (5th column) */}
          <div className="lg:col-span-1 w-full min-w-[120px] max-w-[300px] flex flex-col justify-end h-full">
            <label className="text-sm font-medium text-gray-700 block mb-2 text-right lg:mb-0">
              كود الخصم
            </label>
            <div className="relative flex items-end h-full">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
              >
                <line x1="19" x2="5" y1="5" y2="19"></line>
                <circle cx="6.5" cy="6.5" r="2.5"></circle>
                <circle cx="17.5" cy="17.5" r="2.5"></circle>
              </svg>
              <input
                type="text"
                className="flex h-[50px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 pr-10 text-right shadow-sm"
                placeholder="ادخل كود الخصم..."
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value)}
              />
              <button
                type="button"
                className="absolute cursor-pointer left-3 top-1/2 -translate-y-1/2 bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-xs hover:bg-[hsl(173,100%,20%)] shadow"
                onClick={checkDiscountCode}
              >
                تحقق
              </button>
            </div>
            <div style={{ minHeight: "0px" }} className="w-full">
              {discountError && (
                <div className="text-red-500 text-sm mt-1">{discountError}</div>
              )}
              {discountInfo && (
                <div className="text-[hsl(173,100%,25%)] text-sm absolute">
                  تم تطبيق الخصم:{" "}
                  {discountInfo.type === "percent"
                    ? `${discountInfo.value}%`
                    : `${discountInfo.value} ريال`}
                </div>
              )}
            </div>
          </div>
          {/* Search Button (separate row, centered) */}
          <div className="col-span-full flex justify-center mt-4">
            <button
              type="submit"
              className="w-full lg:w-[250px] cursor-pointer bg-[hsl(173,100%,25%)] text-white px-6 py-3 rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors duration-300 shadow-md hover:shadow-lg text-lg font-bold"
            >
              بحث
            </button>
          </div>
          {/* Show selected nights */}
          {nights > 0 && (
            <div className="text-center text-sm text-gray-600 mt-2">
              تم اختيار {nights} {nights === 1 ? "ليلة" : "ليالي"}
            </div>
          )}
        </form>
        {loading && (
          <div className="flex justify-center items-center my-8">
            <svg
              className="animate-spin h-8 w-8 text-[hsl(173,100%,25%)]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8z"
              ></path>
            </svg>
            <span className="ml-3 text-[hsl(173,100%,25%)] font-bold">
              جاري البحث...
            </span>
          </div>
        )}
        {/* Amenities Section */}
        <div className="mb-12 mt-12">
          <h2 className="mb-12 text-3xl font-bold text-center text-[hsl(173,100%,25%)] relative">
            خدمات الفنادق
            <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
          </h2>
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {amenities.map((amenity, index) => (
              <div
                key={index}
                className="p-6 text-center transition-shadow bg-white border border-gray-100 rounded-lg hover:shadow-lg"
              >
                <div className="text-4xl text-[hsl(173,100%,25%)] mb-4 flex justify-center">
                  {amenity.icon}
                </div>
                <h4 className="text-lg font-semibold text-gray-500">
                  {amenity.title}
                </h4>
              </div>
            ))}
          </div>
        </div>
        {adminHotelsLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[hsl(173,100%,25%)]"></div>
            <span className="mr-4 text-lg text-gray-600">
              جاري تحميل الفنادق المميزة...
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredHotels.map((hotel) => {
              // Calculate room distribution
              const { rooms, adults } = travellers;
              const adultsPerRoom = Math.floor(adults / rooms);
              const extraAdults = adults % rooms;
              let roomCounts = { double: 0, triple: 0, quadruple: 0 };
              let remainingAdults = adults;
              // Assign quadruple rooms first if possible
              for (let i = 0; i < rooms; i++) {
                let thisRoomAdults = adultsPerRoom + (i < extraAdults ? 1 : 0);
                if (thisRoomAdults >= 4) {
                  roomCounts.quadruple++;
                  remainingAdults -= 4;
                } else if (thisRoomAdults === 3) {
                  roomCounts.triple++;
                  remainingAdults -= 3;
                } else {
                  roomCounts.double++;
                  remainingAdults -= 2;
                }
              }
              // Fallback if any adults left
              if (remainingAdults > 0) {
                if (remainingAdults === 4) roomCounts.quadruple++;
                else if (remainingAdults === 3) roomCounts.triple++;
                else roomCounts.double++;
              }
              // Get prices from hotel.roomPrices or fallback
              const prices = hotel.roomPrices || {
                double: hotel.pricePerNight || hotel.price || 0,
                triple: hotel.pricePerNight || hotel.price || 0,
                quadruple: hotel.pricePerNight || hotel.price || 0,
              };
              let totalPricePerNight =
                parseFloat(prices.double) * roomCounts.double +
                parseFloat(prices.triple) * roomCounts.triple +
                parseFloat(prices.quadruple) * roomCounts.quadruple;

              // Count weekend nights between checkIn and checkOut (exclusive of checkout)
              const { checkIn, checkOut } = searchFilters;
              let weekendNights = 0;
              if (checkIn && checkOut) {
                const start = new Date(checkIn);
                const end = new Date(checkOut);
                const weekendDays = Array.isArray(hotel.weekendDays)
                  ? hotel.weekendDays
                  : [4, 5];
                for (
                  let d = new Date(
                    start.getFullYear(),
                    start.getMonth(),
                    start.getDate()
                  );
                  d < end;
                  d.setDate(d.getDate() + 1)
                ) {
                  if (weekendDays.includes(d.getDay())) weekendNights++;
                }
              }
              const normalNights = Math.max(0, nights - weekendNights);

              // Calculate total stay price with weekend pricing
              let totalStay = 0;
              let normalPricePerNight = Math.round(totalPricePerNight);
              let weekendPricePerNight = normalPricePerNight;

              if (hotel.weekendEnabled && hotel.weekendPrices) {
                // Use direct weekend prices from admin

                const normalWeekendTotal =
                  (Number(hotel.roomPrices?.double) || 0) * roomCounts.double +
                  (Number(hotel.roomPrices?.triple) || 0) * roomCounts.triple +
                  (Number(hotel.roomPrices?.quadruple) || 0) *
                    roomCounts.quadruple;

                const weekendTotal =
                  (Number(hotel.weekendPrices?.double) || 0) *
                    roomCounts.double +
                  (Number(hotel.weekendPrices?.triple) || 0) *
                    roomCounts.triple +
                  (Number(hotel.weekendPrices?.quadruple) || 0) *
                    roomCounts.quadruple;

                normalPricePerNight = Math.round(normalWeekendTotal);
                weekendPricePerNight = Math.round(weekendTotal);
                totalStay =
                  normalPricePerNight * normalNights +
                  weekendPricePerNight * weekendNights;
              } else {
                totalStay = normalPricePerNight * nights;
              }

              // Apply discount if any
              if (discountInfo) {
                if (discountInfo.type === "percent") {
                  // Apply percentage discount to the total stay price
                  totalStay = Math.round(
                    totalStay * (1 - discountInfo.value / 100)
                  );
                  // Recalculate per-night prices proportionally
                  normalPricePerNight = Math.round(
                    normalPricePerNight * (1 - discountInfo.value / 100)
                  );
                  weekendPricePerNight = Math.round(
                    weekendPricePerNight * (1 - discountInfo.value / 100)
                  );
                } else {
                  // Apply fixed amount discount to the total stay price
                  totalStay = Math.max(0, totalStay - discountInfo.value);
                  // Recalculate per-night prices proportionally based on the discount applied
                  const discountRatio =
                    totalStay /
                    (normalPricePerNight * normalNights +
                      weekendPricePerNight * weekendNights);
                  normalPricePerNight = Math.round(
                    normalPricePerNight * discountRatio
                  );
                  weekendPricePerNight = Math.round(
                    weekendPricePerNight * discountRatio
                  );
                }
              }

              // Calculate original stay price (before discount) for display purposes
              let originalStay = 0;
              if (hotel.weekendEnabled && hotel.weekendPrices) {
                // Calculate original weekend pricing before discount
                const originalNormalTotal =
                  (Number(hotel.roomPrices?.double) || 0) * roomCounts.double +
                  (Number(hotel.roomPrices?.triple) || 0) * roomCounts.triple +
                  (Number(hotel.roomPrices?.quadruple) || 0) *
                    roomCounts.quadruple;

                const originalWeekendTotal =
                  (Number(hotel.weekendPrices?.double) || 0) *
                    roomCounts.double +
                  (Number(hotel.weekendPrices?.triple) || 0) *
                    roomCounts.triple +
                  (Number(hotel.weekendPrices?.quadruple) || 0) *
                    roomCounts.quadruple;

                originalStay =
                  Math.round(originalNormalTotal) * normalNights +
                  Math.round(originalWeekendTotal) * weekendNights;
              } else {
                originalStay = Math.round(totalPricePerNight) * nights;
              }

              return (
                <HotelCard
                  key={hotel.id}
                  hotel={{
                    ...hotel,
                    amenities: hotel.amenities || [],
                    options: Array.isArray(hotel.options) ? hotel.options : [],
                    price: totalStay,
                    originalPrice: discountInfo ? originalStay : undefined,
                    discountInfo,
                    pricingDetails: {
                      normalNights,
                      weekendNights,
                      normalPricePerNight,
                      weekendPricePerNight,
                    },
                  }}
                  nights={nights}
                  checkIn={searchFilters.checkIn}
                  checkOut={searchFilters.checkOut}
                  roomCounts={roomCounts}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MadinahHotels;
