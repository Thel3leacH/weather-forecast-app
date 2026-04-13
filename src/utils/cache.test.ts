import { Cache } from './cache';

// ── ทดสอบ Cache class ──────────────────────────────────────────────────────

describe('Cache', () => {
    let cache: Cache<string>;

    beforeEach(() => {
        cache = new Cache<string>();
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('set / get', () => {
        it('เก็บและดึงข้อมูลได้ถูกต้อง', () => {
            cache.set('bangkok', 'data-bkk');
            expect(cache.get('bangkok')).toBe('data-bkk');
        });

        it('คืนค่า null เมื่อ key ไม่มีใน cache', () => {
            expect(cache.get('unknown-city')).toBeNull();
        });

        it('อัปเดตค่าเมื่อ set key เดิมซ้ำ', () => {
            cache.set('tokyo', 'data-v1');
            cache.set('tokyo', 'data-v2');
            expect(cache.get('tokyo')).toBe('data-v2');
        });
    });

    describe('TTL (Time-To-Live)', () => {
        it('คืนข้อมูลปกติก่อน TTL หมดอายุ', () => {
            cache.set('london', 'data-lon');
            jest.advanceTimersByTime(9 * 60 * 1000); // 9 นาที
            expect(cache.get('london')).toBe('data-lon');
        });

        it('คืนค่า null หลัง TTL หมดอายุ (10 นาที)', () => {
            cache.set('paris', 'data-par');
            jest.advanceTimersByTime(10 * 60 * 1000 + 1); // เกิน 10 นาที
            expect(cache.get('paris')).toBeNull();
        });

        it('ลบ entry ออกจาก store เมื่อ TTL หมด', () => {
            cache.set('berlin', 'data-ber');
            jest.advanceTimersByTime(10 * 60 * 1000 + 1);
            cache.get('berlin'); // trigger deletion
            // set ใหม่ได้โดยไม่ถูก count เป็น entry เก่า
            cache.set('berlin', 'data-ber-new');
            expect(cache.get('berlin')).toBe('data-ber-new');
        });
    });

    describe('invalidate', () => {
        it('ลบ key ที่ระบุออกจาก cache', () => {
            cache.set('seoul', 'data-sel');
            cache.invalidate('seoul');
            expect(cache.get('seoul')).toBeNull();
        });

        it('ไม่ error เมื่อ invalidate key ที่ไม่มีอยู่', () => {
            expect(() => cache.invalidate('nonexistent')).not.toThrow();
        });
    });

    describe('FIFO Eviction (maxSize)', () => {
        it('ขับ entry เก่าที่สุดออกเมื่อเต็ม capacity', () => {
            const small = new Cache<string>(3);
            small.set('a', '1');
            small.set('b', '2');
            small.set('c', '3');
            small.set('d', '4'); // a ถูกขับออก
            expect(small.get('a')).toBeNull();
            expect(small.get('b')).toBe('2');
            expect(small.get('d')).toBe('4');
        });

        it('ไม่ขับ entry เมื่อ update key เดิม (ไม่ถือว่า new key)', () => {
            const small = new Cache<string>(2);
            small.set('x', 'v1');
            small.set('y', 'v2');
            small.set('x', 'v3'); // update ไม่ใช่ key ใหม่
            expect(small.get('x')).toBe('v3');
            expect(small.get('y')).toBe('v2');
        });
    });

    describe('Security: key isolation', () => {
        it('keys ต่างกันไม่ปนกัน', () => {
            cache.set('city1', 'data1');
            cache.set('city2', 'data2');
            expect(cache.get('city1')).toBe('data1');
            expect(cache.get('city2')).toBe('data2');
        });
    });
});
