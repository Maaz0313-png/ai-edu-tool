import { motion } from 'framer-motion';
import { useReducedMotion } from 'framer-motion';

const shimmer = {
    initial: { opacity: 0.4 },
    animate: { opacity: 1 },
    transition: { duration: 1.2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' },
};

export default function Skeleton({ className = '' }) {
    const shouldReduceMotion = useReducedMotion();

    return (
        <motion.div
            className={`rounded-md bg-gray-200 ${className}`}
            {...(shouldReduceMotion ? {} : shimmer)}
        />
    );
}
