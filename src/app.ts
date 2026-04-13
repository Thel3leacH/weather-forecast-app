import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { WeatherController } from './controllers/weatherController';
import { WeatherService } from './services/weatherService';
import { config, logConfig } from './config/env';

const app = express();
const port = config.server.port;

logConfig();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// ✅ Bug #1 & #2: สร้าง WeatherService ก่อน แล้วส่งเข้า WeatherController
const weatherService = new WeatherService();
const weatherController = new WeatherController(weatherService);

// ✅ Bug #3: ส่ง req, res ตรงๆ ให้ controller จัดการเอง
app.get('/weather/:city', (req, res) => {
    weatherController.getWeather(req, res);
});

app.get('/forecast/:city', (req, res) => {
    weatherController.getForecast(req, res);
});

// ─── 404 fallback ────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route not found' });
});

// ─── Global error handler ─────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});