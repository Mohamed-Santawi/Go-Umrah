import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaShoppingCart } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useCurrency } from "../context/CurrencyContext";
import { Helmet } from "react-helmet-async";
import NotificationBell from "./NotificationBell";
import TodayOfferBanner from "./TodayOfferBanner";
import newLogo from "../assets/headerLogo.png";

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const { cartItems } = useCart();
  const { currency, setCurrency, getCurrencyLabel } = useCurrency();

  const cartItemCount = cartItems.length;

  // Helper functions used via navLinks' isActive predicates

  const isHotelsActive = () =>
    location.pathname === "/makkah-hotels" ||
    location.pathname === "/madina-hotels" ||
    location.pathname === "/hotels" ||
    location.pathname === "/sub-hotels";

  const isTransportActive = () =>
    location.pathname === "/transportation/land" ||
    location.pathname === "/transportation/haramain-train" ||
    location.pathname === "/transportation" ||
    location.pathname === "/haramain-train";

  const isUmrahActive = () =>
    location.pathname === "/umrah" ||
    location.pathname === "/umrah/domestic" ||
    location.pathname === "/umrah/flexible" ||
    location.pathname === "/umrah/international" ||
    location.pathname === "/umrah-domestic" ||
    location.pathname === "/umrah-flexible" ||
    location.pathname === "/umrah-international" ||
    location.pathname.startsWith("/umrah-package/");

  const isAlhajActive = () =>
    location.pathname === "/alhaj" ||
    location.pathname === "/hajj/domestic" ||
    location.pathname === "/hajj/international" ||
    location.pathname === "/hajj-domestic" ||
    location.pathname === "/hajj-international" ||
    location.pathname.startsWith("/hajj-package/");

  const isFlightsActive = () =>
    location.pathname === "/flights" || location.pathname === "/flight-booking";

  const isVisasActive = () =>
    location.pathname === "/visas" || location.pathname === "/visa-apply";

  const isAttractionsActive = () =>
    location.pathname === "/attractions" ||
    location.pathname === "/all-attractions";

  const isStoreActive = () =>
    location.pathname === "/store" ||
    location.pathname === "/store/category" ||
    location.pathname.startsWith("/store/category/");

  const isAdvertisesActive = () =>
    location.pathname === "/advertises" ||
    location.pathname === "/add-advertise";

  const isHomeActive = () =>
    location.pathname === "/" || location.pathname === "/home";

  // Deprecated trips group detection (not used in current nav)

  // Shared navigation links for both desktop and mobile
  const navLinks = [
    { to: "/umrah", label: " العمرة", width: "w-16", isActive: isUmrahActive },
    { to: "/alhaj", label: " الحج", width: "w-14", isActive: isAlhajActive },
    {
      to: "/flights",
      label: " الطيران",
      width: "w-14",
      isActive: isFlightsActive,
    },
    {
      to: "/makkah-hotels",
      label: "الفنادق",
      width: "w-14",
      isActive: isHotelsActive,
    },
    {
      to: "/visas",
      label: "التأشيرات",
      width: "w-14",
      isActive: isVisasActive,
    },
    {
      to: "/transportation",
      label: "النقل",
      width: "w-16",
      isActive: isTransportActive,
    },
    {
      to: "/attractions",
      label: "السياحة",
      width: "w-16",
      isActive: isAttractionsActive,
    },
    { to: "/store", label: "المتجر", width: "w-16", isActive: isStoreActive },
    {
      to: "/advertises",
      label: "الإعلانات",
      width: "w-16",
      isActive: isAdvertisesActive,
    },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (error) {

    }
  };

  const getUserInitial = () => {
    if (currentUser?.displayName) {
      return currentUser.displayName.charAt(0).toUpperCase();
    }
    return "U";
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 bg-white shadow-lg z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo Section */}
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Link to="/">
                <img
                  src={newLogo}
                  alt="Logo"
                  className="h-8 w-8 md:h-16 md:w-16 cursor-pointer transform hover:scale-105 transition-transform duration-300"
                />
              </Link>
            </div>
          </div>

          {/* Navigation Links Section */}
          <div className="hidden md:flex items-center space-x-2 space-x-reverse text-base font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,35%)] px-3 py-2 relative group font-arabic ${
                  link.isActive() ? "text-[hsl(173,100%,25%)]" : ""
                }`}
              >
                {link.label}
                <span
                  className={`absolute bottom-[0px] left-1/2 transform -translate-x-1/2 ${
                    link.width
                  } h-[3px] bg-[hsl(45,85%,60%)] ${
                    link.isActive()
                      ? "scale-x-100"
                      : "scale-x-0 group-hover:scale-x-100"
                  } transition-transform duration-300 origin-center`}
                ></span>
              </Link>
            ))}
          </div>

          {/* Auth Buttons Section */}
          <div className="hidden md:flex ml-8 gap-6 items-center space-x-4 space-x-reverse">
            {/* Currency Selector */}
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="px-3 py-2 border border-[hsl(173,100%,25%)] rounded-md text-[hsl(173,100%,25%)] bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] text-sm font-medium cursor-pointer"
            >
              <option value="EGP">جنيه مصري</option>
              <option value="SAR">ريال سعودي</option>
            </select>
            {currentUser && <NotificationBell />}
            {currentUser ? (
              <div className="flex items-center gap-4">
                <Link
                  to="/add-advertise"
                  className="px-2 py-1 bg-[hsl(45,85%,60%)] text-[hsl(173,100%,25%)] rounded-md hover:bg-[hsl(45,85%,70%)] transition-all duration-300 transform hover:scale-105 text-sm font-medium"
                >
                  اضف اعلانك
                </Link>
                <Link
                  to="/cart"
                  className="relative text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,30%)] transition-colors duration-300"
                >
                  <FaShoppingCart className="h-6 w-6" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {cartItemCount}
                    </span>
                  )}
                </Link>
                <div className="relative group">
                  <Link
                    to="/edit-profile"
                    className="cursor-pointer w-10 h-10 rounded-full bg-[hsl(173,100%,25%)] text-white flex items-center justify-center hover:bg-[hsl(173,100%,35%)] transition-colors duration-300"
                  >
                    {getUserInitial()}
                  </Link>
                  <div className="absolute -right-6 w-48 bg-white rounded-md shadow-lg py-1 hidden group-hover:block">
                    <Link
                      to="/edit-profile"
                      className="cursor-pointer block w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 pr-6 pl-4"
                    >
                      تعديل الملف الشخصي
                    </Link>
                    <Link
                      to="/user-orders"
                      className="cursor-pointer block w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 pr-6 pl-4"
                    >
                      طلباتي
                    </Link>
                    <Link
                      to="/notifications"
                      className="cursor-pointer block w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 pr-6 pl-4"
                    >
                      الإشعارات
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="cursor-pointer block w-full text-right px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 pr-6 pl-4"
                    >
                      تسجيل الخروج
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center gap-3">
                  <Link
                    to="/login"
                    className="px-2 py-2 border border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)] rounded-md hover:bg-[hsl(173,100%,25%)] hover:text-white transition-all duration-300 transform hover:scale-105 text-sm"
                  >
                    تسجيل الدخول
                  </Link>
                  <Link
                    to="/register"
                    className="text-sm px-2 py-2 bg-[hsl(173,100%,25%)] text-white rounded-md border border-transparent hover:bg-white hover:text-[hsl(173,100%,25%)] hover:border-[hsl(173,100%,25%)] transition-all duration-300 transform hover:scale-105"
                  >
                    إنشاء حساب
                  </Link>
                </div>
                <Link
                  to="/cart"
                  className="relative text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,35%)] transition-colors duration-300"
                >
                  <FaShoppingCart className="h-6 w-6" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {cartItemCount}
                    </span>
                  )}
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[hsl(173,100%,25%)]"
            >
              <span className="sr-only">Open main menu</span>
              {!isMenuOpen ? (
                <svg
                  className="block h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              ) : (
                <svg
                  className="block h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`block px-3 py-2 rounded-md text-base font-medium ${
                  link.isActive()
                    ? "text-[hsl(173,100%,25%)] bg-gray-50"
                    : "text-gray-700 hover:text-[hsl(173,100%,25%)] hover:bg-gray-50"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="pt-4 pb-3 border-t border-gray-200">
            {/* Currency Selector for Mobile */}
            <div className="px-4 py-2 mb-2">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 border border-[hsl(173,100%,25%)] rounded-md text-[hsl(173,100%,25%)] bg-white focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)] text-sm font-medium"
              >
                <option value="EGP">جنيه مصري</option>
                <option value="SAR">ريال سعودي</option>
              </select>
            </div>
            {currentUser ? (
              <div className="space-y-1">
                <div className="px-4 py-2 flex items-center justify-between">
                  <div className="text-base font-medium text-gray-800">
                    {currentUser.displayName || currentUser.email}
                  </div>
                  <NotificationBell />
                </div>
                <Link
                  to="/add-advertise"
                  className="block w-full text-right px-4 py-2 text-base font-medium text-[hsl(45,85%,60%)] hover:text-[hsl(45,85%,70%)] hover:bg-gray-100 pr-6"
                >
                  اضف اعلانك
                </Link>
                <Link
                  to="/edit-profile"
                  className="block w-full text-right px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 pr-6"
                >
                  تعديل الملف الشخصي
                </Link>
                <Link
                  to="/user-orders"
                  className="block w-full text-right px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 pr-6"
                >
                  طلباتي
                </Link>
                <Link
                  to="/notifications"
                  className="block w-full text-right px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 pr-6"
                >
                  الإشعارات
                </Link>
                <button
                  onClick={handleLogout}
                  className="block w-full text-right px-4 py-2 text-base font-medium text-gray-500 hover:text-gray-800 hover:bg-gray-100 pr-6"
                >
                  تسجيل الخروج
                </button>
              </div>
            ) : (
              <div className="pt-4 space-y-4">
                <Link
                  to="/login"
                  className="block max-w-[90%] mx-auto px-4 py-2 text-center border border-green-600 text-green-600 rounded-md hover:bg-green-700 hover:text-white transition-all duration-300"
                >
                  تسجيل الدخول
                </Link>
                <Link
                  to="/register"
                  className="block max-w-[90%] mx-auto px-4 py-2 text-center bg-green-600 text-white rounded-md hover:bg-green-700 transition-all duration-300"
                >
                  إنشاء حساب
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
    <TodayOfferBanner />
    </>
  );
};

export default Header;
