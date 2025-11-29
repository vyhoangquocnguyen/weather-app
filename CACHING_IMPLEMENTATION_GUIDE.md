# API Caching Implementation Guide

This guide will teach you how to implement caching to optimize API call performance in your weather app, reducing unnecessary API requests and improving user experience.

---

## 🎯 Why Cache API Calls?

### Problems Without Caching:

1. **Redundant API calls** - Fetching the same city multiple times wastes API quota
2. **Slow performance** - Every search makes a network request
3. **API rate limits** - You might hit API limits faster
4. **Poor UX** - Users wait for data they've already loaded

### Benefits of Caching:

- ✅ Instant results for previously searched cities
- ✅ Reduced API usage (saves money/quota)
- ✅ Better performance
- ✅ Works offline for cached data

---

## 📋 Caching Strategies

### 1. **Client-Side Memory Cache** (Simplest)

Store data in JavaScript memory during the session

**Pros:** Simple, fast **Cons:** Lost on page refresh

### 2. **localStorage Cache** (Persistent)

Store data in browser's localStorage

**Pros:** Persists across sessions **Cons:** Limited to ~5-10MB, only strings

### 3. **Next.js Cache** (Server-Side)

Use Next.js built-in caching with `fetch`

**Pros:** Automatic, server-side **Cons:** Less control

### 4. **React Query / SWR** (Advanced)

Use a data-fetching library

**Pros:** Automatic caching, revalidation, background updates **Cons:** Additional dependency

---

## 🚀 Implementation Options

We'll cover **3 approaches** from simple to advanced:

---

## Option 1: Simple Memory Cache (Easiest)

### Step 1: Create a Cache Utility

Create a new file: `src/lib/cache.ts`

```typescript
// src/lib/cache.ts

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class SimpleCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private ttl: number; // Time to live in milliseconds

  constructor(ttlMinutes: number = 10) {
    this.ttl = ttlMinutes * 60 * 1000;
  }

  set<T>(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if cache has expired
    const isExpired = Date.now() - entry.timestamp > this.ttl;

    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  clear(): void {
    this.cache.clear();
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    const isExpired = Date.now() - entry.timestamp > this.ttl;
    if (isExpired) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }
}

// Export singleton instances
export const weatherCache = new SimpleCache(10); // 10 minutes TTL
export const imageCache = new SimpleCache(60); // 60 minutes TTL
```

**Explanation:**

- `Map` stores key-value pairs (city name → weather data)
- `timestamp` tracks when data was cached
- `ttl` (time to live) determines how long data stays valid
- `get()` checks if data is expired before returning

---

### Step 2: Update Server Actions to Use Cache

Modify `src/server/actions.ts`:

```typescript
"use server";

import { WeatherData } from "@/types/weather";
import { weatherCache, imageCache } from "@/lib/cache";

export async function getWeatherData(city: string): Promise<{ data?: WeatherData } | null> {
  const apiKey = process.env.WEATHER_API_KEY;

  // Create cache key (lowercase for consistency)
  const cacheKey = `weather_${city.toLowerCase()}`;

  // Check cache first
  const cachedData = weatherCache.get<WeatherData>(cacheKey);
  if (cachedData) {
    console.log(`✅ Cache HIT for ${city}`);
    return { data: cachedData };
  }

  console.log(`❌ Cache MISS for ${city} - Fetching from API`);

  try {
    const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${city}`);
    const data = await response.json();

    // Store in cache
    weatherCache.set(cacheKey, data);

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

  // Create cache key
  const cacheKey = `image_${city.toLowerCase()}`;

  // Check cache first
  const cachedImage = imageCache.get<string>(cacheKey);
  if (cachedImage) {
    console.log(`✅ Image cache HIT for ${city}`);
    return cachedImage;
  }

  console.log(`❌ Image cache MISS for ${city} - Fetching from API`);

  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/random?query=${encodeURIComponent(city)},city,landscape&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${accessKey}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Unsplash API error: ${response.status}`);
    }

    const data = await response.json();
    const imageUrl = data.urls?.full || null;

    // Store in cache
    if (imageUrl) {
      imageCache.set(cacheKey, imageUrl);
    }

    return imageUrl;
  } catch (error) {
    console.error("Error fetching Unsplash image:", error);
    return null;
  }
}
```

**What Changed:**

1. Import cache utilities
2. Create unique cache keys (e.g., `weather_london`)
3. Check cache before making API call
4. Store results in cache after successful fetch
5. Added console logs to track cache hits/misses

