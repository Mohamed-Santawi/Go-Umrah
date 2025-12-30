import React, { createContext, useContext, useState, useEffect } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "../firebase/config";

const CurrencyContext = createContext();

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
};

export const CurrencyProvider = ({ children }) => {
  const [currency, setCurrency] = useState(() => {
    // Get from localStorage or default to EGP
    const saved = localStorage.getItem("currency");
    return saved || "EGP";
  });
  const [exchangeRate, setExchangeRate] = useState(20); // Default rate

  useEffect(() => {
    // Save to localStorage when currency changes
    localStorage.setItem("currency", currency);
  }, [currency]);

  // Load exchange rate from Firestore
  useEffect(() => {
    const settingsRef = doc(db, "settings", "exchangeRate");

    // Set up real-time listener for exchange rate changes
    const unsubscribe = onSnapshot(
      settingsRef,
      (docSnapshot) => {
        if (docSnapshot.exists() && docSnapshot.data().rate) {
          const rate = parseFloat(docSnapshot.data().rate) || 20;
          setExchangeRate(rate);
        } else {
          // If no settings document exists, create it with default rate
          setDoc(settingsRef, {
            rate: 20,
            updatedAt: new Date().toISOString(),
          }).catch((err) => {
            console.error("Error creating exchange rate document:", err);
          });
        }
      },
      (error) => {
        console.error("Error fetching exchange rate:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  const convertPrice = (price) => {
    if (!price || price === "") return price;
    const numPrice = parseFloat(price);
    if (isNaN(numPrice)) return price;

    if (currency === "SAR") {
      // Convert from EGP to SAR using the exchange rate from Firestore
      // Use Math.ceil to round up to nearest integer
      return Math.ceil(numPrice / exchangeRate);
    } else {
      // EGP - return as is, use Math.ceil to round up to nearest integer
      return Math.ceil(numPrice);
    }
  };

  const getCurrencySymbol = () => {
    return currency === "SAR" ? "ريال" : "جنيه";
  };

  const getCurrencyLabel = () => {
    return currency === "SAR" ? "ريال سعودي" : "جنيه مصري";
  };

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        convertPrice,
        getCurrencySymbol,
        getCurrencyLabel,
        exchangeRate,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

