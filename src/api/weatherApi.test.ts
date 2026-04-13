import axios from 'axios';
import {
    getCoordinates,
    fetchWeatherData,
    fetchForecastData,
    CityNotFoundError,
} from './weatherApi';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// ล้าง mock queue ก่อนทุกเทส ป้องกัน mockResolvedValueOnce ค้างข้ามเทส
beforeEach(() => {
    mockedAxios.get.mockReset();
});

// ── Fixtures ──────────────────────────────────────────────────────────────
const geoResult = {
    name: 'Bangkok',
    country: 'TH',
    latitude: 13.75,
    longitude: 100.517,
    timezone: 'Asia/Bangkok',
};

const weatherResponse = {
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
        relative_humidity_2m: [70],
    },
};

const forecastResponse = {
    latitude: 13.75,
    longitude: 100.517,
    timezone: 'Asia/Bangkok',
    daily: {
        time: ['2026-04-13', '2026-04-14'],
        temperature_2m_max: [35, 34],
        temperature_2m_min: [27, 26],
        weathercode: [1, 3],
    },
};

// ── getCoordinates ─────────────────────────────────────────────────────────
describe('getCoordinates', () => {
    it('คืน GeocodingResult เมื่อพบเมือง', async () => {
        mockedAxios.get.mockResolvedValueOnce({ data: { results: [geoResult] } });
        const result = await getCoordinates('Bangkok');
        expect(result).toEqual(geoResult);
    });

    it('โยน CityNotFoundError เมื่อ results ว่าง', async () => {
        mockedAxios.get.mockResolvedValueOnce({ data: { results: [] } });
        await expect(getCoordinates('InvalidCity')).rejects.toBeInstanceOf(CityNotFoundError);
    });

    it('โยน CityNotFoundError เมื่อไม่มี results field', async () => {
        mockedAxios.get.mockResolvedValueOnce({ data: {} });
        await expect(getCoordinates('NoResults')).rejects.toBeInstanceOf(CityNotFoundError);
    });

    it('CityNotFoundError มี message บอกชื่อเมือง', async () => {
        mockedAxios.get.mockResolvedValueOnce({ data: { results: [] } });
        await expect(getCoordinates('Atlantis')).rejects.toThrow('Atlantis');
    });

    it('โยน error เมื่อ network ล้มเหลว', async () => {
        mockedAxios.get.mockRejectedValueOnce(new Error('Network Error'));
        await expect(getCoordinates('Bangkok')).rejects.toThrow('Network Error');
    });
});

// ── fetchWeatherData ───────────────────────────────────────────────────────
describe('fetchWeatherData', () => {
    it('คืน WeatherData พร้อม cityName', async () => {
        mockedAxios.get
            .mockResolvedValueOnce({ data: { results: [geoResult] } })   // geocoding
            .mockResolvedValueOnce({ data: weatherResponse });            // weather

        const result = await fetchWeatherData('Bangkok');
        expect(result.cityName).toBe('Bangkok, TH');
        expect(result.current_weather.temperature).toBe(32);
    });

    it('โยน CityNotFoundError เมื่อไม่พบเมือง', async () => {
        mockedAxios.get.mockResolvedValueOnce({ data: { results: [] } });
        await expect(fetchWeatherData('Fake')).rejects.toBeInstanceOf(CityNotFoundError);
    });

    it('โยน error เมื่อ weather API ล้มเหลว', async () => {
        mockedAxios.get
            .mockResolvedValueOnce({ data: { results: [geoResult] } })
            .mockRejectedValueOnce(new Error('Weather API Error'));
        await expect(fetchWeatherData('Bangkok')).rejects.toThrow('Weather API Error');
    });
});

// ── fetchForecastData ──────────────────────────────────────────────────────
describe('fetchForecastData', () => {
    it('คืน cityName และ daily forecast data', async () => {
        mockedAxios.get
            .mockResolvedValueOnce({ data: { results: [geoResult] } })
            .mockResolvedValueOnce({ data: forecastResponse });

        const result = await fetchForecastData('Bangkok');
        expect(result.cityName).toBe('Bangkok, TH');
        expect(result.data.daily.time).toHaveLength(2);
        expect(result.data.daily.temperature_2m_max[0]).toBe(35);
    });

    it('โยน CityNotFoundError เมื่อไม่พบเมือง', async () => {
        mockedAxios.get.mockResolvedValueOnce({ data: { results: [] } });
        await expect(fetchForecastData('Nowhere')).rejects.toBeInstanceOf(CityNotFoundError);
    });
});

// ── CityNotFoundError ─────────────────────────────────────────────────────
describe('CityNotFoundError', () => {
    it('มี name เป็น CityNotFoundError', () => {
        const err = new CityNotFoundError('Atlantis');
        expect(err.name).toBe('CityNotFoundError');
    });

    it('เป็น instance ของ Error', () => {
        const err = new CityNotFoundError('Test');
        expect(err).toBeInstanceOf(Error);
    });
});
