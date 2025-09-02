import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Hotels from "./pages/Hotels";
import Attractions from "./pages/Attractions";
import Cart from "./pages/Cart";
import Intro from "./components/Intro";
import Footer from "./components/Footer";
import Contact from "./pages/Contact";
import Register from "./pages/Register";
import Trips from "./pages/Trips";
import Visas from "./pages/Visas";
import Transportation from "./pages/Transportation";
import Store from "./pages/Store";
import Payment from "./pages/Payment";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import DataDeletion from "./pages/DataDeletion";
import PaymentComplete from "./pages/PaymentComplete";
import UserOrders from "./pages/UserOrders";
import ScrollToTop from "./components/ScrollToTop";
import VisaApply from "./pages/VisaApply";
import SubHotels from "./pages/SubHotels";
import MakkahHotels from "./pages/MakkahHotels";
import MadinahHotels from "./pages/MadinahHotels";
import TripsComplete from "./pages/TripsComplete";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminProducts from "./pages/AdminProducts";
import AdminProductStepperForm from "./pages/AdminProductStepperForm";
import AdminTripCategories from "./pages/AdminTripCategories";
import TripsTransit from "./pages/TripsTransit";
import TripsFlexible from "./pages/TripsFlexible";
import ProductDetailPage from "./pages/ProductDetailPage";
import DynamicTripCategory from "./pages/DynamicTripCategory";
import AdminTransportationOptions from "./pages/AdminTransportationOptions";
import AdminTransportationBookings from "./pages/AdminTransportationBookings";
import AdminVisas from "./pages/AdminVisas";
import AdminVisaFormFields from "./pages/AdminVisaFormFields";
import AdminVisaApplications from "./pages/AdminVisaApplications";
import AdminAttractions from "./pages/AdminAttractions";
import AdminReservations from "./pages/AdminReservations";
import AllAttractions from "./pages/AllAttractions";
import AdminStoreDashboard from "./pages/AdminStoreDashboard";
import StoreCategory from "./pages/StoreCategory";
import AdminStoreOrders from "./pages/AdminStoreOrders";
import AdminTripBookingFormFields from "./pages/AdminTripBookingFormFields";
import CheckoutPage from "./pages/CheckoutPage";
import AdminHotels from "./pages/AdminHotels";
import Alhaj from "./pages/Alhaj";
import HajjDomestic from "./pages/HajjDomestic";
import HajjInternational from "./pages/HajjInternational";
import Umrah from "./pages/Umrah";
import UmrahDomestic from "./pages/UmrahDomestic";
import UmrahFlexible from "./pages/UmrahFlexible";
import UmrahInternational from "./pages/UmrahInternational";
import AdminDiscountCodes from "./pages/AdminDiscountCodes";
import AnimationDemo from "./pages/AnimationDemo";
import HaramainTrain from "./pages/HaramainTrain";
import TransportationLand from "./pages/TransportationLand";
import Flights from "./pages/Flights";
import AdminBookingsTransfers from "./pages/AdminBookingsTransfers";
import AdminUmrahFormSubmissions from "./pages/AdminUmrahFormSubmissions";
import PaymentStatus from "./pages/PaymentStatus";
import AdminHotelPayments from "./pages/AdminHotelPayments";
import AdminTransportationPayments from "./pages/AdminTransportationPayments";
import AdminAttractionPayments from "./pages/AdminAttractionPayments";
import AdminStorePayments from "./pages/AdminStorePayments";
import AdminFlightReservations from "./pages/AdminFlightReservations";
import AdminFormFieldsConfig from "./pages/AdminFormFieldsConfig";
import AdminFlightFormFields from "./pages/AdminFlightFormFields";
import FormIntegrationDemo from "./pages/FormIntegrationDemo";
import AdminFieldValues from "./pages/AdminFieldValues";
import AdminFieldValuesDemo from "./pages/AdminFieldValuesDemo";
import EditProfile from "./pages/EditProfile";
import FirebaseTest from "./pages/FirebaseTest";
import AddAdvertise from "./pages/AddAdvertise";
import Advertises from "./pages/Advertises";
import AdminAdvertisements from "./pages/AdminAdvertisements";
import AdminAdvertisementFormFields from "./pages/AdminAdvertisementFormFields";
function App() {
  return (
    <Router>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <div className="flex flex-col min-h-screen">
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/home" element={<Home />} />
                <Route path="/hotels" element={<Hotels />} />
                <Route path="/attractions" element={<Attractions />} />
                <Route path="/all-attractions" element={<AllAttractions />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/footer" element={<Footer />} />
                <Route path="/register" element={<Register />} />
                <Route path="/trips" element={<Trips />} />
                <Route path="/visas" element={<Visas />} />
                <Route path="/login" element={<Login />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/transportation" element={<Transportation />} />
                <Route
                  path="/transportation/haramain-train"
                  element={<HaramainTrain />}
                />
                <Route
                  path="/transportation/land"
                  element={<TransportationLand />}
                />
                <Route path="/store" element={<Store />} />
                <Route path="/payment" element={<Payment />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/data-deletion" element={<DataDeletion />} />
                <Route path="/makkah-hotels" element={<MakkahHotels />} />
                <Route path="/madina-hotels" element={<MadinahHotels />} />
                <Route path="/visa-apply" element={<VisaApply />} />
                <Route path="/trips-complete" element={<TripsComplete />} />
                <Route path="/trips-transit" element={<TripsTransit />} />
                <Route path="/trips-flexible" element={<TripsFlexible />} />
                <Route path="/umrah" element={<Umrah />} />
                <Route path="/umrah/domestic" element={<UmrahDomestic />} />
                <Route path="/umrah/flexible" element={<UmrahFlexible />} />
                <Route
                  path="/umrah/international"
                  element={<UmrahInternational />}
                />
                <Route
                  path="/admin/discount-codes"
                  element={<AdminDiscountCodes />}
                />
                <Route path="/animation-demo" element={<AnimationDemo />} />
                <Route path="/alhaj" element={<Alhaj />} />
                <Route path="/flights" element={<Flights />} />
                <Route path="/hajj/domestic" element={<HajjDomestic />} />
                <Route path="/payment-complete" element={<PaymentComplete />} />
                <Route path="/user-orders" element={<UserOrders />} />
                <Route path="/edit-profile" element={<EditProfile />} />
                <Route
                  path="/hajj/international"
                  element={<HajjInternational />}
                />
                <Route
                  path="/trips/:categorySlug"
                  element={<DynamicTripCategory />}
                />
                <Route path="/buy/:productId" element={<ProductDetailPage />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/products" element={<AdminProducts />} />
                <Route
                  path="/admin/categories"
                  element={<AdminTripCategories />}
                />
                <Route path="/admin/visas" element={<AdminVisas />} />
                <Route
                  path="/admin/visa-form-fields"
                  element={<AdminVisaFormFields />}
                />
                <Route
                  path="/admin/visa-form-fields-config"
                  element={<AdminFormFieldsConfig category="visa" />}
                />
                <Route
                  path="/admin/attraction-payments"
                  element={<AdminAttractionPayments />}
                />
                <Route
                  path="/admin/store-payments"
                  element={<AdminStorePayments />}
                />

                <Route
                  path="/admin/products/create"
                  element={<AdminProductStepperForm />}
                />
                <Route
                  path="/admin/transportation-options"
                  element={<AdminTransportationOptions />}
                />
                <Route
                  path="/admin/visa-applications"
                  element={<AdminVisaApplications />}
                />
                <Route
                  path="/admin/transportation-payments"
                  element={<AdminTransportationPayments />}
                />
                <Route
                  path="/admin/transportation-bookings"
                  element={<AdminTransportationBookings />}
                />
                <Route
                  path="/admin/attractions"
                  element={<AdminAttractions />}
                />
                <Route
                  path="/admin/reservations"
                  element={<AdminReservations />}
                />
                <Route
                  path="/admin/store-dashboard"
                  element={<AdminStoreDashboard />}
                />
                <Route
                  path="/admin/store-dashboard-orders"
                  element={<AdminStoreOrders />}
                />
                <Route
                  path="/store/category/:categoryId"
                  element={<StoreCategory />}
                />
                <Route
                  path="/admin/trip-booking-form-fields"
                  element={<AdminTripBookingFormFields />}
                />
                <Route path="/admin/hotels" element={<AdminHotels />} />
                <Route
                  path="/admin/hotel-payments"
                  element={<AdminHotelPayments />}
                />
                <Route path="/checkout/:productId" element={<CheckoutPage />} />
                <Route path="/checkout/flight" element={<CheckoutPage />} />
                <Route
                  path="/admin/bookings-transfers"
                  element={<AdminBookingsTransfers />}
                />
                <Route
                  path="/admin/flight-reservations"
                  element={<AdminFlightReservations />}
                />
                <Route
                  path="/admin/trip-form-fields"
                  element={<AdminFormFieldsConfig category="trip" />}
                />
                <Route
                  path="/admin/hotel-form-fields"
                  element={<AdminFormFieldsConfig category="hotel" />}
                />
                <Route
                  path="/admin/store-form-fields"
                  element={<AdminFormFieldsConfig category="store" />}
                />
                <Route
                  path="/admin/attraction-form-fields"
                  element={<AdminFormFieldsConfig category="attraction" />}
                />
                <Route
                  path="/admin/transportation-form-fields"
                  element={<AdminFormFieldsConfig category="transportation" />}
                />
                <Route
                  path="/admin/flight-form-fields-config"
                  element={<AdminFormFieldsConfig category="flight" />}
                />
                <Route
                  path="/admin/flight-form-fields"
                  element={<AdminFlightFormFields />}
                />
                <Route
                  path="/admin/field-values"
                  element={<AdminFieldValues />}
                />
                <Route
                  path="/admin/umrah-form-submissions"
                  element={<AdminUmrahFormSubmissions />}
                />
                <Route
                  path="/admin/field-values-demo"
                  element={<AdminFieldValuesDemo />}
                />
                <Route path="/admin/firebase-test" element={<FirebaseTest />} />
                <Route path="/payment-status" element={<PaymentStatus />} />
                <Route path="/form-demo" element={<FormIntegrationDemo />} />
                <Route path="/firebase-test" element={<FirebaseTest />} />
                <Route path="/add-advertise" element={<AddAdvertise />} />
                <Route path="/advertises" element={<Advertises />} />
                <Route
                  path="/admin/advertisements"
                  element={<AdminAdvertisements />}
                />
                <Route
                  path="/admin/advertisement-form-fields"
                  element={<AdminAdvertisementFormFields />}
                />
              </Routes>
            </main>
          </div>
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
