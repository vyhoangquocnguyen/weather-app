import { WeatherData } from "@/types/weather";
import { motion } from "framer-motion";

interface WeatherDetailsProps {
  data: WeatherData | null;
}

export default function WeatherDetails({ data }: WeatherDetailsProps) {
  if (!data) return null;

  const { temp_c, temp_f, feelslike_c, feelslike_f, humidity, wind_kph, cloud, precip_mm } = data.current;

  const details = [
    { label: "Temperature", value: `${temp_c}°C / ${temp_f}°F` },
    { label: "Feels Like", value: `${feelslike_c}°C / ${feelslike_f}°F` },
    { label: "Cloudy", value: `${cloud}%` },
    { label: "Humidity", value: `${humidity}%` },
    { label: "Wind", value: `${wind_kph}km/h` },
    { label: "Rain", value: `${precip_mm}mm` },
  ];

  return (
    <div className="w-full mt-8">
      <h3 className="text-white font-medium mb-6 border-b border-white/20 pb-4">Weather Details</h3>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={{
          visible: {
            transition: {
              staggerChildren: 0.08,
            },
          },
        }}
        className="space-y-6">
        {details.map((detail, index) => (
          <motion.div
            key={detail.label}
            variants={{
              hidden: { opacity: 0, x: -20 },
              visible: { opacity: 1, x: 0 },
            }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex justify-between items-center text-white/80">
            <span className="font-light">{detail.label}</span>
            <span className="font-medium">{detail.value}</span>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
