import { useEffect, useState } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";

/**
 * Custom hook to manage affiliate tracking across the application
 * Ensures affiliateCode persists in Firestore even after navigation
 */
export const useAffiliateTracking = () => {
  const { currentUser } = useAuth();
  const [affiliateCode, setAffiliateCode] = useState(null);
  const [affiliateId, setAffiliateId] = useState(null);

  // Load affiliate code from Firestore on mount and when user changes
  useEffect(() => {
    const loadAffiliateFromFirestore = async () => {
      try {
        // First, try to load from localStorage as fallback
        const localAffiliateCode = localStorage.getItem("affiliateCode");
        const localAffiliateId = localStorage.getItem("affiliateId");
        if (localAffiliateCode) {
          setAffiliateCode(localAffiliateCode);
          setAffiliateId(localAffiliateId);
        }

        if (currentUser?.uid) {
          // For authenticated users, get from user document
          const userRef = doc(db, "users", currentUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            if (userData.affiliateCode) {
              setAffiliateCode(userData.affiliateCode);
              setAffiliateId(userData.affiliateId || null);
              // Also save to localStorage as backup
              localStorage.setItem("affiliateCode", userData.affiliateCode);
              if (userData.affiliateId) {
                localStorage.setItem("affiliateId", userData.affiliateId);
              }
            }
          }
        } else {
          // For guest users, get from session document
          const sessionId = localStorage.getItem("guestSessionId");
          if (sessionId) {
            const sessionRef = doc(db, "guestSessions", sessionId);
            const sessionSnap = await getDoc(sessionRef);
            if (sessionSnap.exists()) {
              const sessionData = sessionSnap.data();
              if (sessionData.affiliateCode) {
                setAffiliateCode(sessionData.affiliateCode);
                setAffiliateId(sessionData.affiliateId || null);
                // Also save to localStorage as backup
                localStorage.setItem("affiliateCode", sessionData.affiliateCode);
                if (sessionData.affiliateId) {
                  localStorage.setItem("affiliateId", sessionData.affiliateId);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error("Error loading affiliate from Firestore:", err);
        // If Firestore fails, use localStorage as fallback
        const localAffiliateCode = localStorage.getItem("affiliateCode");
        const localAffiliateId = localStorage.getItem("affiliateId");
        if (localAffiliateCode) {
          setAffiliateCode(localAffiliateCode);
          setAffiliateId(localAffiliateId);
        }
      }
    };

    loadAffiliateFromFirestore();
  }, [currentUser]);

  // Save affiliate code to Firestore
  const saveAffiliate = async (code, id) => {
    // Always save to localStorage first for offline support
    localStorage.setItem("affiliateCode", code);
    if (id) {
      localStorage.setItem("affiliateId", id);
    }
    setAffiliateCode(code);
    setAffiliateId(id);

    try {
      if (currentUser?.uid) {
        // For authenticated users, save to user document
        const userRef = doc(db, "users", currentUser.uid);
        await setDoc(
          userRef,
          {
            affiliateCode: code,
            affiliateId: id,
            affiliateCodeUpdatedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } else {
        // For guest users, create/update a session document
        let sessionId = localStorage.getItem("guestSessionId");
        if (!sessionId) {
          sessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          localStorage.setItem("guestSessionId", sessionId);
        }

        const sessionRef = doc(db, "guestSessions", sessionId);
        await setDoc(
          sessionRef,
          {
            affiliateCode: code,
            affiliateId: id,
            affiliateCodeUpdatedAt: serverTimestamp(),
            lastActivity: serverTimestamp(),
          },
          { merge: true }
        );
      }
    } catch (err) {
      console.error("Error saving affiliate to Firestore:", err);
      // Even if Firestore fails, we've already saved to localStorage and state
      // The affiliate tracking will still work offline
    }
  };

  return {
    affiliateCode,
    affiliateId,
    saveAffiliate,
  };
};

