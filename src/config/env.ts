import dotenv from 'dotenv';
import path from 'path';

// โหลด .env จาก root ของโปรเจกต์
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// ── Helper: อ่าน env variable และ throw ถ้าขาด ───────────────────────────
function requireEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`❌ Missing required environment variable: "${key}"\n   กรุณาคัดลอก .env.example เป็น .env และกรอกค่าให้ครบ`);
    }
    return value;
}

function optionalEnv(key: string, defaultValue: string): string {
    return process.env[key] ?? defaultValue;
}

// ── Config object (centralized) ───────────────────────────────────────────
export const config = {
    server: {
        port: parseInt(optionalEnv('PORT', '3000'), 10),
    },
    api: {
        geocodingUrl: optionalEnv('GEOCODING_API_URL', 'https://geocoding-api.open-meteo.com/v1/search'),
        weatherUrl:   optionalEnv('WEATHER_API_URL',   'https://api.open-meteo.com/v1/forecast'),
        // uncomment เมื่อใช้ API ที่ต้องการ key:
        // weatherApiKey: requireEnv('WEATHER_API_KEY'),
        timeoutMs: parseInt(optionalEnv('REQUEST_TIMEOUT_MS', '5000'), 10),
    },
} as const;

// ── Log config (ซ่อน keys ทุกตัว) ───────────────────────────────────────
export function logConfig(): void {
    console.log('⚙️  Config loaded:', {
        port:         config.server.port,
        geocodingUrl: config.api.geocodingUrl,
        weatherUrl:   config.api.weatherUrl,
        timeoutMs:    config.api.timeoutMs,
    });
}
