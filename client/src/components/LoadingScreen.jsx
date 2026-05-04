import { motion } from 'framer-motion';
import { HiOutlineAcademicCap } from 'react-icons/hi2';

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50"
      style={{ background: 'var(--bg-primary)' }}>
      <div className="flex flex-col items-center gap-4">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 360],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="w-16 h-16 rounded-2xl flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #6366f1, #06b6d4)' }}
        >
          <HiOutlineAcademicCap className="w-8 h-8 text-white" />
        </motion.div>
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-sm font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          Loading CGPA Insight...
        </motion.p>
      </div>
    </div>
  );
}
