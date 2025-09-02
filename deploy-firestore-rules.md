# Deploy Firestore Rules

## To fix the "Missing or insufficient permissions" error, you need to deploy the updated Firestore rules.

## Option 1: Using Firebase CLI (Recommended)

1. **Install Firebase CLI** (if not already installed):

   ```bash
   npm install -g firebase-tools
   ```

2. **Login to Firebase**:

   ```bash
   firebase login
   ```

3. **Deploy the rules**:
   ```bash
   firebase deploy --only firestore:rules
   ```

## Option 2: Using Firebase Console

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `game-recharge-store`
3. Go to **Firestore Database** → **Rules**
4. Copy and paste the updated rules from `firestore.rules`
5. Click **Publish**

## Updated Rules Added

The following rules were added to allow flight bookings:

```javascript
// Flight bookings collection - allow read/write for authenticated users
match /flightBookings/{document} {
  allow read: if request.auth != null; // Only authenticated users can read
  allow create: if request.auth != null && request.auth.uid == request.resource.data.userId; // Users can create their own bookings
  allow update, delete: if isAdmin(); // Only admin can update/delete
}
```

## What This Fixes

- ✅ **Users can create flight bookings** (when authenticated)
- ✅ **Users can read their own bookings**
- ✅ **Admins can read/write all bookings**
- ✅ **No more "Missing or insufficient permissions" error**

## After Deployment

Once the rules are deployed, the flight booking system should work without permission errors. Users will be able to:

1. Search for flights
2. Fill out the booking form with country codes
3. Submit bookings successfully
4. View their bookings in the admin panel

## Testing

After deploying the rules, test the flight booking system:

1. Go to `/flights` page
2. Search for a flight
3. Try to book a flight (make sure you're logged in)
4. Check if the booking is saved successfully
5. Verify in the admin panel at `/admin/flight-reservations`
