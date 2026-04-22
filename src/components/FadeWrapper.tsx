// components/FadeWrapper.tsx (Client Component)
'use client'

import { motion } from 'framer-motion'

export default function FadeWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.2 }}
    className="w-full p-0 m-0"
    >
      {children}
    </motion.div>
  )
}