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

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AuthProvider>
        <CartProvider>
          <div className="flex flex-col min-h-screen">
            <main className="flex-grow">
              <Routes>
                <Route path="/" element={<Intro />} />
                <Route path="/home" element={<Home />} />
                <Route path="/hotels" element={<Hotels />} />
                <Route path="/attractions" element={<Attractions />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/footer" element={<Footer />} />
                <Route path="/register" element={<Register />} />
                <Route path="/trips" element={<Trips />} />
                <Route path="/visas" element={<Visas />} />
                <Route path="/login" element={<Login />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/transportation" element={<Transportation />} />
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
                <Route path="/trips/:categorySlug" element={<DynamicTripCategory />} />
                <Route path="/buy/:productId" element={<ProductDetailPage />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/products" element={<AdminProducts />} />
                <Route path="/admin/categories" element={<AdminTripCategories />} />
                <Route
                  path="/admin/products/create"
                  element={<AdminProductStepperForm />}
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
