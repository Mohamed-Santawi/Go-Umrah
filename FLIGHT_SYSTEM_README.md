# Flight Booking System - Go Umrah

## Overview
This document describes the new flight booking system implemented for the Go Umrah application. The system allows users to search for flights, make bookings, and administrators to manage all flight reservations.

## Features Implemented

### 1. Flight Search Form (`FlightSearchForm.jsx`)
- **Trip Type Selection**: Round trip or one-way flights
- **Route Selection**: From/To airport selection with major Saudi and international airports
- **Date Selection**: Departure and return date pickers
- **Passenger Management**: Adults, children, and infants with dynamic counters
- **Cabin Class Selection**: Economy, Premium Economy, Business, and First Class
- **Responsive Design**: Mobile-friendly interface with Arabic RTL support

### 2. Flight Booking Form (`FlightBookingForm.jsx`)
- **User Details Collection**: Name, email, phone number
- **Flight Summary**: Displays selected flight details
- **Special Requests**: Text area for additional requirements
- **Emergency Contact**: Name, phone, and relationship fields
- **Firestore Integration**: Saves booking data to database

### 3. Flight API Service (`flightApi.js`)
- **CRUD Operations**: Create, read, update, delete flight bookings
- **Status Management**: Pending, confirmed, cancelled statuses
- **User Filtering**: Get bookings by user ID
- **Real-time Updates**: Timestamp tracking for all operations

### 4. Admin Flight Management (`AdminFlightReservations.jsx`)
- **Complete Booking View**: All flight reservation details
- **User Information**: Name, email, phone for each booking
- **Status Management**: Change booking status (pending/confirmed/cancelled)
- **Filtering**: Filter by status (all, pending, confirmed, cancelled)
- **Actions**: Edit status and delete bookings
- **Responsive Table**: Mobile-friendly admin interface

### 5. Updated Flights Page (`Flights.jsx`)
- **Integrated Search**: Flight search form with results display
- **Mock Flight Results**: Simulated flight search with realistic data
- **Booking Integration**: Direct booking from search results
- **User Authentication**: Login required for booking
- **Modern UI**: Beautiful gradient background and card-based design

## Database Structure

### Firestore Collection: `flightBookings`
```javascript
{
  // Flight Details
  tripType: "roundTrip" | "oneWay",
  from: "JED", // Airport code
  to: "RUH",   // Airport code
  departureDate: "2024-01-15",
  returnDate: "2024-01-20", // Optional for one-way
  passengers: {
    adults: 2,
    children: 1,
    infants: 0
  },
  cabinClass: "economy" | "premiumEconomy" | "business" | "first",

  // User Details
  userId: "firebase_user_id",
  userName: "User Full Name",
  userEmail: "user@email.com",
  userPhone: "+966501234567",

  // Additional Details
  specialRequests: "Window seat preferred",
  emergencyContact: {
    name: "Emergency Contact Name",
    phone: "+966501234567",
    relationship: "Spouse"
  },

  // System Fields
  status: "pending" | "confirmed" | "cancelled",
  createdAt: Timestamp,
  updatedAt: Timestamp // Optional
}
```

## Admin Panel Integration

### Navigation Structure
- **الطيران (Aviation)** section added to admin sidebar
- **بيانات الرحلات (Flight Data)** submenu item
- **Route**: `/admin/flight-reservations`

### Admin Features
- View all flight bookings with complete details
- Filter bookings by status
- Update booking status (pending → confirmed → cancelled)
- Delete bookings with confirmation
- Real-time data updates

## User Experience Flow

1. **Search Flights**: User visits `/flights` page
2. **Fill Search Form**: Select route, dates, passengers, cabin class
3. **View Results**: See mock flight options with prices
4. **Select Flight**: Click "احجز الآن" (Book Now) button
5. **Authentication**: Redirected to login if not authenticated
6. **Complete Booking**: Fill user details and emergency contact
7. **Confirmation**: Booking saved to Firestore with pending status
8. **Admin Review**: Administrators can view and manage all bookings

## Technical Implementation

### Components Created
- `FlightSearchForm.jsx` - Flight search interface
- `FlightBookingForm.jsx` - Booking form modal
- `AdminFlightReservations.jsx` - Admin management page
- `flightApi.js` - Firestore service layer

### Files Modified
- `Flights.jsx` - Updated main flights page
- `AdminLayout.jsx` - Added flight navigation
- `App.jsx` - Added admin route

### Dependencies Used
- **React Icons**: FaPlane, FaCalendarAlt, FaUser, FaSearch, etc.
- **Firebase**: Firestore for data storage
- **React Router**: Navigation and routing
- **Tailwind CSS**: Styling and responsive design

## Airport Codes Supported
- **Saudi Arabia**: JED (Jeddah), RUH (Riyadh), DMM (Dammam), MED (Medina)
- **International**: CAI (Cairo), DXB (Dubai), IST (Istanbul), LHR (London), CDG (Paris), JFK (New York)

## Future Enhancements
- Real flight API integration (Amadeus, Skyscanner, etc.)
- Payment gateway integration
- Email notifications for booking confirmations
- Flight tracking and updates
- Multi-language support
- Advanced filtering and sorting options
- Booking modification and cancellation by users

## Testing
The system includes mock flight data generation for testing purposes. In production, replace the `generateMockFlights` function with real API calls to flight providers.

## Security
- User authentication required for bookings
- Admin-only access to reservation management
- Firestore security rules should be configured appropriately
- Input validation and sanitization implemented

## Responsive Design
- Mobile-first approach
- Arabic RTL support
- Touch-friendly interface
- Adaptive layouts for all screen sizes