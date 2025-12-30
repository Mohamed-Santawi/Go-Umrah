import React from 'react';
import { motion } from 'framer-motion';
import { scrollAnimationVariants } from '../utils/useScrollAnimation';

/**
 * A reusable component that adds scroll fade-in animation to its children
 *
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child elements to animate
 * @param {string} props.className - Additional CSS classes
 * @param {number} props.delay - Animation delay in seconds
 * @param {boolean} props.staggerChildren - Whether to stagger children animations
 * @param {Object} props.customVariants - Custom animation variants
 * @param {Object} props.containerProps - Additional props for the container
 */
const ScrollFadeSection = ({
  children,
  className = '',
  delay = 0,
  staggerChildren = false,
  customVariants,
  ...containerProps
}) => {
  // Use custom variants or default scroll animation variants
  const variants = customVariants || scrollAnimationVariants;

  // If staggering children, use container variants
  const containerVariants = staggerChildren
    ? {
        hidden: { opacity: 1 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: 0.15,
            delayChildren: delay,
          },
        },
      }
    : variants;

  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.1, // Reduced from 0.3 for better mobile detection
        margin: "-50px" // Reduced from -100px for mobile screens
      }}
      custom={delay}
      {...containerProps}
    >
      {children}
    </motion.div>
  );
};

/**
 * A component that adds scroll fade-in animation to individual items within a ScrollFadeSection
 */
export const ScrollFadeItem = ({
  children,
  className = '',
  delay = 0,
  customVariants,
  ...itemProps
}) => {
  // Use custom variants or default scroll animation variants
  const variants = customVariants || scrollAnimationVariants;

  return (
    <motion.div
      className={className}
      variants={variants}
      custom={delay}
      {...itemProps}
    >
      {children}
    </motion.div>
  );
};

export default ScrollFadeSection;
