// ── Geocoding API ─────────────────────────────────────────────────────────
export interface GeocodingResult {
    name: string;
    country: string;
    latitude: number;
    longitude: number;
    timezone: string;
}

export interface GeocodingResponse {
    results?: GeocodingResult[];
}

// ── Open-Meteo Weather API ─────────────────────────────────────────────────
export interface CurrentWeather {
    temperature: number;
    windspeed: number;
    weathercode: number;
    time: string;
}

export interface WeatherApiResponse {
    latitude: number;
    longitude: number;
    timezone: string;
    current_weather: CurrentWeather;
    hourly: {
        time: string[];
        relative_humidity_2m: number[];
    };
}

// ── Internal: ข้อมูลอากาศพร้อมชื่อเมือง ─────────────────────────────────
export interface WeatherData extends WeatherApiResponse {
    cityName: string;
}

// ── Formatted output ──────────────────────────────────────────────────────
export interface FormattedWeather {
    city: string;
    temperature: string;
    humidity: string;
    windspeed: string;
    weatherDescription: string;
    updatedAt: string;
}

export type City = string;

// ── Daily Forecast ─────────────────────────────────────────────────────────
export interface DailyWeatherApiResponse {
    latitude: number;
    longitude: number;
    timezone: string;
    daily: {
        time: string[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        weathercode: number[];
    };
}

export interface DailyForecast {
    date: string;
    tempMax: string;
    tempMin: string;
    description: string;
}

export interface ForecastResponse {
    city: string;
    forecast: DailyForecast[];
}