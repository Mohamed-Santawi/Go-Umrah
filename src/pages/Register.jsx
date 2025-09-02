import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";
import { FaEye, FaEyeSlash, FaChevronDown } from "react-icons/fa";

const Register = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    countryCode: "+966",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();

  // Middle East and Gulf countries with their codes (matching Login.jsx)
  const countryCodes = [
    { code: "+966", country: "السعودية", flag: "🇸🇦" },
    { code: "+971", country: "الإمارات", flag: "🇦🇪" },
    { code: "+973", country: "البحرين", flag: "🇧🇭" },
    { code: "+974", country: "قطر", flag: "🇶🇦" },
    { code: "+965", country: "الكويت", flag: "🇰🇼" },
    { code: "+968", country: "عمان", flag: "🇴🇲" },
    { code: "+962", country: "الأردن", flag: "🇯🇴" },
    { code: "+961", country: "لبنان", flag: "🇱🇧" },
    { code: "+963", country: "سوريا", flag: "🇸🇾" },
    { code: "+964", country: "العراق", flag: "🇮🇶" },
    { code: "+20", country: "مصر", flag: "🇪🇬" },
    { code: "+212", country: "المغرب", flag: "🇲🇦" },
    { code: "+216", country: "تونس", flag: "🇹🇳" },
    { code: "+213", country: "الجزائر", flag: "🇩🇿" },
    { code: "+218", country: "ليبيا", flag: "🇱🇾" },
    { code: "+249", country: "السودان", flag: "🇸🇩" },
    { code: "+967", country: "اليمن", flag: "🇾🇪" },
    { code: "+972", country: "فلسطين", flag: "🇵🇸" },
  ];

  // Phone number validation (without country code)
  const validatePhone = (phoneNumber) => {
    // Remove all non-numeric characters
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    // Check if it's a valid phone number (8-15 digits)
    return cleanPhone.length >= 8 && cleanPhone.length <= 15;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Special handling for phone field
    if (name === "phone") {
      // Only allow numbers, spaces, and dashes
      const cleanValue = value.replace(/[^\d\s-]/g, "");
      setFormData({
        ...formData,
        [name]: cleanValue,
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };

  const toggleCountryDropdown = () => {
    setShowCountryDropdown(!showCountryDropdown);
  };

  const selectCountryCode = (code) => {
    setFormData({ ...formData, countryCode: code });
    setShowCountryDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.fullName.trim()) {
      setError("يرجى إدخال الاسم الكامل");
      return;
    }

    if (!formData.email.trim()) {
      setError("يرجى إدخال البريد الإلكتروني");
      return;
    }

    if (!formData.phone.trim()) {
      setError("يرجى إدخال رقم الهاتف");
      return;
    }

    if (!validatePhone(formData.phone)) {
      setError("يرجى إدخال رقم هاتف صحيح");
      return;
    }

    if (formData.password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("كلمات المرور غير متطابقة");
      return;
    }

    try {
      setError("");
      setLoading(true);

      // Combine country code with phone number
      const fullPhoneNumber = `${formData.countryCode} ${formData.phone}`;

      // Register user with all data
      await register(
        formData.email,
        formData.password,
        formData.fullName,
        fullPhoneNumber
      );

      navigate("/");
    } catch (error) {
      if (error.code === "auth/email-already-in-use") {
        setError("البريد الإلكتروني مستخدم بالفعل");
      } else if (error.code === "auth/weak-password") {
        setError("كلمة المرور ضعيفة جداً");
      } else {
        setError("حدث خطأ أثناء إنشاء الحساب");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              إنشاء حساب جديد
            </h2>
            <p className="text-gray-600">
              انضم إلينا اليوم واستمتع بخدماتنا المميزة
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="fullName"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                الاسم الكامل <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                placeholder="أدخل اسمك الكامل"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                البريد الإلكتروني <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                placeholder="أدخل بريدك الإلكتروني"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                رقم الهاتف <span className="text-red-500">*</span>
              </label>
              <div className="flex">
                {/* Country Code Dropdown */}
                <div className="relative flex-shrink-0">
                  <button
                    type="button"
                    onClick={toggleCountryDropdown}
                    className="flex items-center justify-between w-24 px-3 py-2 border border-r-0 border-gray-300 rounded-l-md bg-gray-50 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-[#0c8a4d] focus:border-[#0c8a4d]"
                  >
                    <span className="flex items-center gap-1">
                      <span>
                        {
                          countryCodes.find(
                            (c) => c.code === formData.countryCode
                          )?.flag
                        }
                      </span>
                      <span className="hidden sm:inline">
                        {formData.countryCode}
                      </span>
                    </span>
                    <FaChevronDown className="h-3 w-3 text-gray-400" />
                  </button>

                  {showCountryDropdown && (
                    <div className="absolute z-10 mt-1 w-64 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {countryCodes.map((country) => (
                        <button
                          key={country.code}
                          type="button"
                          onClick={() => selectCountryCode(country.code)}
                          className="w-full px-3 py-2 text-left hover:bg-gray-100 flex items-center gap-2"
                        >
                          <span>{country.flag}</span>
                          <span className="text-sm">{country.country}</span>
                          <span className="text-sm text-gray-500 ml-auto">
                            {country.code}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Phone Input */}
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-r-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                  placeholder="50 123 4567"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                مثال: {formData.countryCode} 50 123 4567
              </p>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                كلمة المرور <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength="6"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                  placeholder="أدخل كلمة المرور"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-500"
                >
                  {showPassword ? (
                    <FaEyeSlash className="h-5 w-5" />
                  ) : (
                    <FaEye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                تأكيد كلمة المرور <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  minLength="6"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
                  placeholder="أعد إدخال كلمة المرور"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-500"
                >
                  {showConfirmPassword ? (
                    <FaEyeSlash className="h-5 w-5" />
                  ) : (
                    <FaEye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="cursor-pointer w-full bg-[hsl(173,100%,25%)] text-white py-2 px-4 rounded-md hover:bg-[hsl(173,100%,30%)] transition-colors duration-300 disabled:opacity-50"
              >
                {loading ? "جاري إنشاء الحساب..." : "إنشاء حساب"}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              لديك حساب بالفعل؟{" "}
              <Link
                to="/login"
                className="text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,30%)]"
              >
                تسجيل الدخول
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Register;