---

### Step 3: Test It!

1. Search for "London" → API call made, data cached
2. Search for "London" again → Instant result from cache!
3. Wait 10 minutes → Cache expires, new API call made

---

## Option 2: localStorage Cache (Persistent)

This survives page refreshes!

### Step 1: Create localStorage Cache Utility

Create `src/lib/localStorage-cache.ts`:

```typescript
// src/lib/localStorage-cache.ts

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class LocalStorageCache {
  private prefix: string;
  private ttl: number;

  constructor(prefix: string, ttlMinutes: number = 10) {
    this.prefix = prefix;
    this.ttl = ttlMinutes * 60 * 1000;
  }

  private getKey(key: string): string {
    return `${this.prefix}_${key}`;
  }

  set<T>(key: string, data: T): void {
    try {
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
      };
      localStorage.setItem(this.getKey(key), JSON.stringify(entry));
    } catch (error) {
      console.error("Error writing to localStorage:", error);
    }
  }

  get<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(this.getKey(key));

      if (!item) {
        return null;
      }

      const entry: CacheEntry<T> = JSON.parse(item);

      // Check if expired
      const isExpired = Date.now() - entry.timestamp > this.ttl;

      if (isExpired) {
        this.remove(key);
        return null;
      }

      return entry.data;
    } catch (error) {
      console.error("Error reading from localStorage:", error);
      return null;
    }
  }

  remove(key: string): void {
    localStorage.removeItem(this.getKey(key));
  }

  clear(): void {
    const keys = Object.keys(localStorage);
    keys.forEach((key) => {
      if (key.startsWith(this.prefix)) {
        localStorage.removeItem(key);
      }
    });
  }

  has(key: string): boolean {
    const data = this.get(key);
    return data !== null;
  }
}

export const weatherCache = new LocalStorageCache("weather", 10);
export const imageCache = new LocalStorageCache("image", 60);
```

**Key Differences:**

- Uses `localStorage.setItem()` and `localStorage.getItem()`
- Serializes data to JSON strings
- Persists across browser sessions
- Has size limits (~5-10MB)

---

### Step 2: Use in Client Components

Since localStorage only works in the browser, use it in client components:

Update `src/components/WeatherLayout.tsx`:

```typescript
"use client";

import { useState, useEffect } from "react";
import { WeatherData } from "@/types/weather";
import { getWeatherData, getUnsplashImage } from "@/server/actions";
import { weatherCache, imageCache } from "@/lib/localStorage-cache";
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

    const cacheKey = searchCity.toLowerCase();

    // Check localStorage cache first
    const cachedWeather = weatherCache.get<WeatherData>(cacheKey);
    const cachedImage = imageCache.get<string>(cacheKey);

    if (cachedWeather && cachedImage) {
      console.log(`✅ Using cached data for ${searchCity}`);
      setWeather(cachedWeather);
      setBackgroundImage(cachedImage);
      setCity(searchCity);
      setLoading(false);
      return;
    }

    console.log(`❌ Fetching fresh data for ${searchCity}`);

    try {
      const [weatherResult, imageUrl] = await Promise.all([getWeatherData(searchCity), getUnsplashImage(searchCity)]);

      if (weatherResult?.data) {
        setWeather(weatherResult.data);
        setCity(searchCity);
        // Cache the weather data
        weatherCache.set(cacheKey, weatherResult.data);
      }

      if (imageUrl) {
        setBackgroundImage(imageUrl);
        // Cache the image URL
        imageCache.set(cacheKey, imageUrl);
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

  return <div className="relative w-full h-screen bg-gray-900 overflow-hidden">{/* ... rest of your component */}</div>;
}
```

**Benefits:**

- Data persists even after page refresh
- Faster initial load for previously searched cities
- Reduces API calls significantly

---

## Option 3: Next.js Built-in Fetch Cache (Server-Side)

Next.js automatically caches `fetch` requests!

### Update Server Actions:

