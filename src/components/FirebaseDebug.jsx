import React, { useState, useEffect } from 'react';
import { auth } from '../firebase/config';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const FirebaseDebug = () => {
  const [authState, setAuthState] = useState('checking');
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        console.log('Auth state changed:', user);
        setUser(user);
        setAuthState('authenticated');
        setError(null);
      },
      (error) => {
        console.error('Auth state error:', error);
        setError(error);
        setAuthState('error');
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAuthState('signed-out');
    } catch (error) {
      console.error('Sign out error:', error);
      setError(error);
    }
  };

  return (
    <div className="p-4 bg-gray-100 rounded-lg m-4">
      <h3 className="text-lg font-semibold mb-2">Firebase Debug Info</h3>

      <div className="space-y-2 text-sm">
        <div>
          <strong>Auth State:</strong> {authState}
        </div>

        <div>
          <strong>Current User:</strong> {user ? 'Yes' : 'No'}
        </div>

        {user && (
          <div className="pl-4">
            <div>UID: {user.uid}</div>
            <div>Email: {user.email}</div>
            <div>Display Name: {user.displayName || 'None'}</div>
            <div>Phone: {user.phoneNumber || 'None'}</div>
          </div>
        )}

        {error && (
          <div className="text-red-600">
            <strong>Error:</strong> {error.message}
          </div>
        )}

        <div>
          <strong>Firebase Config:</strong>
          <div className="pl-4 text-xs">
            <div>Project ID: game-recharge-store</div>
            <div>Auth Domain: game-recharge-store.firebaseapp.com</div>
          </div>
        </div>

        {user && (
          <button
            onClick={handleSignOut}
            className="px-3 py-1 bg-red-500 text-white rounded text-sm"
          >
            Sign Out
          </button>
        )}
      </div>
    </div>
  );
};

export default FirebaseDebug;
