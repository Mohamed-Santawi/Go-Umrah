import React from "react";
import { Helmet } from "react-helmet-async";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import Header from "../components/Header";
import Footer from "../components/Footer";
import hotelsHero from "../assets/islamic/hotels_hero.jpg";
import makaHotels from "../assets/islamic/makkah_hotels.jpg";
import madinaHotels from "../assets/islamic/madinah_hotels.jpg";
import Hero from "../components/Hero";
import { Link } from "react-router-dom";

const gridVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};
const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

const Hotels = () => {
  const hotels = [
    {
      id: 1,
      name: "فنادق مكة المكرمة",
      location: "مكة المكرمة",
      rating: 4.8,
      image: makaHotels,
    },
    {
      id: 2,
      name: "فنادق المدينة المنورة",
      location: "المدينة المنورة",
      rating: 4.8,
      image: madinaHotels,
    },
    // Add more hotels as needed
  ];

  return (
    <>
      <Helmet>
        <title>Hotels | Go Umrah</title>

        <meta
          name="description"
          content="Find and book hotels in Makkah and Madinah at the best prices with Go Umrah."
        />
      </Helmet>
      <Header />
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <Hero
          title="فنادق جو عمرة"
          description="أفضل الفنادق في مكة المكرمة والمدينة المنورة بأسعار تنافسية"
          image={hotelsHero}
        />
      </motion.div>
      <motion.section
        className="min-h-screen bg-gray-50 pt-16 px-4 sm:px-6 lg:px-8"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
      >
        <motion.h1
          className="text-4xl font-bold text-center mb-6 text-[hsl(173,100%,25%)]"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          viewport={{ once: true }}
        >
          فنادق مكة والمدينة
          <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45_85%_60%)]"></span>
        </motion.h1>
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2  gap-8"
          variants={gridVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
        >
          {hotels.map((hotel) => (
            <motion.div
              key={hotel.id}
              className="bg-white  rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 p-3"
              variants={cardVariants}
            >
              <img
                src={hotel.image}
                alt={hotel.name}
                className="w-full h-60 object-cover rounded-md"
              />
              <div className="p-6">
                <div className="flex justify-between items-start mb-8">
                  <h1 className="text-3xl font-semibold text-[hsl(173,100%,25%)] text-center">
                    {hotel.name}
                  </h1>
                  <span className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded-full text-sm">
                    {hotel.rating} ⭐
                  </span>
                </div>
                <div className="flex justify-center items-center w-full">
                  <Link
                    to={`${
                      hotel.name === "فنادق مكة المكرمة"
                        ? "/makkah-hotels"
                        : "/madina-hotels"
                    }`}
                    className="bg-[hsl(173,100%,25%)]  w-full max-w-[80%] mx-auto text-center text-white px-4 py-2 rounded-md hover:bg-[hsl(45_85%_60%)] hover:text-[hsl(173,100%,25%)] transition-colors ease-in-out duration-300"
                  >
                    عرض الفنادق
                  </Link>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </motion.section>
      <Footer />
    </>
  );
};

export default Hotels;
