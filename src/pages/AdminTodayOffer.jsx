import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import AdminLayout from "../components/AdminLayout";
import { doc, getDoc, setDoc, onSnapshot } from "firebase/firestore";
import { db, auth } from "../firebase/config";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminTodayOffer = () => {
  const navigate = useNavigate();
  const [offerText, setOfferText] = useState("");
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    loadOffer();
  }, []);

  const loadOffer = async () => {
    try {
      setLoading(true);
      const offerRef = doc(db, "settings", "todayOffer");

      // Set up real-time listener
      const unsubscribe = onSnapshot(offerRef, (docSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          setOfferText(data.text || "");
          setIsActive(data.isActive !== undefined ? data.isActive : false);
        } else {
          // Initialize with empty values
          setOfferText("");
          setIsActive(false);
        }
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error("Error loading offer:", error);
      setMessage({ type: "error", text: "فشل في تحميل العرض" });
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage({ type: "", text: "" });

      const offerRef = doc(db, "settings", "todayOffer");
      await setDoc(offerRef, {
        text: offerText.trim(),
        isActive: isActive, // Save the checkbox state as-is
        updatedAt: new Date().toISOString(),
      });

      setMessage({ type: "success", text: "تم حفظ العرض بنجاح!" });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (error) {
      console.error("Error saving offer:", error);
      setMessage({ type: "error", text: "فشل في حفظ العرض" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center py-20">جاري التحميل...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-6">
          إدارة عرض اليوم
        </h1>

        {message.text && (
          <div
            className={`mb-4 p-4 rounded ${
              message.type === "success"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              نص العرض
            </label>
            <textarea
              value={offerText}
              onChange={(e) => setOfferText(e.target.value)}
              rows="4"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
              placeholder="أدخل نص العرض الذي سيظهر في الشريط المتحرك..."
            />
            <p className="text-xs text-gray-500 mt-1">
              سيظهر هذا النص في شريط متحرك تحت الهيدر في جميع صفحات الموقع
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-5 h-5 cursor-pointer text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)] rounded"
              />
              <div className="flex-1">
                <span className="text-base font-semibold text-gray-800 block">
                  إظهار العرض
                </span>
                <p className="text-xs text-gray-600 mt-1">
                  {isActive
                    ? "✓ الشريط المتحرك سيظهر في جميع صفحات الموقع"
                    : "✗ الشريط المتحرك مخفي حالياً"}
                </p>
              </div>
            </label>
            {!offerText.trim() && isActive && (
              <p className="text-xs text-amber-600 mt-2 mr-8 bg-amber-50 p-2 rounded">
                ⚠ تحذير: يجب إدخال نص العرض أولاً حتى يظهر الشريط
              </p>
            )}
          </div>

          <div className="bg-blue-50 border-r-4 border-blue-500 p-4 rounded">
            <h3 className="font-semibold text-blue-900 mb-3">
              معاينة الشريط المتحرك:
            </h3>
            {isActive && offerText.trim() ? (
              <div className="bg-[hsl(173,100%,25%)] text-white p-3 rounded overflow-hidden relative">
                <div
                  className="flex whitespace-nowrap"
                  style={{
                    animation: "marquee-preview 15s linear infinite",
                  }}
                >
                  <span className="px-12 text-sm font-medium">{offerText}</span>
                  <span className="px-12 text-sm font-medium">{offerText}</span>
                </div>
                <style>{`
                  @keyframes marquee-preview {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                  }
                `}</style>
                <p className="text-blue-700 text-xs mt-2">
                  ✓ سيظهر الشريط بهذا الشكل في جميع صفحات الموقع
                </p>
              </div>
            ) : !isActive ? (
              <div className="bg-gray-200 text-gray-600 p-3 rounded text-center">
                <p className="text-sm">
                  ✗ الشريط مخفي - فعّل "إظهار العرض" لإظهاره
                </p>
              </div>
            ) : (
              <div className="bg-amber-100 text-amber-800 p-3 rounded text-center">
                <p className="text-sm">⚠ اكتب نص العرض أولاً</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? "جاري الحفظ..." : "حفظ"}
            </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminTodayOffer;
