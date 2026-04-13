import axios from 'axios';
import { GeocodingResponse, GeocodingResult, WeatherApiResponse, WeatherData, DailyWeatherApiResponse } from '../types';
import { config } from '../config/env';

// ── Custom error type for city-not-found ─────────────────────────────────
export class CityNotFoundError extends Error {
    constructor(city: string) {
        super(`ไม่พบข้อมูลเมือง: "${city}" — ลองใช้ชื่อภาษาอังกฤษ เช่น "Bangkok", "Chiang Mai", "Tokyo"`);
        this.name = 'CityNotFoundError';
        Object.setPrototypeOf(this, CityNotFoundError.prototype);
    }
}

// ── ค่า config จาก .env (ไม่ hardcode URL หรือ timeout) ─────────────────
const GEOCODING_URL   = config.api.geocodingUrl;
const WEATHER_URL     = config.api.weatherUrl;
const REQUEST_TIMEOUT = config.api.timeoutMs;

// ── แปลงชื่อเมือง → พิกัด (lat/lon) ─────────────────────────────────────
export const getCoordinates = async (city: string): Promise<GeocodingResult> => {
    const response = await axios.get<GeocodingResponse>(GEOCODING_URL, {
        params: { name: city, count: 1, language: 'en', format: 'json' },
        timeout: REQUEST_TIMEOUT,
    });

    const results = response.data.results;
    if (!results || results.length === 0) {
        throw new CityNotFoundError(city);
    }
    return results[0];
};

// ── ดึงข้อมูลอากาศจากพิกัดจริงของแต่ละเมือง ────────────────────────────
export const fetchWeatherData = async (city: string): Promise<WeatherData> => {
    try {
        // 🔑 แก้ไข: แปลงชื่อเมืองเป็นพิกัดก่อนทุกครั้ง แทนการ hardcode
        const location = await getCoordinates(city);

        const response = await axios.get<WeatherApiResponse>(WEATHER_URL, {
            params: {
                latitude:              location.latitude,
                longitude:             location.longitude,
                current_weather:       true,
                hourly:                'relative_humidity_2m',
                timezone:              location.timezone ?? 'auto',
            },
            timeout: REQUEST_TIMEOUT,
        });

        // แนบชื่อเมืองไว้กับข้อมูลเพื่อให้ layer บนแสดงผลได้ถูกต้อง
        return {
            ...response.data,
            cityName: `${location.name}, ${location.country}`,
        };
    } catch (error) {
        console.error('Error fetching weather data:', error);
        throw error;
    }
};

// ── ดึงข้อมูลพยากรณ์อากาศรายวัน 7 วัน ────────────────────────────────────
export const fetchForecastData = async (city: string): Promise<{ cityName: string; data: DailyWeatherApiResponse }> => {
    const location = await getCoordinates(city);

    const response = await axios.get<DailyWeatherApiResponse>(WEATHER_URL, {
        params: {
            latitude:  location.latitude,
            longitude: location.longitude,
            daily:     'temperature_2m_max,temperature_2m_min,weathercode',
            timezone:  location.timezone ?? 'auto',
            forecast_days: 7,
        },
        timeout: REQUEST_TIMEOUT,
    });

    return {
        cityName: `${location.name}, ${location.country}`,
        data: response.data,
    };
};