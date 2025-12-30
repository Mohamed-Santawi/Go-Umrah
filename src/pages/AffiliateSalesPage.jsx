import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { useAffiliateTracking } from "../hooks/useAffiliateTracking";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Hero from "../components/Hero";
import Services from "../components/Services";
import WhyChooseUs from "../components/WhyChooseUs";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import mainHero from "../assets/hero-main.jpeg";

const AffiliateSalesPage = () => {
  const { code } = useParams();
  const [affiliate, setAffiliate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { currentUser } = useAuth();
  const { saveAffiliate } = useAffiliateTracking();

  useEffect(() => {
    fetchAffiliateData();
  }, [code]);

  // Save affiliate code to Firestore when affiliate is found
  useEffect(() => {
    if (affiliate?.id && code) {
      saveAffiliate(code, affiliate.id);
    }
  }, [affiliate, code, saveAffiliate]);

  // Track visit in database
  useEffect(() => {
    const trackVisit = async () => {
      if (!affiliate?.id) return;

      try {
        // Get user agent and referrer
        const userAgent = navigator.userAgent || "Unknown";
        const referrer = document.referrer || "Direct";
        const timestamp = new Date().toISOString();

        // Create visit record
        const visitData = {
          affiliateId: affiliate.id,
          affiliateCode: code,
          userId: currentUser?.uid || null,
          userEmail: currentUser?.email || null,
          timestamp: serverTimestamp(),
          createdAt: timestamp,
          userAgent: userAgent,
          referrer: referrer,
          url: window.location.href,
          ipAddress: null, // Can be added via backend if needed
        };

        // Save visit to database
        await addDoc(collection(db, "affiliateVisits"), visitData);
      } catch (err) {
        console.error("Error tracking visit:", err);
        // Don't show error to user, just log it
      }
    };

    if (affiliate?.id && affiliate?.isActive) {
      trackVisit();
    }
  }, [affiliate, code, currentUser]);

  const fetchAffiliateData = async () => {
    try {
      setLoading(true);
      setError("");

      // Find affiliate by affiliateCode
      const affiliatesRef = collection(db, "affiliates");
      const q = query(affiliatesRef, where("affiliateCode", "==", code));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        setError("رابط المسوق غير صحيح");
        return;
      }

      const affiliateData = snapshot.docs[0].data();
      setAffiliate({
        id: snapshot.docs[0].id,
        ...affiliateData,
      });
    } catch (err) {
      console.error("Error fetching affiliate:", err);
      setError("حدث خطأ في تحميل بيانات المسوق");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-24 flex justify-center items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </>
    );
  }

  if (error || !affiliate) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-24 flex flex-col justify-center items-center px-4">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              {error || "رابط غير صحيح"}
            </h1>
            <p className="text-gray-600 mb-6">
              يرجى التحقق من الرابط أو الاتصال بالدعم
            </p>
            <Link
              to="/"
              className="inline-block px-6 py-3 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors cursor-pointer"
            >
              العودة للصفحة الرئيسية
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (!affiliate.isActive) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-24 flex flex-col justify-center items-center px-4">
          <div className="text-center">
            <div className="text-6xl mb-4">🚫</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              حساب المسوق غير نشط
            </h1>
            <p className="text-gray-600 mb-6">
              هذا الحساب غير نشط حالياً
            </p>
            <Link
              to="/"
              className="inline-block px-6 py-3 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,35%)] transition-colors cursor-pointer"
            >
              العودة للصفحة الرئيسية
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>منصة جو عمرة - {affiliate.name}</title>
        <meta
          name="description"
          content={`احجز رحلات العمرة والحج من خلال ${affiliate.name} - منصة جو عمرة`}
        />
      </Helmet>
      <Header />
      <motion.div
        initial={{ opacity: 0, y: 100, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 1.5,
          ease: [0.43, 0.13, 0.23, 0.96],
          delay: 0.3,
          opacity: { duration: 2 },
          scale: { duration: 1.8 },
        }}
      >
        <Hero
          title="منصة جو عمرة"
          description="خدمتكم... شرف وأجر"
          image={mainHero}
        />
        <Services motion={motion} />
        <WhyChooseUs motion={motion} />
      </motion.div>
      <Footer />
    </div>
  );
};

export default AffiliateSalesPage;

