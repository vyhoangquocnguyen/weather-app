"use client";

import { useState, useEffect } from "react";
import { WeatherData } from "@/types/weather";
import { getWeatherData, getUnsplashImage } from "@/server/actions";
import MainWeather from "./MainWeather";
import Sidebar from "./Sidebar";

export default function WeatherLayout() {
  const [city, setCity] = useState("London");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const fetchWeather = async (searchCity: string) => {
    setLoading(true);
    try {
      const [weatherResult, imageUrl] = await Promise.all([getWeatherData(searchCity), getUnsplashImage(searchCity)]);

      if (weatherResult?.data) {
        setWeather(weatherResult.data);
        setCity(searchCity);
      }

      if (imageUrl) {
        setBackgroundImage(imageUrl);
      }
    } catch (error) {
      console.error("Failed to fetch weather", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(city);
  }, [city]);

  return (
    <div className="relative w-full h-screen bg-gray-900 overflow-hidden">
      {/* Main Weather - Full Width Background */}
      <div className="absolute inset-0">
        {loading && !weather ? (
          <div className="w-full h-full flex items-center justify-center text-white">Loading...</div>
        ) : (
          <MainWeather data={weather} backgroundImage={backgroundImage} />
        )}
      </div>

      {/* Toggle Button - Shows when sidebar is hidden */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="absolute top-6 right-6 z-30 bg-white/10 backdrop-blur-md border border-white/20 rounded-full p-4 text-white hover:bg-white/20 transition-all shadow-lg hover:scale-110 active:scale-95"
          aria-label="Open sidebar">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
      )}

      {/* Sidebar - Overlaid on Right */}
      <Sidebar
        data={weather}
        onSearch={fetchWeather}
        isOpen={isSidebarOpen}
        onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
      />
    </div>
  );
}
