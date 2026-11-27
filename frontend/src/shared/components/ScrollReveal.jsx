import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export default function ScrollReveal({ children, style = {}, className = '' }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.1 });

  return (
    <div ref={ref} style={{ width: '100%', height: '100%', ...style }} className={className}>
      {isInView && children}
    </div>
  );
}
