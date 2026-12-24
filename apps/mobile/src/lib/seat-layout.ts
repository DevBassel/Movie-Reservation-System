import type { MovieSeat, MovieSeatMap } from '@/types/movie';

export function rowLetter(rowIndex: number): string {
  let index = rowIndex + 1;
  let letters = '';

  while (index > 0) {
    const remainder = (index - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    index = Math.floor((index - 1) / 26);
  }

  return letters;
}

export function buildMovieSeats(seatMap: MovieSeatMap): MovieSeat[] {
  const reserved = new Set(seatMap.reservedSeats);
  const pending = new Set(seatMap.pendingSeats);
  const seats: MovieSeat[] = [];

  for (let rowIndex = 0; rowIndex < seatMap.rows; rowIndex += 1) {
    const row = rowLetter(rowIndex);

    for (let column = 1; column <= seatMap.seatsPerRow; column += 1) {
      const label = `${row}${column}`;
      seats.push({
        label,
        row,
        column,
        status: reserved.has(label) ? 'reserved' : pending.has(label) ? 'pending' : 'available',
      });
    }
  }

  return seats;
}
