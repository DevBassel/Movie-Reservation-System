import {
  findInvalidSeatLabels,
  generateSeatLabels,
  isSeatLabelInLayout,
  parseSeatLabel,
  resolveMovieLayout,
  rowLetter,
  seatLabel,
} from '../utils/seat-layout';

describe('seat-layout utils', () => {
  it('builds row letters including double letters', () => {
    expect(rowLetter(0)).toBe('A');
    expect(rowLetter(25)).toBe('Z');
    expect(rowLetter(26)).toBe('AA');
  });

  it('generates seat labels row by row', () => {
    expect(generateSeatLabels({ rows: 2, seatsPerRow: 3 })).toEqual([
      'A1',
      'A2',
      'A3',
      'B1',
      'B2',
      'B3',
    ]);
  });

  it('parses and validates labels', () => {
    expect(parseSeatLabel('B3')).toEqual({ rowIndex: 1, column: 3 });
    expect(parseSeatLabel('bad')).toBeNull();
    expect(seatLabel(1, 3)).toBe('B3');

    const layout = { rows: 2, seatsPerRow: 3 };
    expect(isSeatLabelInLayout('B3', layout)).toBe(true);
    expect(isSeatLabelInLayout('C1', layout)).toBe(false);
    expect(isSeatLabelInLayout('A4', layout)).toBe(false);
    expect(findInvalidSeatLabels(['A1', 'C1'], layout)).toEqual(['C1']);
  });

  it('falls back to a 10-seat row layout for legacy movies', () => {
    expect(resolveMovieLayout({ seats: 25 })).toEqual({
      rows: 3,
      seatsPerRow: 10,
    });
    expect(resolveMovieLayout({ rows: 4, seatsPerRow: 8, seats: 32 })).toEqual({
      rows: 4,
      seatsPerRow: 8,
    });
  });
});
