import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../environments/environment';
import { Book, Recommendation } from './book.model';

const API = environment.apiBaseUrl.replace(/\/$/, '');
const GUEST = 'retivio-guest';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private readonly http = inject(HttpClient);

  books: Book[] = [];
  recommendations: Recommendation[] = [];
  query = '';
  activeCategory = 'All books';
  selected: Book | null = null;
  loading = true;
  busy = '';
  error = '';
  notice = '';
  view: 'discover' | 'for-you' = 'discover';
  readonly brokenCovers = new Set<string>();

  constructor() {
    void this.loadCatalogue();
  }

  get categories(): string[] {
    return ['All books', ...new Set(this.books.map(book => book.category).filter((category): category is string => Boolean(category)))].sort((a, b) => {
      if (a === 'All books') return -1;
      if (b === 'All books') return 1;
      return a.localeCompare(b);
    });
  }

  get visibleBooks(): Book[] {
    const term = this.query.trim().toLowerCase();
    return this.books.filter(book => {
      const categoryMatches = this.activeCategory === 'All books' || book.category === this.activeCategory;
      const text = [book.title, book.author, book.category, book.description, ...(book.tags ?? [])].join(' ').toLowerCase();
      return categoryMatches && (!term || text.includes(term));
    });
  }

  get displayedBooks(): Book[] {
    return this.view === 'for-you' ? this.recommendations.map(item => item.book) : this.visibleBooks;
  }

  get pageTitle(): string {
    return this.view === 'for-you' ? 'A few good matches' : 'Explore the library';
  }

  get pageEyebrow(): string {
    return this.view === 'for-you' ? 'Made for your mood' : 'The collection';
  }

  get displayedCount(): number {
    return this.view === 'for-you' ? this.recommendations.length : this.visibleBooks.length;
  }

  rating(book: Book): string {
    return Number(book.avgRating || 0).toFixed(1);
  }

  matchPercent(book: Book): number {
    return Math.round((this.recommendations.find(item => item.book.isbn === book.isbn)?.score ?? 0) * 100);
  }

  async loadCatalogue(): Promise<void> {
    if (!API) {
      this.error = 'Connect the catalogue API to load live books. Set the production API URL before publishing.';
      this.loading = false;
      return;
    }
    try {
      this.books = await firstValueFrom(this.http.get<Book[]>(`${API}/api/books`));
    } catch (error) {
      this.error = `Could not load the catalogue: ${this.errorMessage(error)}`;
    } finally {
      this.loading = false;
    }
  }

  selectDiscover(): void {
    this.view = 'discover';
  }

  async findForMe(): Promise<void> {
    if (!API) {
      this.error = 'Set the production API URL before requesting recommendations.';
      return;
    }
    this.busy = 'recommend';
    this.error = '';
    this.notice = '';
    try {
      const url = `${API}/api/recommendations/${encodeURIComponent(GUEST)}?searchText=${encodeURIComponent(this.query)}&localIsbns=`;
      const result = await firstValueFrom(this.http.get<{ recommendations: Recommendation[] }>(url));
      this.recommendations = result.recommendations ?? [];
      this.view = 'for-you';
    } catch (error) {
      this.error = `Recommendations are unavailable: ${this.errorMessage(error)}`;
    } finally {
      this.busy = '';
    }
  }

  async borrow(book: Book): Promise<void> {
    this.busy = book.isbn;
    this.error = '';
    this.notice = '';
    try {
      await firstValueFrom(this.http.post(`${API}/api/borrow_history`, {
        userId: GUEST, isbn: book.isbn, status: 'active',
      }));
      this.notice = `“${book.title}” added to the demo borrowing history.`;
      this.selected = null;
    } catch (error) {
      this.error = `Could not record this action: ${this.errorMessage(error)}`;
    } finally {
      this.busy = '';
    }
  }

  async review(book: Book): Promise<void> {
    this.busy = book.isbn;
    this.error = '';
    this.notice = '';
    try {
      await firstValueFrom(this.http.post(`${API}/api/reviews`, {
        userId: GUEST, isbn: book.isbn, rating: 5,
      }));
      this.notice = `Thanks — your 5-star demo rating for “${book.title}” was recorded.`;
    } catch (error) {
      this.error = `Could not record this review: ${this.errorMessage(error)}`;
    } finally {
      this.busy = '';
    }
  }

  imageFailed(isbn: string): void {
    this.brokenCovers.add(isbn);
  }

  private errorMessage(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'message' in error) {
      return String(error.message);
    }
    return 'Unknown API error';
  }
}
