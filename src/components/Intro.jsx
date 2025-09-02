import React, { useEffect, useRef, useState } from "react";
import kaabaImage from "../assets/kaaba.jpg";
import logoImage from "../assets/logoNew.png";
import logoImage2 from "../assets/logo-New.png";
import newLogo from "../assets/logoNew.jpg";
import backgroundAudio from "../assets/sound.mp3";
import { VscUnmute } from "react-icons/vsc";
import { VscMute } from "react-icons/vsc";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const fadeInVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 1 } },
};

const buttonVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 1.2, delay: 0.5 } },
  hover: { scale: 1.05, backgroundColor: "hsl(173,100%,30%)" },
  tap: { scale: 0.98 },
};

const Intro = () => {
  const particlesRef = useRef(null);
  const audioRef = useRef(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const navigate = useNavigate();

  const handleClick = () => {
    navigate("/home"); // Or replace with "/home" if your home route is different
  };
  useEffect(() => {
    // Audio setup
    audioRef.current = new Audio(backgroundAudio);
    audioRef.current.loop = true;
    audioRef.current.volume = 0.5; // Set initial volume to 50%

    // Particles setup
    const particlesContainer = particlesRef.current;
    if (!particlesContainer) return;

    const createParticle = () => {
      const particle = document.createElement("div");
      particle.classList.add("particle");

      // Random size between 2px and 6px
      const size = Math.random() * 4 + 2;
      particle.style.width = `${size}px`;
      particle.style.height = `${size}px`;

      // Random horizontal position
      const x = Math.random() * 100;
      particle.style.left = `${x}%`;

      // Random animation duration between 8s and 12s (much slower)
      const duration = Math.random() * 4 + 8;
      particle.style.animationDuration = `${duration}s`;

      particlesContainer.appendChild(particle);

      // Remove particle after animation completes
      setTimeout(() => {
        particle.remove();
      }, duration * 1000);
    };

    // Create particles less frequently (every 600ms)
    const interval = setInterval(createParticle, 600);

    // Clean up function
    return () => {
      clearInterval(interval);
      if (particlesContainer) {
        while (particlesContainer.firstChild) {
          particlesContainer.removeChild(particlesContainer.firstChild);
        }
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleAudioPlay = async () => {
    if (!audioRef.current) return;

    try {
      if (!isAudioPlaying) {
        await audioRef.current.play();
        setIsAudioPlaying(true);
      } else {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      }
    } catch (error) {
      console.error("Audio playback failed:", error);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Background Image with fade-in animation */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-fade-in"
        style={{ backgroundImage: `url(${kaabaImage})` }}
      />

      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-black opacity-50"></div>

      {/* Particles Container */}
      <div ref={particlesRef} className="absolute inset-0 z-0"></div>

      {/* Content Container */}
      <motion.div
        className="relative z-10 h-full flex flex-col items-center justify-center text-center p-4"
        variants={fadeInVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="logo-container mb-1" variants={fadeInVariants}>
          <img
            src={logoImage2}
            alt="جو عمرة"
            className="logo w-40 h-40 object-contain"
          />
        </motion.div>
        <motion.h1
          className="text-4xl md:text-6xl font-bold mb-4 text-white"
          variants={fadeInVariants}
        >
          منصة جو عمرة
        </motion.h1>
        <motion.p
          className="text-lg md:text-xl mb-8 text-white"
          variants={fadeInVariants}
        >
          خدمتكم... شرف وأجر
        </motion.p>
        <motion.button
          onClick={handleClick}
          className="enter-btn px-8 py-3 border border-transparent text-base font-medium rounded-3xl text-white cursor-pointer md:py-4 md:text-lg md:px-10"
          style={{ backgroundColor: "hsl(173,100%,25%)" }}
          variants={buttonVariants}
          whileHover="hover"
          whileTap="tap"
        >
          استكشف خدماتنا
        </motion.button>

        {/* Audio Control Button */}
        <button
          onClick={handleAudioPlay}
          className="audio-fade-in absolute bottom-8 right-10 z-20 text-white text-2xl bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-70 transition-all duration-300 cursor-pointer"
        >
          {isAudioPlaying ? <VscUnmute /> : <VscMute />}
        </button>
      </motion.div>
    </div>
  );
};

export default Intro;
