import { WeatherService } from './weatherService';
import * as weatherApi from '../api/weatherApi';
import { WeatherData } from '../types';

jest.mock('../api/weatherApi');
const mockedApi = weatherApi as jest.Mocked<typeof weatherApi>;

// ── Fixtures ──────────────────────────────────────────────────────────────
const makeWeatherData = (overrides: Partial<WeatherData> = {}): WeatherData => ({
    cityName: 'Bangkok, TH',
    latitude: 13.75,
    longitude: 100.517,
    timezone: 'Asia/Bangkok',
    current_weather: {
        temperature: 32,
        windspeed: 15,
        weathercode: 1,
        time: '2026-04-13T12:00',
    },
    hourly: {
        time: ['2026-04-13T12:00'],
        relative_humidity_2m: [68],
    },
    ...overrides,
});

const forecastRaw = {
    cityName: 'Bangkok, TH',
    data: {
        latitude: 13.75,
        longitude: 100.517,
        timezone: 'Asia/Bangkok',
        daily: {
            time: ['2026-04-13', '2026-04-14'],
            temperature_2m_max: [35, 34],
            temperature_2m_min: [27, 26],
            weathercode: [1, 3],
        },
    },
};

// ── WeatherService ─────────────────────────────────────────────────────────
describe('WeatherService', () => {
    let service: WeatherService;

    beforeEach(() => {
        service = new WeatherService();
        jest.clearAllMocks();
    });

    // ── getWeatherData ─────────────────────────────────────────────────────
    describe('getWeatherData', () => {
        it('ดึงข้อมูลจาก API และคืน WeatherData', async () => {
            const data = makeWeatherData();
            mockedApi.fetchWeatherData.mockResolvedValueOnce(data);

            const result = await service.getWeatherData('Bangkok');
            expect(result.cityName).toBe('Bangkok, TH');
            expect(mockedApi.fetchWeatherData).toHaveBeenCalledWith('Bangkok');
        });

        it('cache hit: ไม่เรียก API ครั้งที่ 2', async () => {
            const data = makeWeatherData();
            mockedApi.fetchWeatherData.mockResolvedValueOnce(data);

            await service.getWeatherData('Bangkok');
            await service.getWeatherData('Bangkok');

            expect(mockedApi.fetchWeatherData).toHaveBeenCalledTimes(1);
        });

        it('cache key เป็น case-insensitive', async () => {
            const data = makeWeatherData();
            mockedApi.fetchWeatherData.mockResolvedValueOnce(data);

            await service.getWeatherData('Bangkok');
            await service.getWeatherData('BANGKOK');

            expect(mockedApi.fetchWeatherData).toHaveBeenCalledTimes(1);
        });

        it('โยน error เมื่อ API ล้มเหลว', async () => {
            mockedApi.fetchWeatherData.mockRejectedValueOnce(
                new weatherApi.CityNotFoundError('XYZ')
            );
            await expect(service.getWeatherData('XYZ')).rejects.toBeInstanceOf(
                weatherApi.CityNotFoundError
            );
        });
    });

    // ── getFormattedWeather ────────────────────────────────────────────────
    describe('getFormattedWeather', () => {
        it('แสดงอุณหภูมิหน่วย Celsius ถูกต้อง', () => {
            const data = makeWeatherData();
            const formatted = service.getFormattedWeather(data);
            expect(formatted.temperature).toBe('32.0 °C');
        });

        it('แสดงอุณหภูมิหน่วย Fahrenheit ถูกต้อง', () => {
            const data = makeWeatherData();
            const formatted = service.getFormattedWeather(data, 'f');
            expect(formatted.temperature).toBe('89.6 °F');
        });

        it('แสดง humidity ถูกต้องเมื่อ time ตรงกัน', () => {
            const data = makeWeatherData();
            const formatted = service.getFormattedWeather(data);
            expect(formatted.humidity).toBe('68%');
        });

        it('แสดง N/A เมื่อ hourly time ไม่ตรงกับ current time', () => {
            const data = makeWeatherData({
                current_weather: {
                    temperature: 30,
                    windspeed: 10,
                    weathercode: 0,
                    time: '2026-04-13T99:00', // ไม่มีใน hourly
                },
            });
            const formatted = service.getFormattedWeather(data);
            expect(formatted.humidity).toBe('N/A');
        });

        it('แสดง windspeed ถูกต้อง', () => {
            const data = makeWeatherData();
            const formatted = service.getFormattedWeather(data);
            expect(formatted.windspeed).toBe('15 km/h');
        });

        it('แสดง weatherDescription จาก weathercode ที่รู้จัก', () => {
            const data = makeWeatherData();
            const formatted = service.getFormattedWeather(data);
            expect(formatted.weatherDescription).toBe('Mainly clear');
        });

        it('แสดง Unknown สำหรับ weathercode ที่ไม่รู้จัก', () => {
            const data = makeWeatherData({
                current_weather: {
                    temperature: 30,
                    windspeed: 10,
                    weathercode: 999,
                    time: '2026-04-13T12:00',
                },
            });
            const formatted = service.getFormattedWeather(data);
            expect(formatted.weatherDescription).toContain('Unknown');
        });

        it('แสดงชื่อเมืองถูกต้อง', () => {
            const data = makeWeatherData();
            const formatted = service.getFormattedWeather(data);
            expect(formatted.city).toBe('Bangkok, TH');
        });
    });

    // ── getForecast ────────────────────────────────────────────────────────
    describe('getForecast', () => {
        it('คืน ForecastResponse พร้อม cityName', async () => {
            mockedApi.fetchForecastData.mockResolvedValueOnce(forecastRaw);
            const result = await service.getForecast('Bangkok');
            expect(result.city).toBe('Bangkok, TH');
            expect(result.forecast).toHaveLength(2);
        });

        it('แสดง tempMax และ tempMin ถูกต้อง', async () => {
            mockedApi.fetchForecastData.mockResolvedValueOnce(forecastRaw);
            const result = await service.getForecast('Bangkok');
            expect(result.forecast[0].tempMax).toBe('35.0 °C');
            expect(result.forecast[0].tempMin).toBe('27.0 °C');
        });

        it('แสดงอุณหภูมิ Fahrenheit ถูกต้อง', async () => {
            mockedApi.fetchForecastData.mockResolvedValueOnce(forecastRaw);
            const result = await service.getForecast('Bangkok', 'f');
            expect(result.forecast[0].tempMax).toBe('95.0 °F');
        });

        it('cache hit: ไม่เรียก API forecast ครั้งที่ 2', async () => {
            mockedApi.fetchForecastData.mockResolvedValueOnce(forecastRaw);
            await service.getForecast('Bangkok');
            await service.getForecast('Bangkok');
            expect(mockedApi.fetchForecastData).toHaveBeenCalledTimes(1);
        });
    });
});
