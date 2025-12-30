import React, { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";

const TodayOfferBanner = () => {
  const [offer, setOffer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const offerRef = doc(db, "settings", "todayOffer");

    const unsubscribe = onSnapshot(offerRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data();
        if (data.isActive && data.text && data.text.trim().length > 0) {
          setOffer(data.text.trim());
        } else {
          setOffer(null);
        }
      } else {
        setOffer(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading || !offer) {
    return null;
  }

  return (
    <>
      <style>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }
        .marquee-animation {
          animation: marquee 20s linear infinite;
        }
      `}</style>
      <div className="fixed top-16 left-0 right-0 z-40 bg-[hsl(173,100%,25%)] text-white py-2 overflow-hidden">
        <div className="flex marquee-animation whitespace-nowrap">
          <span className="px-12 text-sm font-medium">{offer}</span>
          <span className="px-12 text-sm font-medium">{offer}</span>
          <span className="px-12 text-sm font-medium">{offer}</span>
        </div>
      </div>
    </>
  );
};

export default TodayOfferBanner;

