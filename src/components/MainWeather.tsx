import { WeatherData } from "@/types/weather";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";

interface MainWeatherProps {
  data: WeatherData | null;
  backgroundImage?: string | null;
}

export default function MainWeather({ data, backgroundImage }: MainWeatherProps) {
  if (!data) return null;

  const { name } = data.location;
  const { temp_c, condition } = data.current;
  const date = new Date(data.location.localtime);

  // Fallback image if Unsplash doesn't return one
  const bgImage =
    backgroundImage || "https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?q=80&w=2574&auto=format&fit=crop";

  return (
    <div className="relative w-full h-full flex flex-col justify-end p-12 text-white overflow-hidden">
      {/* Animated Background Image */}
      <AnimatePresence mode="wait">
        <motion.div
          key={bgImage}
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="absolute inset-0 z-0">
          <Image src={bgImage} alt={`${name} cityscape`} fill className="object-cover opacity-80" priority />
          <div className="absolute inset-0 bg-linear-to-r from-black/60 to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Animated Weather Content */}
      <motion.div
        key={name}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
        className="relative z-10 flex items-end gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3, ease: "backOut" }}
          className="text-9xl font-bold tracking-tighter">
          {Math.round(temp_c)}°
        </motion.div>
        <div className="mb-4">
          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="text-6xl font-bold mb-2">
            {name}
          </motion.h1>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="flex items-center gap-4 text-lg text-white/80">
            <span>
              {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} -{" "}
              {date.toLocaleDateString([], { weekday: "long", day: "numeric", month: "short", year: "2-digit" })}
            </span>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="flex items-center gap-2 mt-2">
            <Image src={`https:${condition.icon}`} alt={condition.text} width={32} height={32} />
            <span className="text-xl">{condition.text}</span>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
