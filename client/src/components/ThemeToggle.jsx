import { motion } from 'framer-motion';
import { HiOutlineSun, HiOutlineMoon } from 'react-icons/hi2';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      onClick={toggleTheme}
      className="relative w-12 h-6 rounded-full flex items-center transition-colors duration-300 focus:outline-none"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
          : 'linear-gradient(135deg, #f59e0b, #fbbf24)',
      }}
      aria-label="Toggle theme"
    >
      <motion.div
        animate={{ x: isDark ? 24 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center"
      >
        {isDark ? (
          <HiOutlineMoon className="w-3 h-3 text-indigo-600" />
        ) : (
          <HiOutlineSun className="w-3 h-3 text-amber-500" />
        )}
      </motion.div>
    </motion.button>
  );
}
