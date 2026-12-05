import { __setHolidaySeason, inHolidayWindow, isHolidaySeason } from '@/lib/season';

describe('temporada de Natal', () => {
  it('janela: de 01/12/2026 até o fim de 01/01/2027 (fuso local)', () => {
    expect(inHolidayWindow(new Date('2026-12-01T00:00:00'))).toBe(true);
    expect(inHolidayWindow(new Date('2026-12-25T12:00:00'))).toBe(true);
    // 1º de janeiro inteiro ainda é festivo.
    expect(inHolidayWindow(new Date('2027-01-01T23:59:59'))).toBe(true);
    // Antes do começo e a partir de 02/01, fora.
    expect(inHolidayWindow(new Date('2026-11-30T23:59:59'))).toBe(false);
    expect(inHolidayWindow(new Date('2027-01-02T00:00:00'))).toBe(false);
  });

  it('isHolidaySeason respeita o override dos testes e volta ao relógio com null', () => {
    __setHolidaySeason(false);
    expect(isHolidaySeason(new Date('2026-12-25T12:00:00'))).toBe(false);
    __setHolidaySeason(true);
    expect(isHolidaySeason(new Date('2027-06-01T00:00:00'))).toBe(true);
    __setHolidaySeason(null);
    expect(isHolidaySeason(new Date('2027-06-01T00:00:00'))).toBe(false);
    expect(isHolidaySeason(new Date('2026-12-10T00:00:00'))).toBe(true);
  });

  // Restaura o padrão dos testes (jest.setup liga a temporada para todos).
  afterAll(() => __setHolidaySeason(true));
});
