export type TempUnit = 'c' | 'f';

export function formatTemperature(temp: number, unit: TempUnit = 'c'): string {
    if (unit === 'f') {
        const fahrenheit = (temp * 9 / 5) + 32;
        return `${fahrenheit.toFixed(1)} °F`;
    }
    return `${temp.toFixed(1)} °C`;
}

export function formatHumidity(humidity: number): string {
    return `${humidity.toFixed(0)}%`;
}