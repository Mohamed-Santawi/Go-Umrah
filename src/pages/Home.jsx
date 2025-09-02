import React from "react";
import kaaba from "../assets/islamic/kaaba_tawaf.jpg";
import mainHero from "../assets/hero-main.jpeg";
import Services from "../components/Services";
import WhyChooseUs from "../components/WhyChooseUs";
import Footer from "../components/Footer";
import Header from "../components/Header";
import Hero from "../components/Hero";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";

const Home = () => {
  return (
    <div className="min-h-screen bg-gray-50 ">
      <Helmet>
        <title>Go Umrah | Home</title>
        <meta
          name="description"
          content="Go Umrah platform - Book your Umrah trips, hotels, transportation, and more with ease and trust."
        />
      </Helmet>
      <Header />
      <motion.div
        initial={{ opacity: 0, y: 100, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{
          duration: 1.5,
          ease: [0.43, 0.13, 0.23, 0.96], // Custom easing curve for smoother motion
          delay: 0.3, // Add a slight delay for better effect
          opacity: { duration: 2 }, // Fade in takes longer
          scale: { duration: 1.8 }, // Scale animation is slower
        }}
      >
        <Hero
          title="منصة جو عمرة"
          description="خدمتكم... شرف وأجر"
          image={mainHero}
        />
        <Services motion={motion} />
        <WhyChooseUs motion={motion} />
      </motion.div>
      <Footer />
    </div>
  );
};

export default Home;
