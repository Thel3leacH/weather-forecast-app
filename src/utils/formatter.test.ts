import { formatTemperature, formatHumidity } from './formatter';

describe('formatTemperature', () => {
    describe('Celsius (default)', () => {
        it('แปลงอุณหภูมิปกติเป็น Celsius', () => {
            expect(formatTemperature(25)).toBe('25.0 °C');
        });
        it('แปลงอุณหภูมิติดลบเป็น Celsius', () => {
            expect(formatTemperature(-5)).toBe('-5.0 °C');
        });
        it('แปลงค่า 0 เป็น Celsius', () => {
            expect(formatTemperature(0)).toBe('0.0 °C');
        });
        it('แสดงทศนิยม 1 ตำแหน่ง', () => {
            expect(formatTemperature(36.6)).toBe('36.6 °C');
        });
        it('ระบุ unit เป็น c โดยตรง', () => {
            expect(formatTemperature(20, 'c')).toBe('20.0 °C');
        });
    });

    describe('Fahrenheit', () => {
        it('แปลง 0°C เป็น 32°F', () => {
            expect(formatTemperature(0, 'f')).toBe('32.0 °F');
        });
        it('แปลง 100°C เป็น 212°F', () => {
            expect(formatTemperature(100, 'f')).toBe('212.0 °F');
        });
        it('แปลง 25°C เป็น 77°F', () => {
            expect(formatTemperature(25, 'f')).toBe('77.0 °F');
        });
        it('แปลงค่าติดลบ -40°C เป็น -40°F (จุดตัดกัน)', () => {
            expect(formatTemperature(-40, 'f')).toBe('-40.0 °F');
        });
    });
});

describe('formatHumidity', () => {
    it('แสดงค่าความชื้นปกติ', () => {
        expect(formatHumidity(75)).toBe('75%');
    });
    it('แสดงค่าความชื้น 0%', () => {
        expect(formatHumidity(0)).toBe('0%');
    });
    it('แสดงค่าความชื้น 100%', () => {
        expect(formatHumidity(100)).toBe('100%');
    });
    it('ปัดทศนิยมเป็นตัวเลขจำนวนเต็ม', () => {
        expect(formatHumidity(55.7)).toBe('56%');
    });
});
