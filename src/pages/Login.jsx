import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "firebase/auth";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Hero from "../components/Hero";
import FirebaseDebug from "../components/FirebaseDebug";
import { FaEye, FaEyeSlash, FaChevronDown } from "react-icons/fa";
// import loginHero from "../assets/islamic/login_hero.jpg";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedCountryCode, setSelectedCountryCode] = useState("+966");
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { login, loginWithGoogle } = useAuth();

  // Middle East and Gulf countries with their codes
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

  // Phone number validation
  const validatePhone = (phoneNumber) => {
    // Remove all non-numeric characters
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    // Check if it's a valid phone number (8-15 digits)
    return cleanPhone.length >= 8 && cleanPhone.length <= 15;
  };

  // Handle phone input with numbers only
  const handlePhoneChange = (e) => {
    const value = e.target.value;
    // Only allow numbers, spaces, and dashes
    const cleanValue = value.replace(/[^\d\s-]/g, "");
    setPhone(cleanValue);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!email.trim()) {
      setError("يرجى إدخال البريد الإلكتروني");
      return;
    }

    if (!password.trim()) {
      setError("يرجى إدخال كلمة المرور");
      return;
    }

    if (!phone.trim()) {
      setError("يرجى إدخال رقم الهاتف");
      return;
    }

    if (!validatePhone(phone)) {
      setError("يرجى إدخال رقم هاتف صحيح");
      return;
    }

    try {
      setError("");
      setLoading(true);
      const user = await login(email, password);

      // Update user profile with phone number if provided
      if (phone.trim() && user) {
        const fullPhoneNumber = `${selectedCountryCode} ${phone.trim()}`;
        await updateProfile(user, {
          phoneNumber: fullPhoneNumber,
          phone: fullPhoneNumber, // Also store as 'phone' for compatibility
        });
      }

      navigate("/home");
    } catch {
      setError(
        "فشل تسجيل الدخول. يرجى التحقق من البريد الإلكتروني وكلمة المرور."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      setError("");
      setLoading(true);
      await loginWithGoogle();
      navigate("/home");
    } catch (error) {
      console.error("Google login error:", error);

      // Check for specific OAuth domain error
      if (
        error.code === "auth/unauthorized-domain" ||
        error.message?.includes("domain is not authorized") ||
        error.message?.includes("OAuth operations")
      ) {
        setError(
          "خطأ في إعدادات Firebase: يرجى إضافة go-umrah.net إلى النطاقات المصرح بها في Firebase Console"
        );
      } else if (error.code === "auth/popup-closed-by-user") {
        setError("تم إغلاق نافذة تسجيل الدخول. يرجى المحاولة مرة أخرى.");
      } else if (error.code === "auth/popup-blocked") {
        setError(
          "تم حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع."
        );
      } else {
        setError(
          `فشل تسجيل الدخول باستخدام Google: ${
            error.message || "يرجى المحاولة مرة أخرى."
          }`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleCountryDropdown = () => {
    setShowCountryDropdown(!showCountryDropdown);
  };

  const selectCountryCode = (code) => {
    setSelectedCountryCode(code);
    setShowCountryDropdown(false);
  };

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 pt-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700"
                >
                  البريد الإلكتروني
                </label>
                <div className="mt-1">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700"
                >
                  رقم الهاتف <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex">
                  {/* Country Code Dropdown */}
                  <div className="relative flex-shrink-0">
                    <button
                      type="button"
                      onClick={toggleCountryDropdown}
                      className="flex items-center justify-between w-24 px-3 py-2 border border-r-0 border-gray-300 rounded-l-md bg-gray-50 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)]"
                    >
                      <span className="flex items-center gap-1">
                        <span>
                          {
                            countryCodes.find(
                              (c) => c.code === selectedCountryCode
                            )?.flag
                          }
                        </span>
                        <span className="hidden sm:inline">
                          {selectedCountryCode}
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
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="50 123 4567"
                    className="appearance-none block flex-1 px-3 py-2 border border-gray-300 rounded-r-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] sm:text-sm"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  مثال: {selectedCountryCode} 50 123 4567
                </p>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
                  كلمة المرور
                </label>
                <div className="mt-1 relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-[hsl(173,100%,25%)] focus:border-[hsl(173,100%,25%)] sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-500"
                  >
                    {showPassword ? (
                      <FaEyeSlash className="h-5 w-5 cursor-pointer" />
                    ) : (
                      <FaEye className="h-5 w-5 cursor-pointer" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[hsl(173,100%,25%)] hover:bg-[hsl(173,100%,30%)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[hsl(173,100%,25%)] transform transition-colors duration-300 ease-in-out cursor-pointer disabled:opacity-50"
                >
                  {loading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
                </button>
              </div>
            </form>

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">
                    أو قم بالتسجيل عبر
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="cursor-pointer w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                >
                  <span className="sr-only">تسجيل الدخول باستخدام Google</span>
                  <svg className="w-5 h-5" viewBox="0 0 48 48">
                    <path
                      fill="#FFC107"
                      d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
                    />
                    <path
                      fill="#FF3D00"
                      d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
                    />
                    <path
                      fill="#4CAF50"
                      d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
                    />
                    <path
                      fill="#1976D2"
                      d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Debug component - remove after fixing the issue */}
          <div className="mt-6">
            <FirebaseDebug />
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default Login;
