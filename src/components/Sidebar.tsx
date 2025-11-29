"use client";

import { useState } from "react";
import { WeatherData } from "@/types/weather";
import LocationList from "./LocationList";
import WeatherDetails from "./WeatherDetails";
import { motion } from "framer-motion";

interface SidebarProps {
  data: WeatherData | null;
  onSearch: (city: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export default function Sidebar({ data, onSearch, isOpen, onToggle }: SidebarProps) {
  const [searchText, setSearchText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchText.trim()) {
      onSearch(searchText.trim());
      setSearchText("");
    }
  };

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: isOpen ? 0 : "100%" }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="absolute right-0 top-0 w-full md:w-[25%] h-full z-20">
      <div className="side-bar relative">
        {/* Close Button */}
        <button
          onClick={onToggle}
          className="absolute top-4 right-4 z-10 bg-white/10 backdrop-blur-md border border-white/20 rounded-full p-2 text-white hover:bg-white/20 transition-all hover:scale-110 active:scale-95"
          aria-label="Close sidebar">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <motion.form
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          onSubmit={handleSubmit}
          className="relative mb-8">
          <div className="relative">
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search location..."
              className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl px-6 py-4 pr-14 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 focus:bg-white/15 transition-all shadow-lg"
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-white/20 hover:bg-white/30 rounded-xl text-white transition-all hover:scale-105 active:scale-95">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-5 h-5">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
            </button>
          </div>
        </motion.form>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
          <LocationList onSelectCity={onSearch} />
          <WeatherDetails data={data} />
        </div>
      </div>
    </motion.div>
  );
}
