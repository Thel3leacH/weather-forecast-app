import { Request, Response } from 'express';
import { WeatherService } from '../services/weatherService';
import { TempUnit } from '../utils/formatter';
import { CityNotFoundError } from '../api/weatherApi';

const CITY_REGEX = /^[a-zA-Z\u00C0-\u024F\u0E00-\u0E7F\s,.'\-]+$/;

export class WeatherController {
    private weatherService: WeatherService;

    constructor(weatherService: WeatherService) {
        this.weatherService = weatherService;
    }

    public async getWeather(req: Request, res: Response): Promise<void> {
        const city = (req.params.city as string)?.trim() || 'Bangkok';
        if (city.length < 2 || city.length > 100) {
            res.status(400).json({ error: 'City name must be between 2 and 100 characters.' });
            return;
        }
        if (!CITY_REGEX.test(city)) {
            res.status(400).json({ error: 'City name contains invalid characters.' });
            return;
        }
        const unit: TempUnit = (req.query.unit as string)?.toLowerCase() === 'f' ? 'f' : 'c';
        try {
            const weatherData      = await this.weatherService.getWeatherData(city);
            const formattedWeather = this.weatherService.getFormattedWeather(weatherData, unit);
            res.status(200).json(formattedWeather);
        } catch (error: any) {
            const isNotFound = error instanceof CityNotFoundError;
            res.status(isNotFound ? 404 : 500).json({ error: error.message });
        }
    }

    public async getForecast(req: Request, res: Response): Promise<void> {
        const city = (req.params.city as string)?.trim();
        if (!city || city.length < 2 || city.length > 100) {
            res.status(400).json({ error: 'City name must be between 2 and 100 characters.' });
            return;
        }
        if (!CITY_REGEX.test(city)) {
            res.status(400).json({ error: 'City name contains invalid characters.' });
            return;
        }
        const unit: TempUnit = (req.query.unit as string)?.toLowerCase() === 'f' ? 'f' : 'c';
        try {
            const forecast = await this.weatherService.getForecast(city, unit);
            res.status(200).json(forecast);
        } catch (error: any) {
            const isNotFound = error instanceof CityNotFoundError;
            res.status(isNotFound ? 404 : 500).json({ error: error.message });
        }
    }
}