export const DEFAULT_SEATS_PER_ROW = 10;
export const SEAT_LABEL_PATTERN = /^([A-Z]+)([1-9]\d*)$/;

export interface MovieLayout {
  rows: number;
  seatsPerRow: number;
}

export interface ParsedSeatLabel {
  rowIndex: number;
  column: number;
}

export const rowLetter = (rowIndex: number) => {
  let index = rowIndex + 1;
  let letters = '';

  while (index > 0) {
    const remainder = (index - 1) % 26;
    letters = String.fromCharCode(65 + remainder) + letters;
    index = Math.floor((index - 1) / 26);
  }

  return letters;
};

export const seatLabel = (rowIndex: number, column: number) =>
  `${rowLetter(rowIndex)}${column}`;

export const resolveMovieLayout = (movie: {
  rows?: number | null;
  seatsPerRow?: number | null;
  seats?: number | null;
}): MovieLayout => {
  if (movie.rows > 0 && movie.seatsPerRow > 0) {
    return { rows: movie.rows, seatsPerRow: movie.seatsPerRow };
  }

  const capacity = Math.max(1, Math.floor(movie.seats ?? 0));
  return {
    rows: Math.ceil(capacity / DEFAULT_SEATS_PER_ROW),
    seatsPerRow: DEFAULT_SEATS_PER_ROW,
  };
};

export const generateSeatLabels = ({
  rows,
  seatsPerRow,
}: MovieLayout): string[] => {
  const labels: string[] = [];

  for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
    for (let column = 1; column <= seatsPerRow; column += 1) {
      labels.push(seatLabel(rowIndex, column));
    }
  }

  return labels;
};

export const parseSeatLabel = (label: string): ParsedSeatLabel | null => {
  const match = SEAT_LABEL_PATTERN.exec(label);
  if (!match) return null;

  let rowIndex = 0;
  for (const letter of match[1]) {
    rowIndex = rowIndex * 26 + (letter.charCodeAt(0) - 64);
  }
  rowIndex -= 1;

  const column = Number(match[2]);
  if (!Number.isSafeInteger(column) || column < 1) return null;

  return { rowIndex, column };
};

export const isSeatLabelInLayout = (label: string, layout: MovieLayout) => {
  const parsed = parseSeatLabel(label);
  if (!parsed) return false;

  return parsed.rowIndex < layout.rows && parsed.column <= layout.seatsPerRow;
};

export const findInvalidSeatLabels = (labels: string[], layout: MovieLayout) =>
  labels.filter((label) => !isSeatLabelInLayout(label, layout));
