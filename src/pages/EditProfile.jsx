import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateEmail, EmailAuthProvider } from "firebase/auth";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { FaEye, FaEyeSlash } from "react-icons/fa";

const EditProfile = () => {
  const [formData, setFormData] = useState({
    displayName: "",
    email: "",
    countryCode: "+966",
    phone: "",
  });
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [debugInfo, setDebugInfo] = useState({});

  const navigate = useNavigate();
  const { currentUser, updateUserProfile } = useAuth();

  // Middle East and Gulf countries with their codes (matching Login.jsx and Register.jsx)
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

  // Debug function to check Firebase Auth capabilities
  const debugFirebaseAuth = async () => {
    const debugData = {
      currentUser: currentUser
        ? {
            uid: currentUser.uid,
            email: currentUser.email,
            displayName: currentUser.displayName,
            hasReauthenticateMethod:
              typeof currentUser.reauthenticateWithCredential === "function",
            hasUpdatePasswordMethod:
              typeof currentUser.updatePassword === "function",
            allMethods: Object.getOwnPropertyNames(
              Object.getPrototypeOf(currentUser)
            ),
            constructor: currentUser.constructor.name,
            firebaseVersion: "v11.9.0",
          }
        : null,
      authObject: {
        hasReauthenticateFunction:
          typeof window.reauthenticateWithCredential !== "undefined",
        hasUpdatePasswordFunction: typeof window.updatePassword !== "undefined",
        globalFirebase: typeof window.firebase !== "undefined",
        firebaseAuth: typeof window.firebase?.auth !== "undefined",
      },
    };

    setDebugInfo(debugData);
    console.log("Firebase Auth Debug Info:", debugData);
    return debugData;
  };

  useEffect(() => {
    if (!currentUser) {
      navigate("/login");
      return;
    }

    // Debug: Log current user data
    console.log("EditProfile - Current User Data:", {
      uid: currentUser.uid,
      displayName: currentUser.displayName,
      email: currentUser.email,
      phoneNumber: currentUser.phoneNumber,
      phone: currentUser.phone,
      allProperties: Object.keys(currentUser),
      fullUser: currentUser,
    });

    // Parse phone number to separate country code and phone
    const fullPhone = currentUser.phoneNumber || currentUser.phone || "";
    let countryCode = "+966"; // Default
    let phoneNumber = fullPhone;

    // Try to extract country code from the full phone number
    if (fullPhone && fullPhone.includes(" ")) {
      const parts = fullPhone.split(" ");
      if (parts[0] && countryCodes.some((c) => c.code === parts[0])) {
        countryCode = parts[0];
        phoneNumber = parts.slice(1).join(" ");
      }
    }

    // Load current user data
    setFormData({
      displayName: currentUser.displayName || "",
      email: currentUser.email || "",
      countryCode: countryCode,
      phone: phoneNumber,
    });

    console.log("EditProfile - Form Data Set:", {
      displayName: currentUser.displayName || "",
      email: currentUser.email || "",
      phone: currentUser.phoneNumber || currentUser.phone || "",
    });

    // Run Firebase Auth debug check
    debugFirebaseAuth();
  }, [currentUser, navigate]);

  // Phone number validation
  const validatePhone = (phoneNumber) => {
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    return cleanPhone.length >= 8 && cleanPhone.length <= 15;
  };

  // Handle phone input with numbers only
  const handlePhoneChange = (e) => {
    const value = e.target.value;
    const cleanValue = value.replace(/[^\d\s-]/g, "");
    setFormData((prev) => ({ ...prev, phone: cleanValue }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone") {
      handlePhoneChange(e);
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.displayName.trim()) {
      setError("يرجى إدخال الاسم الكامل");
      return;
    }

    if (!formData.email.trim()) {
      setError("يرجى إدخال البريد الإلكتروني");
      return;
    }

    if (formData.phone.trim() && !validatePhone(formData.phone)) {
      setError("يرجى إدخال رقم هاتف صحيح");
      return;
    }

    try {
      setError("");
      setSuccess("");
      setLoading(true);

      // Combine country code with phone number
      const fullPhoneNumber = formData.phone.trim()
        ? `${formData.countryCode} ${formData.phone.trim()}`
        : null;

      // Update profile using the new function
      await updateUserProfile({
        displayName: formData.displayName.trim(),
        phoneNumber: fullPhoneNumber,
        phone: fullPhoneNumber,
      });

      // Update email if changed
      if (formData.email !== currentUser.email) {
        await updateEmail(currentUser, formData.email.trim());
      }

      setSuccess("تم تحديث الملف الشخصي بنجاح");

      // Refresh the page to show updated data
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      console.error("Error updating profile:", error);
      if (error.code === "auth/requires-recent-login") {
        setError("يرجى إعادة تسجيل الدخول لتحديث البريد الإلكتروني");
      } else {
        setError("حدث خطأ أثناء تحديث الملف الشخصي");
      }
    } finally {
      setLoading(false);
    }
  };

  // Working password change method using Firebase Auth directly
  const handlePasswordChangeWorking = async (e) => {
    e.preventDefault();

    if (!currentPassword.trim()) {
      setError("يرجى إدخال كلمة المرور الحالية");
      return;
    }

    if (newPassword.length < 6) {
      setError("كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("كلمات المرور الجديدة غير متطابقة");
      return;
    }

    try {
      setError("");
      setSuccess("");
      setLoading(true);

      console.log("Attempting working password change method...");

      // Import Firebase Auth functions dynamically
      const { signInWithEmailAndPassword, updatePassword, signOut } =
        await import("firebase/auth");
      const { auth } = await import("../firebase/config");

      // First, verify the current password by signing in
      console.log("Verifying current password...");
      const userCredential = await signInWithEmailAndPassword(
        auth,
        currentUser.email,
        currentPassword
      );

      console.log("Current password verified successfully");

      // Now update the password using the authenticated user
      console.log("Updating password...");
      await updatePassword(userCredential.user, newPassword);

      console.log("Password updated successfully!");

      // Sign out the user so they can sign in with the new password
      await signOut(auth);

      // Show success message
      setSuccess(
        "تم تحديث كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة."
      );

      // Clear form fields
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswordSection(false);

      // Redirect to login after a delay
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (error) {
      console.error("Password change error:", error);

      // Handle specific Firebase Auth errors
      if (error.code === "auth/invalid-credential") {
        setError(
          "كلمة المرور الحالية غير صحيحة. يرجى التأكد من إدخال كلمة المرور الصحيحة"
        );
        setCurrentPassword(""); // Clear the current password field
      } else if (error.code === "auth/too-many-requests") {
        setError(
          "تم تجاوز الحد الأقصى للمحاولات. يرجى المحاولة مرة أخرى لاحقاً"
        );
      } else if (error.code === "auth/network-request-failed") {
        setError(
          "خطأ في الاتصال بالشبكة. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى"
        );
      } else if (error.code === "auth/user-token-expired") {
        setError("انتهت صلاحية الجلسة. يرجى إعادة تسجيل الدخول");
        setTimeout(() => {
          navigate("/login");
        }, 3000);
      } else {
        setError(`حدث خطأ أثناء تحديث كلمة المرور: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow-lg p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
                تعديل الملف الشخصي
              </h1>
              <p className="text-gray-600">قم بتحديث معلوماتك الشخصية</p>
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-6">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 text-green-600 p-4 rounded-lg mb-6">
                {success}
              </div>
            )}

            {/* Profile Update Form */}
            <form onSubmit={handleProfileUpdate} className="space-y-6 mb-8">
              <div>
                <label
                  htmlFor="displayName"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  الاسم الكامل
                </label>
                <input
                  id="displayName"
                  name="displayName"
                  type="text"
                  required
                  value={formData.displayName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  البريد الإلكتروني
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                />
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  رقم الهاتف
                </label>
                <div className="flex">
                  <select
                    value={formData.countryCode}
                    onChange={(e) =>
                      setFormData({ ...formData, countryCode: e.target.value })
                    }
                    className="px-3 py-3 border border-gray-300 rounded-r-lg border-r-0 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent bg-gray-50"
                  >
                    {countryCodes.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.flag} {country.code}
                      </option>
                    ))}
                  </select>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="50 123 4567"
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-l-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  مثال: {formData.countryCode} 50 123 4567
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[hsl(173,100%,25%)] cursor-pointer text-white py-3 px-6 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 font-semibold disabled:opacity-50"
              >
                {loading ? "جاري التحديث..." : "تحديث الملف الشخصي"}
              </button>
            </form>

            {/* Password Update Section */}
            <div className="border-t pt-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-800">
                  تغيير كلمة المرور
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPasswordSection(!showPasswordSection)}
                  className="text-[hsl(173,100%,25%)] cursor-pointer hover:text-[hsl(173,100%,35%)] font-medium"
                >
                  {showPasswordSection ? "إخفاء" : "إظهار"}
                </button>
              </div>

              {showPasswordSection && (
                <>
                  {/* User Email Reference */}
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-6">
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">البريد الإلكتروني:</span>{" "}
                      {currentUser.email}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      تأكد من إدخال كلمة المرور المرتبطة بهذا البريد الإلكتروني
                    </p>
                  </div>

                  <form
                    onSubmit={handlePasswordChangeWorking}
                    className="space-y-6"
                  >
                    <div>
                      <label
                        htmlFor="currentPassword"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        كلمة المرور الحالية
                      </label>
                      <div className="relative">
                        <input
                          id="currentPassword"
                          name="currentPassword"
                          type={showCurrentPassword ? "text" : "password"}
                          required
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowCurrentPassword(!showCurrentPassword)
                          }
                          className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-500"
                        >
                          {showCurrentPassword ? (
                            <FaEyeSlash className="h-5 w-5 cursor-pointer" />
                          ) : (
                            <FaEye className="h-5 w-5 cursor-pointer" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="newPassword"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        كلمة المرور الجديدة
                      </label>
                      <div className="relative">
                        <input
                          id="newPassword"
                          name="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 hover:text-gray-600"
                        >
                          {showNewPassword ? (
                            <FaEyeSlash className="h-5 w-5 cursor-pointer" />
                          ) : (
                            <FaEye className="h-5 w-5 cursor-pointer" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="confirmPassword"
                        className="block text-sm font-medium text-gray-700 mb-2"
                      >
                        تأكيد كلمة المرور الجديدة
                      </label>
                      <div className="relative">
                        <input
                          id="confirmPassword"
                          name="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500 hover:text-gray-600"
                        >
                          {showConfirmPassword ? (
                            <FaEyeSlash className="h-5 w-5 cursor-pointer" />
                          ) : (
                            <FaEye className="h-5 w-5 cursor-pointer" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-[hsl(173,100%,25%)] cursor-pointer text-white py-3 px-6 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors duration-300 font-semibold disabled:opacity-50"
                    >
                      {loading ? "جاري التحديث..." : "تحديث كلمة المرور"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default EditProfile;
