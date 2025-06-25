// This is a temporary debug component to test Firebase connectivity
// You can add this to a test page to debug Firebase issues

import React, { useEffect, useState } from "react";
import { auth, db } from "../firebase/config";
import { collection, getDocs, addDoc } from "firebase/firestore";

const FirebaseDebug = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const addResult = (message, type = "info") => {
    setResults(prev => [...prev, { message, type, timestamp: new Date().toLocaleTimeString() }]);
  };

  const testFirebase = async () => {
    setLoading(true);
    setResults([]);
    
    try {
      // Test 1: Check authentication
      addResult(`Auth status: ${auth.currentUser ? 'Authenticated' : 'Not authenticated'}`);
      if (auth.currentUser) {
        addResult(`User email: ${auth.currentUser.email}`);
        addResult(`User UID: ${auth.currentUser.uid}`);
      }

      // Test 2: Try to read categories
      addResult("Attempting to read categories collection...");
      const categoriesRef = collection(db, "categories");
      const snapshot = await getDocs(categoriesRef);
      addResult(`Read successful! Found ${snapshot.size} documents`, "success");
      
      snapshot.forEach((doc) => {
        addResult(`Document ID: ${doc.id}, Data: ${JSON.stringify(doc.data())}`, "info");
      });

      // Test 3: Try to create a test document
      addResult("Attempting to create a test document...");
      const testDoc = {
        name: "Test Category",
        slug: "test",
        description: "This is a test category",
        createdAt: new Date(),
        test: true
      };
      
      const docRef = await addDoc(categoriesRef, testDoc);
      addResult(`Test document created successfully with ID: ${docRef.id}`, "success");

    } catch (error) {
      addResult(`Error: ${error.message}`, "error");
      addResult(`Error code: ${error.code}`, "error");
      console.error("Full error:", error);
    }
    
    setLoading(false);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Firebase Debug Test</h2>
      
      <button
        onClick={testFirebase}
        disabled={loading}
        className="bg-blue-500 text-white px-4 py-2 rounded mb-4 hover:bg-blue-600 disabled:opacity-50"
      >
        {loading ? "Testing..." : "Test Firebase Connection"}
      </button>

      <div className="space-y-2">
        {results.map((result, index) => (
          <div
            key={index}
            className={`p-2 rounded border-l-4 ${
              result.type === "success"
                ? "bg-green-50 border-green-500 text-green-700"
                : result.type === "error"
                ? "bg-red-50 border-red-500 text-red-700"
                : "bg-blue-50 border-blue-500 text-blue-700"
            }`}
          >
            <span className="text-xs text-gray-500">[{result.timestamp}]</span>{" "}
            {result.message}
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-gray-100 rounded">
        <h3 className="font-bold mb-2">Instructions:</h3>
        <ol className="list-decimal list-inside space-y-1 text-sm">
          <li>Make sure you're logged in as admin</li>
          <li>Click "Test Firebase Connection" button</li>
          <li>Check the results for any permission errors</li>
          <li>If you see a test document created, delete it from Firebase console</li>
        </ol>
      </div>
    </div>
  );
};

export default FirebaseDebug;
