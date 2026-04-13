import axios from 'axios';
import { formatTemperature, formatHumidity } from '../utils/formatter';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL   = 'https://api.open-meteo.com/v1/forecast';

// ── 1. รับชื่อเมืองจาก command line argument ───────────────────────────────
const city = process.argv[2];

if (!city) {
    console.error('❌  กรุณาระบุชื่อเมือง เช่น: ts-node src/scripts/fetchWeather.ts Bangkok');
    process.exit(1);
}

// ── 2. แปลงชื่อเมือง → พิกัด (lat/lon) ผ่าน Open-Meteo Geocoding API ───────
async function getCoordinates(cityName: string): Promise<{ lat: number; lon: number; displayName: string }> {
    const response = await axios.get(GEOCODING_URL, {
        params: { name: cityName, count: 1, language: 'en', format: 'json' }
    });

    const results = response.data.results;
    if (!results || results.length === 0) {
        throw new Error(`ไม่พบข้อมูลเมือง: "${cityName}"`);
    }

    const { latitude, longitude, name, country } = results[0];
    return { lat: latitude, lon: longitude, displayName: `${name}, ${country}` };
}

// ── 3. ดึงข้อมูลอากาศจาก Open-Meteo โดยใช้พิกัดที่ได้ ─────────────────────
async function getWeather(lat: number, lon: number) {
    const response = await axios.get(WEATHER_URL, {
        params: {
            latitude: lat,
            longitude: lon,
            current_weather: true,
            hourly: 'relative_humidity_2m',
            timezone: 'auto'
        }
    });
    return response.data;
}

// ── 4. แปลง weather code → คำอธิบายภาษาอังกฤษ ────────────────────────────
function describeWeatherCode(code: number): string {
    const descriptions: Record<number, string> = {
        0: 'Clear sky ☀️',
        1: 'Mainly clear 🌤️', 2: 'Partly cloudy ⛅', 3: 'Overcast ☁️',
        45: 'Foggy 🌫️', 48: 'Icy fog 🌫️',
        51: 'Light drizzle 🌦️', 53: 'Moderate drizzle 🌦️', 55: 'Dense drizzle 🌧️',
        61: 'Slight rain 🌧️', 63: 'Moderate rain 🌧️', 65: 'Heavy rain 🌧️',
        80: 'Slight showers 🌦️', 81: 'Moderate showers 🌧️', 82: 'Violent showers ⛈️',
        95: 'Thunderstorm ⛈️',
    };
    return descriptions[code] ?? `Weather code ${code}`;
}

// ── 5. Main ────────────────────────────────────────────────────────────────
(async () => {
    try {
        console.log(`\n🔍  ค้นหาข้อมูลเมือง "${city}"...`);

        const { lat, lon, displayName } = await getCoordinates(city);
        console.log(`📍  พบเมือง: ${displayName} (${lat}, ${lon})`);

        const data = await getWeather(lat, lon);
        const current = data.current_weather;

        // 🔑 Fix timezone bug: match timestamp ตรงๆ แทน getHours() เพื่อป้องกัน timezone ของ server ไม่ตรงกับเมือง
        const hourIndex = (data.hourly.time as string[]).indexOf(current.time);
        const humidity  = hourIndex !== -1 ? data.hourly.relative_humidity_2m[hourIndex] : null;

        console.log('\n====================================');
        console.log(`🌆  สภาพอากาศ: ${displayName}`);
        console.log('====================================');
        console.log(`🌡️   อุณหภูมิ    : ${formatTemperature(current.temperature)}`);
        console.log(`💧  ความชื้น    : ${humidity !== null ? formatHumidity(humidity) : 'N/A'}`);
        console.log(`💨  ความเร็วลม  : ${current.windspeed} km/h`);
        console.log(`🌤️   สภาพฟ้า    : ${describeWeatherCode(current.weathercode)}`);
        console.log(`🕐  เวลาที่อัปเดต: ${current.time}`);
        console.log('====================================\n');

    } catch (error: any) {
        console.error(`❌  เกิดข้อผิดพลาด: ${error.message}`);
        process.exit(1);
    }
})();
