import React from 'react';
import { motion } from 'framer-motion';

export default function AnimatedCard({ children, delay = 0, className = 'glass-panel', style = {}, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
      whileHover={{ y: -5, boxShadow: '0 15px 30px -10px rgba(0, 0, 0, 0.2)' }}
      className={className}
      style={style}
      {...props}
    >
      {children}
    </motion.div>
  );
}
