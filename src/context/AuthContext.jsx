import React, { createContext, useContext, useState, useEffect } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
} from "firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase/config";
import { migrateUserPhoneNumber } from "../utils/userProfileUtils";

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const register = async (email, password, displayName, phoneNumber = null) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      // Store registration data in localStorage for potential migration
      if (phoneNumber) {
        localStorage.setItem(
          `user_${userCredential.user.uid}_registration`,
          JSON.stringify({
            displayName,
            email,
            phoneNumber,
            phone: phoneNumber,
            registeredAt: new Date().toISOString(),
          })
        );
      }

      // Update profile with display name only (Firebase Auth limitation)
      await updateProfile(userCredential.user, { displayName });

      // Save phone number to Firestore user profile
      if (phoneNumber) {
        try {
          await setDoc(doc(db, "users", userCredential.user.uid), {
            displayName,
            email,
            phoneNumber,
            phone: phoneNumber, // Also store as 'phone' for compatibility
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } catch (firestoreError) {

          // Don't fail registration if Firestore save fails
        }
      }

      return userCredential.user;
    } catch (error) {
      throw error;
    }
  };

  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );
      return userCredential.user;
    } catch (error) {
      throw error;
    }
  };

  const loginWithGoogle = async () => {
    try {

      const provider = new GoogleAuthProvider();

      // Add custom parameters if needed
      provider.setCustomParameters({
        prompt: "select_account",
      });

      const result = await signInWithPopup(auth, provider);

      return result.user;
    } catch (error) {

      throw error;
    }
  };

  const loginWithFacebook = async () => {
    try {
      const provider = new FacebookAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      throw error;
    }
  };

  const updateUserProfile = async (updates) => {
    try {
      if (!currentUser) {
        throw new Error("No user logged in");
      }

      // Get the actual Firebase Auth user
      const authUser = auth.currentUser;
      if (!authUser) {
        throw new Error("No authenticated user found");
      }

      // Update Firebase Auth profile if displayName is provided
      if (updates.displayName) {
        await updateProfile(authUser, { displayName: updates.displayName });
      }

      // Update Firestore profile
      const userRef = doc(db, "users", currentUser.uid);
      await setDoc(
        userRef,
        {
          ...updates,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      // Refresh current user data
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setCurrentUser({
          ...authUser,
          ...userData,
        });
      }

      return true;
    } catch (error) {

      throw error;
    }
  };

  const ensureUserProfile = async () => {
    try {
      if (!currentUser) return;

      const userRef = doc(db, "users", currentUser.uid);
      const userDoc = await getDoc(userRef);

      if (!userDoc.exists()) {
        // Create profile if it doesn't exist
        await setDoc(userRef, {
          displayName: currentUser.displayName,
          email: currentUser.email,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (error) {

    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Fetch user profile from Firestore
          const userDoc = await getDoc(doc(db, "users", user.uid));

          if (userDoc.exists()) {
            const userData = userDoc.data();
            // Merge Firebase Auth user with Firestore profile data
            const mergedUser = {
              ...user,
              phoneNumber: userData.phoneNumber,
              phone: userData.phone,
              // Keep other Firestore fields accessible
              ...userData,
            };

            setCurrentUser(mergedUser);
          } else {
            // User exists in Auth but not in Firestore, just use Auth data

            setCurrentUser(user);
          }

          // Ensure user profile exists in Firestore
          await ensureUserProfile();

          // Try to migrate phone number if it doesn't exist
          if (
            !userDoc.exists() ||
            (!userDoc.data().phoneNumber && !userDoc.data().phone)
          ) {

            await migrateUserPhoneNumber(user, db);
            // Refresh user data after migration
            const updatedUserDoc = await getDoc(doc(db, "users", user.uid));
            if (updatedUserDoc.exists()) {
              const updatedUserData = updatedUserDoc.data();
              const updatedMergedUser = {
                ...user,
                phoneNumber: updatedUserData.phoneNumber,
                phone: updatedUserData.phone,
                ...updatedUserData,
              };

              setCurrentUser(updatedMergedUser);
            }
          }

          // Migrate affiliate tracking data from guest session to user document
          try {
            const sessionId = localStorage.getItem("guestSessionId");
            if (sessionId) {
              const sessionRef = doc(db, "guestSessions", sessionId);
              const sessionDoc = await getDoc(sessionRef);

              if (sessionDoc.exists()) {
                const sessionData = sessionDoc.data();
                const userRef = doc(db, "users", user.uid);
                const currentUserDoc = await getDoc(userRef);
                const currentUserData = currentUserDoc.exists() ? currentUserDoc.data() : {};

                // If guest session has affiliate data but user document doesn't, copy it
                if (sessionData.affiliateCode && !currentUserData.affiliateCode) {
                  await setDoc(
                    userRef,
                    {
                      affiliateCode: sessionData.affiliateCode,
                      affiliateId: sessionData.affiliateId || null,
                      affiliateCodeUpdatedAt: sessionData.affiliateCodeUpdatedAt || serverTimestamp(),
                      updatedAt: serverTimestamp(),
                    },
                    { merge: true }
                  );
                  // Refresh user data after migration
                  const refreshedUserDoc = await getDoc(userRef);
                  if (refreshedUserDoc.exists()) {
                    const refreshedUserData = refreshedUserDoc.data();
                    const refreshedMergedUser = {
                      ...user,
                      ...refreshedUserData,
                    };
                    setCurrentUser(refreshedMergedUser);
                  }
                }
              }
            }
          } catch (affiliateError) {
            console.error("Error migrating affiliate data:", affiliateError);
            // Don't fail login if affiliate migration fails
          }
        } catch (error) {

          // Fallback to just Auth user data
          setCurrentUser(user);
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    register,
    login,
    loginWithGoogle,
    loginWithFacebook,
    logout,
    updateUserProfile,
    ensureUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