```typescript
"use server";

import { WeatherData } from "@/types/weather";

export async function getWeatherData(city: string): Promise<{ data?: WeatherData } | null> {
  const apiKey = process.env.WEATHER_API_KEY;

  try {
    const response = await fetch(`https://api.weatherapi.com/v1/current.json?key=${apiKey}&q=${city}`, {
      next: {
        revalidate: 600, // Cache for 10 minutes (600 seconds)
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
          revalidate: 3600, // Cache for 1 hour (3600 seconds)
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
```

**Key Points:**

- `next: { revalidate: 600 }` caches the response for 10 minutes
- Automatic server-side caching
- No additional code needed
- Works across all users (shared cache)

---

## 🎯 Recommended Approach

**For Your Weather App, I recommend Option 2 (localStorage):**

### Why?

1. ✅ Persists across page refreshes
2. ✅ User-specific cache (each user's searches)
3. ✅ Works well with dynamic city searches
4. ✅ Simple to implement
5. ✅ Good balance of performance and control

### Implementation Steps:

1. **Create the cache utility** (`src/lib/localStorage-cache.ts`)
2. **Update WeatherLayout** to check cache before API calls
3. **Store results** in cache after successful fetches
4. **Set appropriate TTL** (10 min for weather, 60 min for images)

---

## 📊 Cache Strategy Comparison

| Feature         | Memory Cache   | localStorage     | Next.js Cache   |
| --------------- | -------------- | ---------------- | --------------- |
| **Persistence** | Session only   | Across sessions  | Server-side     |
| **Speed**       | Fastest        | Fast             | Fast            |
| **Size Limit**  | RAM limit      | ~5-10MB          | No limit        |
| **Shared**      | No             | No               | Yes (all users) |
| **Complexity**  | Simple         | Simple           | Automatic       |
| **Best For**    | Temporary data | User preferences | Static content  |

---

## 🔧 Advanced: Cache Invalidation

### Manual Cache Clear

Add a button to clear cache:

```typescript
import { weatherCache, imageCache } from "@/lib/localStorage-cache";

function ClearCacheButton() {
  const handleClear = () => {
    weatherCache.clear();
    imageCache.clear();
    alert("Cache cleared!");
  };

  return <button onClick={handleClear}>Clear Cache</button>;
}
```

### Automatic Cache Refresh

Update cache in background while showing old data:

```typescript
const fetchWeather = async (searchCity: string) => {
  const cacheKey = searchCity.toLowerCase();
  const cachedData = weatherCache.get<WeatherData>(cacheKey);

  // Show cached data immediately
  if (cachedData) {
    setWeather(cachedData);
    setLoading(false);
  }

  // Fetch fresh data in background
  const freshData = await getWeatherData(searchCity);
  if (freshData?.data) {
    setWeather(freshData.data);
    weatherCache.set(cacheKey, freshData.data);
  }
};
```

---

## 📈 Monitoring Cache Performance

Add analytics to track cache effectiveness:

```typescript
let cacheHits = 0;
let cacheMisses = 0;

export function getCacheStats() {
  const total = cacheHits + cacheMisses;
  const hitRate = total > 0 ? (cacheHits / total) * 100 : 0;

  return {
    hits: cacheHits,
    misses: cacheMisses,
    hitRate: hitRate.toFixed(2) + "%",
  };
}

// In your cache get method:
const data = cache.get(key);
if (data) {
  cacheHits++;
} else {
  cacheMisses++;
}
```

---

## ⚠️ Important Considerations

### 1. **Cache Key Consistency**

Always normalize cache keys:

```typescript
const cacheKey = city.toLowerCase().trim();
```

### 2. **Handle Cache Errors**

Wrap cache operations in try-catch:

```typescript
try {
  weatherCache.set(key, data);
} catch (error) {
  console.error("Cache write failed:", error);
  // Continue without caching
}
```

### 3. **Set Appropriate TTL**

- Weather: 5-10 minutes (changes frequently)
- Images: 30-60 minutes (static)
- User preferences: Days/weeks

### 4. **Storage Limits**

localStorage has ~5-10MB limit. Monitor usage:

```typescript
function getStorageSize() {
  let total = 0;
  for (let key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      total += localStorage[key].length + key.length;
    }
  }
  return (total / 1024).toFixed(2) + " KB";
}
```

---

## 🚀 Next Steps

1. **Implement localStorage cache** (Option 2)
2. **Test cache hits/misses** with console logs
3. **Monitor performance** improvement
4. **Adjust TTL** based on your needs
5. **Add cache clear button** for users

---

## 📚 Further Reading

- [Next.js Data Fetching](https://nextjs.org/docs/app/building-your-application/data-fetching)
- [Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)
- [React Query](https://tanstack.com/query/latest) (for advanced caching)
- [SWR](https://swr.vercel.app/) (Stale-While-Revalidate)

---

Happy caching! 🎉
