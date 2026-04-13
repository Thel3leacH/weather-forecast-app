import { fetchWeatherData, fetchForecastData } from '../api/weatherApi';
import { WeatherData, FormattedWeather, DailyForecast, ForecastResponse, DailyWeatherApiResponse } from '../types';
import { formatTemperature, formatHumidity, TempUnit } from '../utils/formatter';
import { Cache } from '../utils/cache';

export class WeatherService {
    private readonly weatherCache  = new Cache<WeatherData>();
    private readonly forecastCache = new Cache<{ cityName: string; data: DailyWeatherApiResponse }>();


    public async getWeatherData(city: string): Promise<WeatherData> {
        const key    = city.toLowerCase();
        const cached = this.weatherCache.get(key);
        if (cached) return cached;

        const data = await fetchWeatherData(city);
        this.weatherCache.set(key, data);
        return data;
    }

    public getFormattedWeather(weatherData: WeatherData, unit: TempUnit = 'c'): FormattedWeather {
        const current = weatherData.current_weather;

        // หา index โดย match timestamp ตรงๆ เพื่อป้องกัน timezone ของ server ไม่ตรงกับเมือง
        const hourIndex = weatherData.hourly.time.indexOf(current.time);
        const humidity  = hourIndex !== -1
            ? weatherData.hourly.relative_humidity_2m[hourIndex]
            : null;

        return {
            city:               weatherData.cityName,
            temperature:        formatTemperature(current.temperature, unit),
            humidity:           humidity !== null ? formatHumidity(humidity) : 'N/A',
            windspeed:          `${current.windspeed} km/h`,
            weatherDescription: this.describeWeatherCode(current.weathercode),
            updatedAt:          current.time,
        };
    }

    public async getForecast(city: string, unit: TempUnit = 'c'): Promise<ForecastResponse> {
        const key = city.toLowerCase();
        let   raw = this.forecastCache.get(key);

        if (!raw) {
            raw = await fetchForecastData(city);
            this.forecastCache.set(key, raw);
        }

        const { cityName, data } = raw;
        const forecast: DailyForecast[] = data.daily.time.map((date: string, i: number) => ({
            date,
            tempMax:     formatTemperature(data.daily.temperature_2m_max[i], unit),
            tempMin:     formatTemperature(data.daily.temperature_2m_min[i], unit),
            description: this.describeWeatherCode(data.daily.weathercode[i]),
        }));

        return { city: cityName, forecast };
    }

    private describeWeatherCode(code: number): string {
        const descriptions: Record<number, string> = {
            0:  'Clear sky',
            1:  'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
            45: 'Foggy',        48: 'Icy fog',
            51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Dense drizzle',
            61: 'Slight rain',   63: 'Moderate rain',    65: 'Heavy rain',
            71: 'Slight snow',   73: 'Moderate snow',    75: 'Heavy snow',
            77: 'Snow grains',
            80: 'Slight showers', 81: 'Moderate showers', 82: 'Violent showers',
            95: 'Thunderstorm',
        };
        return descriptions[code] ?? `Unknown (code: ${code})`;
    }
}