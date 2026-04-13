# 🌤️ Weather Forecast App

แอปพยากรณ์อากาศ real-time จาก [Open-Meteo API](https://open-meteo.com/) รองรับ**เมืองทั่วโลก** สร้างด้วย **TypeScript + Express**

---

## 🗂️ โครงสร้างโปรเจกต์

```
weather-forecast-app/
├── src/
│   ├── app.ts                           # Express server — entry point
│   ├── api/
│   │   ├── weatherApi.ts                # Geocoding + Weather API calls
│   │   └── weatherApi.test.ts
│   ├── config/
│   │   ├── env.ts                       # โหลด .env และ export config object
│   │   └── env.test.ts
│   ├── controllers/
│   │   ├── weatherController.ts         # รับ HTTP Request → เรียก Service → ส่ง Response
│   │   └── weatherController.test.ts
│   ├── services/
│   │   ├── weatherService.ts            # Business logic: cache, format, map ข้อมูล
│   │   └── weatherService.test.ts
│   ├── utils/
│   │   ├── cache.ts                     # In-memory cache (TTL 10 นาที, FIFO eviction)
│   │   ├── cache.test.ts
│   │   ├── formatter.ts                 # แปลงอุณหภูมิ (°C / °F) และความชื้น
│   │   └── formatter.test.ts
│   ├── scripts/
│   │   └── fetchWeather.ts              # CLI script: แสดงผลใน terminal
│   └── types/
│       └── index.ts                     # TypeScript interfaces ทั้งหมด
├── .env                                 # ค่า config จริง (ไม่ commit)
├── .env.example                         # Template สำหรับทีม
├── .gitignore
├── package.json
└── tsconfig.json
```

---

## ⚙️ ความต้องการของระบบ

| เครื่องมือ | เวอร์ชันขั้นต่ำ |
|-----------|---------------|
| Node.js   | >= 14.x       |
| npm       | >= 6.x        |

---

## 🚀 วิธีติดตั้งและรัน

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. ตั้งค่า environment
cp .env.example .env   # แล้วแก้ไขค่าตามต้องการ

# 3. รัน REST API server
npm run dev
# → http://localhost:3000

# 4. รัน CLI script
npm run weather -- Bangkok
```

---

## 🌐 API Endpoints

### `GET /weather/:city`

```bash
curl http://localhost:3000/weather/Bangkok
curl "http://localhost:3000/weather/Bangkok?unit=f"   # Fahrenheit
```

**200 OK**
```json
{
  "city": "Bangkok, TH",
  "temperature": "32.0 °C",
  "humidity": "68%",
  "windspeed": "15 km/h",
  "weatherDescription": "Mainly clear",
  "updatedAt": "2026-04-13T12:00"
}
```

| Status | เหตุการณ์ |
|--------|----------|
| 400 | ชื่อเมืองไม่ถูกต้อง (< 2 ตัว, > 100 ตัว หรือมี special characters) |
| 404 | หาเมืองไม่เจอ |
| 500 | API ล้มเหลว |

---

### `GET /forecast/:city`

```bash
curl http://localhost:3000/forecast/Bangkok
curl "http://localhost:3000/forecast/Tokyo?unit=f"
```

**200 OK**
```json
{
  "city": "Bangkok, TH",
  "forecast": [
    { "date": "2026-04-13", "tempMax": "35.0 °C", "tempMin": "27.0 °C", "description": "Mainly clear" },
    { "date": "2026-04-14", "tempMax": "34.0 °C", "tempMin": "26.0 °C", "description": "Overcast" }
  ]
}
```

---

## 🔐 การจัดการ Config

ค่าทั้งหมดอ่านจาก `.env` ผ่าน `src/config/env.ts` ไม่มี hardcode ในโค้ด

```env
PORT=3000
GEOCODING_API_URL=https://geocoding-api.open-meteo.com/v1/search
WEATHER_API_URL=https://api.open-meteo.com/v1/forecast
REQUEST_TIMEOUT_MS=5000

# uncomment เมื่อใช้ API ที่ต้องการ key:
# WEATHER_API_KEY=your_api_key_here
```

> ⚠️ ห้าม commit ไฟล์ `.env` ขึ้น Git

---

## 🧪 Tests

```bash
npm test              # รัน tests ทั้งหมด
npm run test:cover    # รันพร้อม coverage report
```

| Test Suite | Tests | Coverage |
|-----------|-------|----------|
| `formatter.test.ts` | 9 | 100% |
| `cache.test.ts` | 13 | 100% |
| `env.test.ts` | 8 | 64% |
| `weatherApi.test.ts` | 14 | 100% |
| `weatherService.test.ts` | 19 | 100% |
| `weatherController.test.ts` | 13 | 100% |
| **รวม** | **76** | **96.85%** |

---

## 📦 Dependencies

| Package | ประเภท | หน้าที่ |
|---------|--------|---------|
| `axios` | runtime | ส่ง HTTP request ไปยัง Open-Meteo |
| `express` | runtime | Web framework สำหรับ REST API |
| `dotenv` | runtime | โหลด `.env` เข้า `process.env` |
| `ts-jest` | dev | รัน TypeScript tests ด้วย Jest |
| `jest` | dev | Test framework |
| `typescript` | dev | TypeScript compiler |
| `ts-node` | dev | รัน TypeScript โดยไม่ต้อง compile ก่อน |

---

## 📄 License

MIT License
