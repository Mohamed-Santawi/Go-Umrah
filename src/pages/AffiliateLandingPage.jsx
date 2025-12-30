import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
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
import mainHero from "../assets/hero-main.jpeg";

const AffiliateLandingPage = () => {
  const [searchParams] = useSearchParams();
  const affiliateCode = searchParams.get("affiliate") || searchParams.get("ref");
  const { currentUser } = useAuth();
  const { saveAffiliate } = useAffiliateTracking();

  useEffect(() => {
    const trackAffiliate = async () => {
      if (!affiliateCode) return;

      try {
        // Find affiliate by affiliateCode
        const affiliatesRef = collection(db, "affiliates");
        const q = query(affiliatesRef, where("affiliateCode", "==", affiliateCode));
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const affiliateData = snapshot.docs[0].data();
          const affiliateId = snapshot.docs[0].id;

          // Save affiliate to Firestore for tracking
          if (affiliateData.isActive) {
            await saveAffiliate(affiliateCode, affiliateId);

            // Track visit in database
            try {
              const userAgent = navigator.userAgent || "Unknown";
              const referrer = document.referrer || "Direct";
              const timestamp = new Date().toISOString();

              const visitData = {
                affiliateId: affiliateId,
                affiliateCode: affiliateCode,
                userId: currentUser?.uid || null,
                userEmail: currentUser?.email || null,
                timestamp: serverTimestamp(),
                createdAt: timestamp,
                userAgent: userAgent,
                referrer: referrer,
                url: window.location.href,
                ipAddress: null,
              };

              await addDoc(collection(db, "affiliateVisits"), visitData);
            } catch (err) {
              console.error("Error tracking visit:", err);
            }
          }
        }
      } catch (err) {
        console.error("Error tracking affiliate:", err);
      }
    };

    if (affiliateCode) {
      trackAffiliate();
    }
  }, [affiliateCode, currentUser, saveAffiliate]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>منصة جو عمرة - احجز رحلات العمرة والحج</title>
        <meta
          name="description"
          content="منصة جو عمرة - احجز رحلات العمرة والحج بسهولة وأمان"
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

export default AffiliateLandingPage;

