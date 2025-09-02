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
import { doc, setDoc, getDoc } from "firebase/firestore";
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
          console.error(
            "Error saving user profile to Firestore:",
            firestoreError
          );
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
      console.log("Starting Google login...");
      const provider = new GoogleAuthProvider();

      // Add custom parameters if needed
      provider.setCustomParameters({
        prompt: "select_account",
      });

      console.log("Google provider created, attempting signInWithPopup...");
      const result = await signInWithPopup(auth, provider);
      console.log("Google login successful:", result.user);
      return result.user;
    } catch (error) {
      console.error("Google login error in AuthContext:", error);
      console.error("Error code:", error.code);
      console.error("Error message:", error.message);
      console.error("Full error object:", error);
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

      // Update Firebase Auth profile if displayName is provided
      if (updates.displayName) {
        await updateProfile(currentUser, { displayName: updates.displayName });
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
          ...currentUser,
          ...userData,
        });
      }

      return true;
    } catch (error) {
      console.error("Error updating user profile:", error);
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
      console.error("Error ensuring user profile:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          console.log("AuthContext - Firebase Auth User:", {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            phoneNumber: user.phoneNumber,
            allProperties: Object.keys(user),
          });

          // Fetch user profile from Firestore
          const userDoc = await getDoc(doc(db, "users", user.uid));
          console.log("AuthContext - Firestore User Doc:", {
            exists: userDoc.exists(),
            data: userDoc.exists() ? userDoc.data() : null,
          });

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

            console.log("AuthContext - Merged User Data:", {
              uid: mergedUser.uid,
              email: mergedUser.email,
              displayName: mergedUser.displayName,
              phoneNumber: mergedUser.phoneNumber,
              phone: mergedUser.phone,
              allProperties: Object.keys(mergedUser),
            });

            setCurrentUser(mergedUser);
          } else {
            // User exists in Auth but not in Firestore, just use Auth data
            console.log(
              "AuthContext - No Firestore profile, using Auth data only"
            );
            setCurrentUser(user);
          }

          // Ensure user profile exists in Firestore
          await ensureUserProfile();

          // Try to migrate phone number if it doesn't exist
          if (
            !userDoc.exists() ||
            (!userDoc.data().phoneNumber && !userDoc.data().phone)
          ) {
            console.log("AuthContext - Attempting phone number migration");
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

              console.log("AuthContext - After Migration - Updated User:", {
                uid: updatedMergedUser.uid,
                email: updatedMergedUser.email,
                displayName: updatedMergedUser.displayName,
                phoneNumber: updatedMergedUser.phoneNumber,
                phone: updatedMergedUser.phone,
                allProperties: Object.keys(updatedMergedUser),
              });

              setCurrentUser(updatedMergedUser);
            }
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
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
