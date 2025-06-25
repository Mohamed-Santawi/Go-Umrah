import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/config";
import { useNavigate } from "react-router-dom";
import {
  FaBars,
  FaTimes,
  FaTachometerAlt,
  FaBoxOpen,
  FaShoppingCart,
  FaUsers,
  FaCog,
  FaList,
} from "react-icons/fa";

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  const navLinks = [
    { to: "/admin/dashboard", text: "الرئيسية", icon: <FaTachometerAlt /> },
    { to: "/admin/products", text: "المنتجات", icon: <FaBoxOpen /> },
    { to: "/admin/categories", text: "فئات الرحلات", icon: <FaList /> },
    { to: "#", text: "الطلبات", icon: <FaShoppingCart /> },
    { to: "#", text: "العملاء", icon: <FaUsers /> },
    { to: "#", text: "الإعدادات", icon: <FaCog /> },
  ];

  return (
    <div className="min-h-screen flex bg-gray-100 font-sans">
      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <aside
        className={`bg-white shadow-lg fixed inset-y-0 right-0 w-64 transform transition-transform duration-300 ease-in-out z-30 md:relative md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="p-5 border-b flex justify-between items-center">
          <h2 className="text-2xl font-bold text-[#0c8a4d]">لوحة التحكم</h2>
          <button
            className="md:hidden text-gray-600"
            onClick={() => setSidebarOpen(false)}
          >
            <FaTimes size={20} />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.text}
              to={link.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-4 py-2.5 px-4 rounded-lg transition-colors text-gray-700 hover:bg-green-50 hover:text-[#0c8a4d] ${
                location.pathname === link.to
                  ? "bg-green-100 text-[#0c8a4d] font-semibold"
                  : ""
              }`}
            >
              {link.icon}
              <span>{link.text}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className="w-full bg-red-500 text-white py-2.5 rounded-lg hover:bg-red-600 transition-colors"
          >
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header for mobile */}
        <header className="md:hidden bg-white shadow-md p-4 flex justify-between items-center sticky top-0 z-10">
          <h1 className="text-xl font-bold text-[#0c8a4d]">
            {navLinks.find((l) => l.to === location.pathname)?.text ||
              "القائمة"}
          </h1>
          <button
            className="text-gray-600"
            onClick={() => setSidebarOpen(true)}
          >
            <FaBars size={24} />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
