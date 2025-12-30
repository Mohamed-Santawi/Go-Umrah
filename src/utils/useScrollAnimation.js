import { useEffect, useState, useRef } from "react";
import { useInView } from "framer-motion";

/**
 * Custom hook for scroll-triggered animations
 * @param {Object} options - Configuration options
 * @param {number} options.threshold - Visibility threshold (0-1)
 * @param {boolean} options.once - Whether to trigger only once
 * @param {number} options.delay - Delay before animation starts (in seconds)
 * @returns {Object} - Animation properties and ref
 */
export const useScrollAnimation = (options = {}) => {
  const { threshold = 0.1, once = true, delay = 0 } = options; // Reduced default threshold from 0.2 to 0.1
  const ref = useRef(null);
  const isInView = useInView(ref, { once, amount: threshold });
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (isInView && !hasAnimated) {
      const timer = setTimeout(() => {
        setHasAnimated(true);
      }, delay * 1000);

      return () => clearTimeout(timer);
    }
  }, [isInView, hasAnimated, delay]);

  return {
    ref,
    style: {
      opacity: isInView || hasAnimated ? 1 : 0,
      transform: isInView || hasAnimated ? "translateY(0)" : "translateY(40px)",
      transition: `opacity 0.7s ease, transform 0.7s ease ${delay}s`,
    },
    isInView: isInView || hasAnimated,
  };
};

/**
 * Predefined animation variants for Framer Motion
 */
export const scrollAnimationVariants = {
  hidden: { opacity: 0, y: 60 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: [0.25, 0.46, 0.45, 0.94],
      delay,
    },
  }),
};

/**
 * Staggered children animation for lists and grids
 */
export const staggerContainerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2,
    },
  },
};

/**
 * Fade-in animation for individual items
 */
export const fadeInVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut",
    },
  },
};

/**
 * Scale animation for hover effects
 */
export const scaleVariants = {
  hover: {
    scale: 1.05,
    transition: {
      duration: 0.3,
      ease: "easeOut",
    },
  },
  tap: {
    scale: 0.98,
  },
};
