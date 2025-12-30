import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { CurrencyProvider } from "./context/CurrencyContext";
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
import TermsAndConditions from "./pages/TermsAndConditions";
import DataDeletion from "./pages/DataDeletion";
import PaymentComplete from "./pages/PaymentComplete";
import UserOrders from "./pages/UserOrders";
import NotificationsPage from "./pages/NotificationsPage";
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
import AdminAbandonedCarts from "./pages/AdminAbandonedCarts";
import AdminAffiliateMarketing from "./pages/AdminAffiliateMarketing";
import AdminAffiliateDetails from "./pages/AdminAffiliateDetails";
import AdminAddAffiliate from "./pages/AdminAddAffiliate";
import AdminLoyaltyProgram from "./pages/AdminLoyaltyProgram";
import AffiliateSalesPage from "./pages/AffiliateSalesPage";
import AffiliateReportsPage from "./pages/AffiliateReportsPage";
import AffiliateLandingPage from "./pages/AffiliateLandingPage";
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
import AdminAlhajFormSubmissions from "./pages/AdminAlhajFormSubmissions";
import AdminHajBookingFormFields from "./pages/AdminHajBookingFormFields";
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
import AdminAdvertisingRequests from "./pages/AdminAdvertisingRequests";
import AboutUs from "./pages/AboutUs";
import Faq from "./pages/Faq";
import Licenses from "./pages/Licenses";
import Complains from "./pages/Complains";
import AdminComplaints from "./pages/AdminComplaints";
import Cancellation from "./pages/Cancellation";
import AdminAlhaj from "./pages/AdminAlhaj";
import AdminUsers from "./pages/AdminUsers";
import AdminWorkTeam from "./pages/AdminWorkTeam";
import AdminProductFilters from "./pages/AdminProductFilters";
import AdminAddTeamMember from "./pages/AdminAddTeamMember";
import AdminAddTeamGroup from "./pages/AdminAddTeamGroup";
import UmrahPackageDetails from "./pages/UmrahPackageDetails";
import HajjPackageDetails from "./pages/HajjPackageDetails";
import AdminUmrahPackageManager from "./pages/AdminUmrahPackageManager";
import AdminUmrahPackageFormFields from "./pages/AdminUmrahPackageFormFields";
import AdminTodayOffer from "./pages/AdminTodayOffer";

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/makkah-hotels" element={<MakkahHotels />} />
          <Route path="/madina-hotels" element={<MadinahHotels />} />
          <Route path="/attractions" element={<Attractions />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/visas" element={<Visas />} />
          <Route path="/transportation" element={<Transportation />} />
          <Route path="/transportation/land" element={<TransportationLand />} />
          <Route
            path="/transportation/haramain-train"
            element={<HaramainTrain />}
          />
          <Route path="/store" element={<Store />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route
            path="/terms-and-conditions"
            element={<TermsAndConditions />}
          />
          <Route path="/data-deletion" element={<DataDeletion />} />
          <Route path="/payment-complete" element={<PaymentComplete />} />
          <Route path="/user-orders" element={<UserOrders />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/visa-apply" element={<VisaApply />} />
          <Route path="/sub-hotels" element={<SubHotels />} />
          <Route path="/makkah-hotels" element={<MakkahHotels />} />
          <Route path="/madinah-hotels" element={<MadinahHotels />} />
          <Route path="/trips-complete" element={<TripsComplete />} />
          <Route path="/trips-transit" element={<TripsTransit />} />
          <Route path="/trips-flexible" element={<TripsFlexible />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route
            path="/trip-category/:category"
            element={<DynamicTripCategory />}
          />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/checkout/:productId" element={<CheckoutPage />} />
          <Route path="/alhaj" element={<Alhaj />} />
          <Route path="/hajj/domestic" element={<HajjDomestic />} />
          <Route path="/hajj/international" element={<HajjInternational />} />
          <Route path="/hajj-domestic" element={<HajjDomestic />} />
          <Route path="/hajj-international" element={<HajjInternational />} />
          <Route path="/umrah" element={<Umrah />} />
          <Route path="/umrah/domestic" element={<UmrahDomestic />} />
          <Route path="/umrah/flexible" element={<UmrahFlexible />} />
          <Route path="/umrah/international" element={<UmrahInternational />} />
          <Route path="/umrah-domestic" element={<UmrahDomestic />} />
          <Route path="/umrah-flexible" element={<UmrahFlexible />} />
          <Route path="/umrah-international" element={<UmrahInternational />} />
          <Route path="/umrah-package/:id" element={<UmrahPackageDetails />} />
          <Route path="/hajj-package/:id" element={<HajjPackageDetails />} />

          <Route path="/animation-demo" element={<AnimationDemo />} />
          <Route path="/haramain-train" element={<HaramainTrain />} />
          <Route path="/transportation-land" element={<TransportationLand />} />
          <Route path="/flights" element={<Flights />} />
          <Route path="/payment-status" element={<PaymentStatus />} />
          <Route path="/intro" element={<Intro />} />
          <Route path="/edit-profile" element={<EditProfile />} />
          <Route path="/firebase-test" element={<FirebaseTest />} />
          <Route path="/add-advertise" element={<AddAdvertise />} />
          <Route path="/advertises" element={<Advertises />} />
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/licenses" element={<Licenses />} />
          <Route path="/complains" element={<Complains />} />
          <Route path="/cancellation" element={<Cancellation />} />
          <Route path="/store-category/:category" element={<StoreCategory />} />

          {/* Affiliate Routes */}
          <Route path="/affiliate/:code" element={<AffiliateSalesPage />} />
          <Route
            path="/affiliate-reports/:code"
            element={<AffiliateReportsPage />}
          />
          <Route path="/landing" element={<AffiliateLandingPage />} />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/alhaj" element={<AdminAlhaj />} />
          <Route
            path="/admin/alhaj-form-submissions"
            element={<AdminAlhajFormSubmissions />}
          />
          <Route
            path="/admin/products/create"
            element={<AdminProductStepperForm />}
          />
          <Route
            path="/admin/trip-categories"
            element={<AdminTripCategories />}
          />
          <Route
            path="/admin/transportation-options"
            element={<AdminTransportationOptions />}
          />
          <Route
            path="/admin/transportation-bookings"
            element={<AdminTransportationBookings />}
          />
          <Route path="/admin/visas" element={<AdminVisas />} />
          <Route
            path="/admin/visa-form-fields"
            element={<AdminVisaFormFields />}
          />
          <Route
            path="/admin/visa-applications"
            element={<AdminVisaApplications />}
          />
          <Route path="/admin/attractions" element={<AdminAttractions />} />
          <Route path="/admin/reservations" element={<AdminReservations />} />
          <Route
            path="/admin/store-dashboard"
            element={<AdminStoreDashboard />}
          />
          <Route path="/admin/store-orders" element={<AdminStoreOrders />} />
          <Route
            path="/admin/abandoned-carts"
            element={<AdminAbandonedCarts />}
          />
          <Route
            path="/admin/affiliate-marketing"
            element={<AdminAffiliateMarketing />}
          />
          <Route
            path="/admin/affiliate-marketing/add"
            element={<AdminAddAffiliate />}
          />
          <Route
            path="/admin/affiliate-marketing/:id"
            element={<AdminAffiliateDetails />}
          />
          <Route
            path="/admin/loyalty-program"
            element={<AdminLoyaltyProgram />}
          />
          <Route
            path="/admin/trip-booking-form-fields"
            element={<AdminTripBookingFormFields />}
          />
          <Route path="/admin/hotels" element={<AdminHotels />} />
          <Route
            path="/admin/discount-codes"
            element={<AdminDiscountCodes />}
          />
          <Route
            path="/admin/bookings-transfers"
            element={<AdminBookingsTransfers />}
          />
          <Route
            path="/admin/umrah-form-submissions"
            element={<AdminUmrahFormSubmissions />}
          />
          <Route
            path="/admin/alhaj-form-submissions"
            element={<AdminAlhajFormSubmissions />}
          />
          <Route
            path="/admin/hajj-form-fields"
            element={<AdminHajBookingFormFields />}
          />
          <Route
            path="/admin/hotel-payments"
            element={<AdminHotelPayments />}
          />
          <Route
            path="/admin/transportation-payments"
            element={<AdminTransportationPayments />}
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
            path="/admin/flight-reservations"
            element={<AdminFlightReservations />}
          />
          <Route
            path="/admin/form-fields-config"
            element={<AdminFormFieldsConfig />}
          />
          <Route
            path="/admin/flight-form-fields-config"
            element={<AdminFlightFormFields />}
          />
          <Route path="/admin/field-values" element={<AdminFieldValues />} />
          <Route
            path="/admin/field-values-demo"
            element={<AdminFieldValuesDemo />}
          />
          <Route
            path="/admin/advertisements"
            element={<AdminAdvertisements />}
          />
          <Route
            path="/admin/advertisement-form-fields"
            element={<AdminAdvertisementFormFields />}
          />
          <Route
            path="/admin/advertising-requests"
            element={<AdminAdvertisingRequests />}
          />
          <Route path="/admin/complaints" element={<AdminComplaints />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/work-team" element={<AdminWorkTeam />} />
          <Route path="/admin/product-filters" element={<AdminProductFilters />} />
          <Route path="/admin/product-filters" element={<AdminProductFilters />} />
          <Route
            path="/admin/work-team/add-member"
            element={<AdminAddTeamMember />}
          />
          <Route
            path="/admin/work-team/add-group"
            element={<AdminAddTeamGroup />}
          />
          <Route
            path="/admin/work-team/add-group"
            element={<AdminAddTeamGroup />}
          />
          <Route path="/admin/orders" element={<AdminStoreOrders />} />
          <Route
            path="/admin/trip-form-fields"
            element={<AdminFormFieldsConfig />}
          />
          <Route
            path="/admin/umrah-package-manager"
            element={<AdminUmrahPackageManager />}
          />
          <Route
            path="/admin/umrah-package-form-fields"
            element={<AdminUmrahPackageFormFields />}
          />
          <Route
            path="/admin/today-offer"
            element={<AdminTodayOffer />}
          />
          <Route
            path="/form-integration-demo"
            element={<FormIntegrationDemo />}
          />
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <CurrencyProvider>
            <AppContent />
          </CurrencyProvider>
        </CartProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
