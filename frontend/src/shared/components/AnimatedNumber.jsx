import React, { useEffect, useRef } from 'react';
import { motion, useSpring, useTransform, useInView } from 'framer-motion';

export default function AnimatedNumber({ value, format = 'number', prefix = '', suffix = '', style = {} }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });
  const spring = useSpring(0, { bounce: 0, duration: 1500 });
  
  useEffect(() => {
    if (isInView) {
      spring.set(value);
    }
  }, [value, spring, isInView]);

  const display = useTransform(spring, (current) => {
    if (format === 'currency') {
      return `${prefix}${Math.round(current).toLocaleString()} ${suffix}`.trim();
    }
    if (format === 'percentage') {
      return `${prefix}${current.toFixed(1)}${suffix}`.trim();
    }
    return `${prefix}${Math.round(current).toLocaleString()}${suffix}`.trim();
  });

  return (
    <motion.span ref={ref} style={style}>
      {display}
    </motion.span>
  );
}
