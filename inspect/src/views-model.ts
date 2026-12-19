export enum ViewKind {
  Table = 'table',
  Number = 'number',
  Chart = 'chart'
}

export type ViewCell = string | number | null;
export type ViewRow = Record<string, ViewCell>;
export type ViewResult = { id: string; title: string; kind: ViewKind; rows: ViewRow[]; at: number; error?: string };
