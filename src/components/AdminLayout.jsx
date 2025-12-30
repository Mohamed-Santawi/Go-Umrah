import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/config";
import { useNavigate } from "react-router-dom";
import ChangePasswordModal from "./ChangePasswordModal";
import {
  FaBars,
  FaTimes,
  FaTachometerAlt,
  FaBoxOpen,
  FaShoppingCart,
  FaUsers,
  FaCog,
  FaList,
  FaBus,
  FaPassport,
  FaEdit,
  FaClipboardList,
  FaLandmark,
  FaCalendarCheck,
  FaTags,
  FaHotel,
  FaCreditCard,
  FaPlane,
  FaDatabase,
  FaKey,
  FaBullhorn,
  FaTrain,
  FaFilter,
} from "react-icons/fa";

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  // Sidebar groups
  const sidebarGroups = [
    {
      name: "الرئيسية",
      links: [
        { to: "/admin/dashboard", text: "الرئيسية", icon: <FaTachometerAlt /> },
        {
          to: "/admin/field-values",
          text: "قيم حقول المدير",
          icon: <FaEdit />,
        },
      ],
    },
    {
      name: "السلات المتروكة",
      links: [
        {
          to: "/admin/abandoned-carts",
          text: "السلات المتروكة",
          icon: <FaShoppingCart />,
        },
      ],
    },
    {
      name: "التسويق",
      links: [
        {
          to: "/admin/affiliate-marketing",
          text: "التسويق بالعمولة",
          icon: <FaBullhorn />,
        },
        {
          to: "/admin/loyalty-program",
          text: "برنامج الولاء",
          icon: <FaTags />,
        },
      ],
    },
    {
      name: "العمرة",
      links: [
        // { to: "/admin/categories", text: "فئات الرحلات", icon: <FaList /> },
        // { to: "/admin/products", text: "المنتجات", icon: <FaBoxOpen /> },
        {
          to: "/admin/umrah-package-manager",
          text: "اضافة برنامج عمرة",
          icon: <FaBoxOpen />,
        },
        {
          to: "/admin/umrah-package-form-fields",
          text: "تخصيص حقول باقات العمرة",
          icon: <FaEdit />,
        },
        {
          to: "/admin/trip-booking-form-fields",
          text: "تخصيص الحقول",
          icon: <FaClipboardList />,
        },
        {
          to: "/admin/umrah-form-submissions",
          text: "طلبات العمرة",
          icon: <FaClipboardList />,
        },
      ],
    },
    {
      name: "الحج",
      links: [
        { to: "/admin/alhaj", text: "المنتجات", icon: <FaCalendarCheck /> },

        {
          to: "/admin/hajj-form-fields",
          text: "حقول النموذج",
          icon: <FaEdit />,
        },
        {
          to: "/admin/alhaj-form-submissions",
          text: "الطلبات",
          icon: <FaCreditCard />,
        },
      ],
    },
    {
      name: "الطيران",
      links: [

        {
          to: "/admin/flight-form-fields-config",
          text: "تخصيص حقول نموذج الطيران",
          icon: <FaEdit />,
        },
        {
          to: "/admin/flight-reservations",
          text: "الطلبات",
          icon: <FaPlane />,
        },
      ],
    },
    {
      name: "الفنادق",
      links: [
        { to: "/admin/hotels", text: "اضافة منتج", icon: <FaHotel /> },
        {
          to: "/admin/hotel-payments",
          text: "الطلبات",
          icon: <FaCreditCard />,
        },
      ],
    },
    {
      name: "التأشيرات",
      links: [
        { to: "/admin/visas", text: "اضافة منتج", icon: <FaPassport /> },
        {
          to: "/admin/visa-form-fields",
          text: "حقول نموذج التأشيرة",
          icon: <FaEdit />,
        },
        {
          to: "/admin/visa-applications",
          text: "الطلبات",
          icon: <FaClipboardList />,
        },
      ],
    },
    {
      name: "النقل",
      links: [
        {
          to: "/admin/transportation-options",
          text: "المنتجات",
          icon: <FaBus />,
        },
        {
          to: "/admin/transportation-haramain-train",
          text: "قطار الحرمين",
          icon: <FaTrain />,
        },
        // {
        //   to: "/admin/transportation-bookings",
        //   text: "الطلبات",
        //   icon: <FaCalendarCheck />,
        // },
        {
          to: "/admin/transportation-payments",
          text: "الطلبات",
          icon: <FaCreditCard />,
        },
      ],
    },

    {
      name: "السياحة",
      links: [
        {
          to: "/admin/attractions",
          text: "اضافة منتج",
          icon: <FaLandmark />,
        },
        {
          to: "/admin/attraction-payments",
          text: "الطلبات",
          icon: <FaCreditCard />,
        },
      ],
    },
    {
      name: "المتجر",
      links: [
        {
          to: "/admin/store-dashboard",
          text: "اضافة منتج",
          icon: <FaShoppingCart />,
        },
        {
          to: "/admin/store-orders",
          text: "الطلبات",
          icon: <FaClipboardList />,
        },
        // {
        //   to: "/admin/store-payments",
        //   text: "مدفوعات المتجر",
        //   icon: <FaCreditCard />,
        // },
      ],
    },

    {
      name: "إدارة النظام",
      links: [
        // {
        //   to: "/admin/reservations",
        //   text: "إدارة الحجوزات",
        //   icon: <FaCalendarCheck />,
        // },
        // {
        //   to: "/admin/orders",
        //   text: "إدارة الطلبات",
        //   icon: <FaClipboardList />,
        // },
        { to: "/admin/discount-codes", text: "أكواد الخصم", icon: <FaTags /> },
        { to: "/admin/product-filters", text: "فلاتر المنتجات", icon: <FaFilter /> },
        { to: "/admin/today-offer", text: "عرض اليوم", icon: <FaTags /> },
        {
          to: "/admin/complaints",
          text: "إدارة الشكاوى والاقتراحات",
          icon: <FaClipboardList />,
        },
        {
          to: "/admin/advertising-requests",
          text: "طلبات الإعلان",
          icon: <FaBullhorn />,
        },
        {
          to: "/admin/users",
          text: "الأعضاء",
          icon: <FaUsers />,
        },
        {
          to: "/admin/work-team",
          text: "فريق العمل",
          icon: <FaUsers />,
        },
      ],
    },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 fixed md:static inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <h1 className="text-xl font-bold text-[hsl(173,100%,25%)]">
              لوحة التحكم
            </h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-gray-500 hover:text-gray-700"
            >
              <FaTimes size={20} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto p-4">
            {sidebarGroups.map((group) => (
              <div key={group.name} className="mb-6">
                {group.links.length === 1 ? (
                  <Link
                    to={group.links[0].to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 py-2 px-3 rounded-lg transition-colors text-gray-700 hover:bg-green-50 hover:text-[hsl(173,100%,25%)] ${
                      location.pathname === group.links[0].to
                        ? "bg-green-100 text-[hsl(173,100%,25%)] font-semibold"
                        : ""
                    }`}
                  >
                    {group.links[0].icon}
                    <span>{group.links[0].text}</span>
                  </Link>
                ) : (
                  <div>
                    <button
                      onClick={() =>
                        setOpenDropdown(
                          openDropdown === group.name ? "" : group.name
                        )
                      }
                      className="w-full flex cursor-pointer items-center justify-between py-2 px-3 rounded-lg transition-colors text-gray-700 hover:bg-green-50 hover:text-[hsl(173,100%,25%)]"
                    >
                      <span className="flex items-center gap-3">
                        {group.links[0]?.icon} {group.name}
                      </span>
                      <span>
                        {openDropdown === group.name ? <FaTimes /> : <FaBars />}
                      </span>
                    </button>
                    {openDropdown === group.name && (
                      <div className="pl-6 mt-2 space-y-1">
                        {group.links.map((link) => (
                          <Link
                            key={link.to + link.text}
                            to={link.to}
                            onClick={() => setSidebarOpen(false)}
                            className={`flex items-center gap-3 py-2 px-3 rounded-lg transition-colors text-gray-700 hover:bg-green-50 hover:text-[hsl(173,100%,25%)] ${
                              location.pathname === link.to
                                ? "bg-green-100 text-[hsl(173,100%,25%)] font-semibold"
                                : ""
                            }`}
                          >
                            {link.icon}
                            <span>{link.text}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Settings & Logout */}
          <div className="p-4 border-t space-y-2">
            <button
              onClick={() => setShowPasswordModal(true)}
              className="w-full bg-[hsl(173,100%,25%)] cursor-pointer text-white py-2.5 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors flex items-center justify-center gap-2"
            >
              <FaKey />
              تغيير كلمة المرور
            </button>
            <button
              onClick={handleLogout}
              className="w-full bg-red-500 cursor-pointer text-white py-2.5 rounded-lg hover:bg-red-600 transition-colors"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header for mobile */}
        <header className="md:hidden bg-white shadow-md p-4 flex justify-between items-center sticky top-0 z-10">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 hover:text-gray-700"
          >
            <FaBars size={20} />
          </button>
          <h1 className="text-lg font-semibold text-[hsl(173,100%,25%)]">
            لوحة التحكم
          </h1>
          <div className="w-6"></div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>

      {/* Password Change Modal */}
      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
      />
    </div>
  );
};

export default AdminLayout;
