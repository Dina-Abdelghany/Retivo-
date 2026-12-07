export interface Book {
  isbn: string;
  title: string;
  author: string;
  category?: string;
  description?: string;
  coverUrl?: string;
  avgRating?: number;
  tags?: string[];
}

export interface Recommendation {
  book: Book;
  score: number;
  reason: string;
}
