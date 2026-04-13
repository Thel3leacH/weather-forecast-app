import { Request, Response } from 'express';
import { WeatherController } from './weatherController';
import { WeatherService } from '../services/weatherService';
import { CityNotFoundError } from '../api/weatherApi';

// ── Mock WeatherService ────────────────────────────────────────────────────
jest.mock('../services/weatherService');
const MockWeatherService = WeatherService as jest.MockedClass<typeof WeatherService>;

// ── Helper: สร้าง mock req/res ────────────────────────────────────────────
const mockRequest = (params: Record<string, string> = {}, query: Record<string, string> = {}): Partial<Request> => ({
    params,
    query,
});

const mockResponse = () => {
    const res: Partial<Response> = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json   = jest.fn().mockReturnValue(res);
    return res as Response;
};

// ── Fixtures ──────────────────────────────────────────────────────────────
const formattedWeather = {
    city: 'Bangkok, TH',
    temperature: '32.0 °C',
    humidity: '68%',
    windspeed: '15 km/h',
    weatherDescription: 'Mainly clear',
    updatedAt: '2026-04-13T12:00',
};

const forecastData = {
    city: 'Bangkok, TH',
    forecast: [
        { date: '2026-04-13', tempMax: '35.0 °C', tempMin: '27.0 °C', description: 'Mainly clear' },
    ],
};

// ── WeatherController ──────────────────────────────────────────────────────
describe('WeatherController', () => {
    let controller: WeatherController;
    let serviceMock: jest.Mocked<WeatherService>;

    beforeEach(() => {
        MockWeatherService.mockClear();
        controller = new WeatherController(new WeatherService() as jest.Mocked<WeatherService>);
        serviceMock = MockWeatherService.mock.instances[0] as jest.Mocked<WeatherService>;
    });

    // ── getWeather ─────────────────────────────────────────────────────────
    describe('getWeather', () => {
        it('คืน 200 พร้อมข้อมูลอากาศเมื่อสำเร็จ', async () => {
            serviceMock.getWeatherData.mockResolvedValueOnce({} as any);
            serviceMock.getFormattedWeather.mockReturnValueOnce(formattedWeather);
            const req = mockRequest({ city: 'Bangkok' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(formattedWeather);
        });

        it('คืน 404 เมื่อไม่พบเมือง (CityNotFoundError)', async () => {
            serviceMock.getWeatherData.mockRejectedValueOnce(new CityNotFoundError('Atlantis'));
            const req = mockRequest({ city: 'Atlantis' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('คืน 500 เมื่อเกิด server error', async () => {
            serviceMock.getWeatherData.mockRejectedValueOnce(new Error('Server Error'));
            const req = mockRequest({ city: 'Bangkok' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(500);
        });

        // ── Security: Input Validation ─────────────────────────────────────
        it('คืน 400 เมื่อชื่อเมืองสั้นเกินไป (< 2 ตัวอักษร)', async () => {
            const req = mockRequest({ city: 'A' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('คืน 400 เมื่อชื่อเมืองยาวเกินไป (> 100 ตัวอักษร)', async () => {
            const req = mockRequest({ city: 'A'.repeat(101) });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('คืน 400 เมื่อชื่อเมืองมี special characters อันตราย (XSS)', async () => {
            const req = mockRequest({ city: '<script>alert(1)</script>' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('คืน 400 เมื่อชื่อเมืองมี SQL injection characters', async () => {
            const req = mockRequest({ city: "Bangkok'; DROP TABLE users;--" });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('รับชื่อเมืองภาษาไทยได้', async () => {
            serviceMock.getWeatherData.mockResolvedValueOnce({} as any);
            serviceMock.getFormattedWeather.mockReturnValueOnce(formattedWeather);
            const req = mockRequest({ city: 'กรุงเทพ' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(200);
        });

        it('ใช้ unit Fahrenheit เมื่อ query unit=f', async () => {
            serviceMock.getWeatherData.mockResolvedValueOnce({} as any);
            serviceMock.getFormattedWeather.mockReturnValueOnce(formattedWeather);
            const req = mockRequest({ city: 'Bangkok' }, { unit: 'f' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(serviceMock.getFormattedWeather).toHaveBeenCalledWith(expect.anything(), 'f');
        });

        it('ใช้ unit Celsius เมื่อ query unit ไม่ถูกต้อง', async () => {
            serviceMock.getWeatherData.mockResolvedValueOnce({} as any);
            serviceMock.getFormattedWeather.mockReturnValueOnce(formattedWeather);
            const req = mockRequest({ city: 'Bangkok' }, { unit: 'invalid' });
            const res = mockResponse();
            await controller.getWeather(req as Request, res);
            expect(serviceMock.getFormattedWeather).toHaveBeenCalledWith(expect.anything(), 'c');
        });
    });

    // ── getForecast ────────────────────────────────────────────────────────
    describe('getForecast', () => {
        it('คืน 200 พร้อม forecast เมื่อสำเร็จ', async () => {
            serviceMock.getForecast.mockResolvedValueOnce(forecastData);
            const req = mockRequest({ city: 'Bangkok' });
            const res = mockResponse();
            await controller.getForecast(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(forecastData);
        });

        it('คืน 404 เมื่อไม่พบเมือง', async () => {
            serviceMock.getForecast.mockRejectedValueOnce(new CityNotFoundError('Nowhere'));
            const req = mockRequest({ city: 'Nowhere' });
            const res = mockResponse();
            await controller.getForecast(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('คืน 400 เมื่อชื่อเมืองว่าง', async () => {
            const req = mockRequest({ city: '' });
            const res = mockResponse();
            await controller.getForecast(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('คืน 400 เมื่อชื่อเมืองมี XSS payload', async () => {
            const req = mockRequest({ city: '"><img src=x onerror=alert(1)>' });
            const res = mockResponse();
            await controller.getForecast(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('คืน 400 เมื่อชื่อเมืองมีตัวเลขผสม special chars', async () => {
            const req = mockRequest({ city: 'City123!' });
            const res = mockResponse();
            await controller.getForecast(req as Request, res);
            expect(res.status).toHaveBeenCalledWith(400);
        });
    });
});
