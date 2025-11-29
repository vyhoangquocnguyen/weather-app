"use server";

import { WeatherData } from "@/types/weather";

type WeatherAndImage = {
  weather: WeatherData;
  image: string;
};

export async function getWeatherData(city: string): Promise<{ data?: WeatherData } | null> {
  const apiKey = process.env.WEATHER_API_KEY;

  try {
    const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${city}`, {
      next: {
        revalidate: 600, //cache for 10 mins
      },
    });
    const data = await response.json();
    return { data };
  } catch (error) {
    console.error("Error fetching weather data:", error);
    return null;
  }
}

export async function getUnsplashImage(city: string): Promise<string | null> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!accessKey) {
    console.error("Unsplash API key not found");
    return null;
  }

  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/random?query=${encodeURIComponent(city)},city,landscape&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${accessKey}`,
        },
        next: {
          revalidate: 1200, //cache for 20 mins
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Unsplash API error: ${response.status}`);
    }

    const data = await response.json();
    return data.urls?.full || null;
  } catch (error) {
    console.error("Error fetching Unsplash image:", error);
    return null;
  }
}

export async function getWeatherAndImage(searchCity: string): Promise<WeatherAndImage | null> {
  try {
    const [weatherResult, imageUrl] = await Promise.all([getWeatherData(searchCity), getUnsplashImage(searchCity)]);

    // Return null if either is missing (no need to throw)
    if (!weatherResult?.data || !imageUrl) {
      console.error("Incomplete data for:", searchCity);
      return null;
    }

    return {
      weather: weatherResult.data,
      image: imageUrl,
    };
  } catch (error) {
    console.error("Error fetching weather and image:", error);
    return null;
  }
}
