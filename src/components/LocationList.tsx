import { motion } from "framer-motion";

interface LocationListProps {
  onSelectCity: (city: string) => void;
}

export default function LocationList({ onSelectCity }: LocationListProps) {
  const locations = ["Toronto", "Manchester", "New York", "California"];

  return (
    <div className="w-full mt-6 mb-6">
      <ul className="space-y-4 text-white/60">
        {locations.map((city, index) => (
          <motion.li
            key={city}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            whileHover={{ x: 5, color: "#ffffff" }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelectCity(city)}
            className="cursor-pointer transition-colors text-lg">
            {city}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
