import { useEffect, useMemo, useState } from "react";

type Book = {
  isbn: string; title: string; author: string; category?: string;
  description?: string; coverUrl?: string; avgRating?: number; tags?: string[];
};
type Recommendation = { book: Book; score: number; reason: string };
const API = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const GUEST = "retivio-guest";
const api = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API}${path}`, {
    ...init, headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
};
function Cover({ book }: { book: Book }) {
  const [failed, setFailed] = useState(false);
  return book.coverUrl && !failed
    ? <img className="cover" src={book.coverUrl} alt={`Cover of ${book.title}`} loading="lazy" onError={() => setFailed(true)} />
    : <div className="cover cover-fallback" aria-label="Cover unavailable"><span>RETIVIO</span><strong>{book.title || "A good read"}</strong><small>{book.author}</small></div>;
}
function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All books");
  const [selected, setSelected] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<"discover" | "for-you">("discover");

  useEffect(() => {
    if (!API) {
      setError("Connect the catalogue API to load live books. Set VITE_API_BASE_URL to your deployed API URL.");
      setLoading(false);
      return;
    }
    api<Book[]>("/api/books").then(setBooks)
      .catch((e: Error) => setError(`Could not load the catalogue: ${e.message}`))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => ["All books", ...Array.from(new Set(books.map(b => b.category).filter(Boolean) as string[])).sort()], [books]);
  const visibleBooks = useMemo(() => {
    const term = query.trim().toLowerCase();
    return books.filter(b => (activeCategory === "All books" || b.category === activeCategory)
      && (!term || [b.title, b.author, b.category, b.description, ...(b.tags || [])].join(" ").toLowerCase().includes(term)));
  }, [books, query, activeCategory]);

  async function findForMe() {
    if (!API) { setError("Set VITE_API_BASE_URL to your deployed API URL first."); return; }
    setBusy("recommend"); setError(""); setNotice("");
    try {
      const result = await api<{ recommendations: Recommendation[] }>(
        `/api/recommendations/${encodeURIComponent(GUEST)}?searchText=${encodeURIComponent(query)}&localIsbns=`,
      );
      setRecommendations(result.recommendations || []);
      setView("for-you");
    } catch (e) { setError(`Recommendations are unavailable: ${(e as Error).message}`); }
    finally { setBusy(""); }
  }

  async function borrow(book: Book) {
    setBusy(book.isbn); setError(""); setNotice("");
    try {
      await api("/api/borrow_history", { method: "POST", body: JSON.stringify({ userId: GUEST, isbn: book.isbn, status: "active" }) });
      setNotice(`“${book.title}” added to the demo borrowing history.`);
      setSelected(null);
    } catch (e) { setError(`Could not record this action: ${(e as Error).message}`); }
    finally { setBusy(""); }
  }

  async function review(book: Book) {
    setBusy(book.isbn); setError(""); setNotice("");
    try {
      await api("/api/reviews", { method: "POST", body: JSON.stringify({ userId: GUEST, isbn: book.isbn, rating: 5 }) });
      setNotice(`Thanks — your 5-star demo rating for “${book.title}” was recorded.`);
    } catch (e) { setError(`Could not record this review: ${(e as Error).message}`); }
    finally { setBusy(""); }
  }

  const cards = view === "for-you" ? recommendations.map(r => r.book) : visibleBooks;
  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={() => setView("discover")} aria-label="Retivio home"><span className="brand-mark">R</span><span>retivio</span></a>
      <nav><button className={view === "discover" ? "nav-link active" : "nav-link"} onClick={() => setView("discover")}>Discover</button><button className={view === "for-you" ? "nav-link active" : "nav-link"} onClick={() => setView("for-you")}>For you</button></nav>
      <span className="guest-pill"><i /> Guest demo</span>
    </header>
    <main>
      <section className="hero">
        <div className="hero-copy"><p className="eyebrow">A quieter kind of discovery</p><h1>Find the book<br />that <em>finds you.</em></h1><p className="hero-sub">A thoughtful library for curious minds. Search the catalogue or let the recommendation engine guide your next read.</p>
          <form className="search" onSubmit={e => { e.preventDefault(); setView("discover"); }}><span aria-hidden="true">⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search books, authors, ideas..." aria-label="Search catalogue" /><button type="submit">Search <b>↗</b></button></form>
          <button className="recommend-cta" onClick={findForMe} disabled={busy === "recommend"}>{busy === "recommend" ? "Finding a good match…" : "✦  Recommend something for me"}</button>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="sun" /><div className="book book-back"><span>THE ART OF<br/>SLOW LIVING</span></div><div className="book book-front"><i>RETIVIO EDITIONS</i><strong>Ways of<br/>Seeing</strong><small>JOHN BERGER</small></div><div className="art-caption">Your next chapter<br/><b>starts here.</b></div></div>
      </section>
      <div className="content">
        {(error || notice) && <div className={error ? "message error" : "message success"} role="status">{error || notice}<button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss">×</button></div>}
        <section className="library-section">
          <div className="section-heading"><div><p className="eyebrow">{view === "for-you" ? "Made for your mood" : "The collection"}</p><h2>{view === "for-you" ? "A few good matches" : "Explore the library"}</h2></div><span className="book-count">{view === "for-you" ? recommendations.length : visibleBooks.length} titles</span></div>
          {view === "discover" && <div className="categories" aria-label="Filter by category">{categories.map(c => <button key={c} className={activeCategory === c ? "chip selected" : "chip"} onClick={() => setActiveCategory(c)}>{c}</button>)}</div>}
          {loading ? <div className="empty"><span className="spinner" />Loading the catalogue…</div>
            : cards.length ? <div className="book-grid">{cards.map((book, index) => {
              const rec = view === "for-you" ? recommendations[index] : undefined;
              return <button className="book-card" key={book.isbn} onClick={() => setSelected(book)} aria-label={`View ${book.title}`}>
                <div className="cover-wrap"><Cover book={book} />{rec && <span className="match-badge">✦ {Math.round(rec.score * 100)}% match</span>}</div>
                <span className="book-category">{book.category || "From the collection"}</span><strong>{book.title}</strong><span className="book-author">{book.author}</span>
                <span className="book-meta"><span>★ {Number(book.avgRating || 0).toFixed(1)}</span><span>View details ↗</span></span>
              </button>;
            })}</div>
            : <div className="empty">{error ? "The catalogue will appear when the API is connected." : view === "for-you" ? "No matches yet. Try a topic in the search box, then ask for a recommendation." : "No books match this search. Try another title or category."}</div>}
        </section>
        <section className="note"><span>✦</span><p><b>A note on this demo</b><br/>Retivio is a portfolio experience. Borrowing and ratings use a shared demo profile; data resets when the API restarts. No account or personal information is required.</p></section>
      </div>
    </main>
    <footer><a className="brand" href="#"><span className="brand-mark">R</span><span>retivio</span></a><span>Made for readers, one page at a time.</span><span>© Retivio</span></footer>
    {selected && <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="book-title" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">×</button><Cover book={selected}/><div className="modal-copy"><p className="eyebrow">{selected.category || "From the collection"}</p><h2 id="book-title">{selected.title}</h2><p className="book-author">by {selected.author}</p><p className="description">{selected.description || "A new discovery from the Retivio library."}</p><p className="rating">★ {Number(selected.avgRating || 0).toFixed(1)} average reader rating</p><div className="modal-actions"><button className="primary" disabled={!!busy} onClick={() => borrow(selected)}>{busy === selected.isbn ? "Saving…" : "Add to reading list"}</button><button className="secondary" disabled={!!busy} onClick={() => review(selected)}>Rate 5 stars</button></div><small className="isbn">ISBN {selected.isbn}</small></div></section></div>}
  </div>;
}
export default App;
