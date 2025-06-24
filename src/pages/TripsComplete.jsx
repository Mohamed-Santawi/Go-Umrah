import React, { useEffect, useState } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import TripProductGrid from "../components/TripProductGrid";
import completeTripHero from "../assets/islamic/complete_trip.jpg";
import { Link } from "react-router-dom";
import { db } from "../firebase/config";
import { collection, getDocs } from "firebase/firestore";

const TripsComplete = () => (
  <>
    <Header />
    <TripProductGrid
      title="رحلات عمرة كاملة"
      description="باقات شاملة تتضمن كل ما تحتاجه لرحلة عمرة مميزة"
      heroImage={completeTripHero}
      tripType="complete"
    />
    <Footer />
  </>
);

export default TripsComplete;
