import { Link } from "react-router-dom";
import { motion } from "framer-motion";
const Hero = ({
  title,
  description,
  image,
  isLink = false,
  linkText,
  linkURL,
}) => {
  return (
    <section
      className="hero-section relative h-[80vh] mt-5"
      style={{
        backgroundImage: `url(${image})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <motion.div
        className="hero-overlay absolute inset-0 bg-gradient-to-b from-black/30 to-black/40 flex flex-col justify-center items-center text-center text-white p-8"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <motion.div
          className="mt-24"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          <motion.h1
            className="text-4xl md:text-6xl font-bold mb-4 text-white"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
          >
            {title}
          </motion.h1>
          <motion.p
            className="text-lg md:text-2xl mt-6 text-white"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.6 }}
          >
            {description}
          </motion.p>
          {isLink && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.8 }}
            >
              <Link
                to={linkURL}
                className="mt-8 inline-block bg-white text-[#0c8a4d] px-8 py-3 rounded-lg font-semibold hover:bg-[#0c8a4d] hover:text-white transition-colors duration-300"
              >
                {linkText}
              </Link>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </section>
  );
};

export default Hero;
