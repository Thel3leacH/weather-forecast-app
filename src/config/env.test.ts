// ── ทดสอบ config/env.ts ────────────────────────────────────────────────────
// ใช้ environment variables จริงผ่าน process.env

describe('config (env.ts)', () => {
    const ORIGINAL_ENV = process.env;

    beforeEach(() => {
        jest.resetModules();
        process.env = { ...ORIGINAL_ENV };
    });

    afterAll(() => {
        process.env = ORIGINAL_ENV;
    });

    it('โหลด default port 3000 เมื่อไม่มี PORT ใน env', async () => {
        delete process.env.PORT;
        const { config } = await import('./env');
        expect(config.server.port).toBe(3000);
    });

    it('โหลด PORT จาก env ได้ถูกต้อง', async () => {
        process.env.PORT = '8080';
        const { config } = await import('./env');
        expect(config.server.port).toBe(8080);
    });

    it('โหลด geocodingUrl default ได้ถูกต้อง', async () => {
        delete process.env.GEOCODING_API_URL;
        const { config } = await import('./env');
        expect(config.api.geocodingUrl).toBe('https://geocoding-api.open-meteo.com/v1/search');
    });

    it('override geocodingUrl จาก env ได้', async () => {
        process.env.GEOCODING_API_URL = 'https://custom-geo.example.com';
        const { config } = await import('./env');
        expect(config.api.geocodingUrl).toBe('https://custom-geo.example.com');
    });

    it('โหลด weatherUrl default ได้ถูกต้อง', async () => {
        delete process.env.WEATHER_API_URL;
        const { config } = await import('./env');
        expect(config.api.weatherUrl).toBe('https://api.open-meteo.com/v1/forecast');
    });

    it('โหลด timeoutMs default เป็น 5000 ms', async () => {
        delete process.env.REQUEST_TIMEOUT_MS;
        const { config } = await import('./env');
        expect(config.api.timeoutMs).toBe(5000);
    });

    it('โหลด timeoutMs จาก env ได้', async () => {
        process.env.REQUEST_TIMEOUT_MS = '10000';
        const { config } = await import('./env');
        expect(config.api.timeoutMs).toBe(10000);
    });

    it('logConfig() ไม่โยน error', async () => {
        const { logConfig } = await import('./env');
        expect(() => logConfig()).not.toThrow();
    });

    it('logConfig() ไม่ log API key ออกมา', async () => {
        process.env.WEATHER_API_KEY = 'super-secret-key-12345';
        const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        try {
            const { logConfig } = await import('./env');
            logConfig();
            const logged = JSON.stringify(consoleSpy.mock.calls);
            expect(logged).not.toContain('super-secret-key-12345');
        } finally {
            consoleSpy.mockRestore(); // restore เสมอ แม้ assertion จะ fail
        }
    });
});
