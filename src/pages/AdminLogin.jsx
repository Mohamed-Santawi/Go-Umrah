import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword, onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { hasAdminAccess } from "../utils/adminAuth";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const hasAccess = await hasAdminAccess(user);
        if (hasAccess) {
          navigate("/admin/dashboard");
        }
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      // Check if user is admin or team member
      const hasAccess = await hasAdminAccess(userCredential.user);
      if (hasAccess) {
        navigate("/admin/dashboard");
      } else {
        setError("هذا الحساب ليس لديه صلاحية للوصول إلى لوحة التحكم.");
        // Sign out the user if they don't have access
        await auth.signOut();
      }
    } catch (error) {
      console.error("Login error:", error);
      if (error.code === "auth/user-not-found" || error.code === "auth/wrong-password") {
        setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      } else if (error.code === "auth/invalid-email") {
        setError("البريد الإلكتروني غير صحيح.");
      } else {
        setError("حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.");
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white shadow-lg rounded-lg p-8 w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6 text-[hsl(173,100%,25%)]">
          تسجيل دخول الأدمن
        </h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-gray-700 mb-2">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
            />
          </div>
          <div className="relative">
            <label className="block text-gray-700 mb-2">كلمة المرور</label>
            <input
              type={showPassword ? "text" : "password"}
              className="w-full p-3 pl-10 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="cursor-pointer absolute top-12 left-0 flex items-center pl-3 text-gray-500"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeSlashIcon className="h-5 w-5" />
              ) : (
                <EyeIcon className="h-5 w-5" />
              )}
            </button>
          </div>
          {error && <div className="text-red-600 text-center">{error}</div>}
          <button
            type="submit"
            className="cursor-pointer w-full bg-[hsl(173,100%,25%)] text-white py-3 rounded-md font-semibold hover:bg-[hsl(173,100%,35%)] transition-colors"
            disabled={loading}
          >
            {loading ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
