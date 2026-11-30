import { useCallback, useEffect, useState } from 'react';
import dataService from '@/services/DataService';
import { useProfile } from '@/contexts/ProfileContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/Toast/Toast';
import { CloseIcon } from '@/components/Icons/Icons';
import '../PlannerPages.css';

export function AnnualPage() {
  const { activeProfile } = useProfile();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [goals, setGoals] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');
  const [bookTitle, setBookTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});
  const [openMilestoneGoalId, setOpenMilestoneGoalId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const isId = language === 'id';

  const updateSubGoals = async (goal: any, sub_goals: any[]) => {
    const progress = sub_goals.length
      ? Math.round((sub_goals.filter((item) => item.completed).length / sub_goals.length) * 100)
      : goal.progress || 0;
    const updated = await dataService.updateAnnualGoal(goal.id, { sub_goals, progress });
    setGoals((prev) => prev.map((item) => (item.id === goal.id ? updated : item)));
  };

  const loadData = useCallback(async () => {
    if (!activeProfile) return;

    setIsLoading(true);
    setLoadError('');
    try {
      const [nextGoals, nextBooks] = await Promise.all([
        dataService.getAnnualGoals(year),
        dataService.getReadingList(year),
      ]);
      setGoals(nextGoals);
      setBooks(nextBooks);
    } catch (error) {
      console.error('Failed to load annual page:', error);
      setLoadError(t('common.loadError'));
      showToast(t('common.loadError'), 'error');
    } finally {
      setIsLoading(false);
    }
  }, [activeProfile, showToast, t, year]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addGoal = async () => {
    if (!title.trim()) return;
    try {
      const created = await dataService.createAnnualGoal({
        year,
        title: title.trim(),
        category,
        progress: 0,
        sub_goals: [],
      });
      setGoals((prev) => [...prev, created]);
      setTitle('');
    } catch (error) {
      console.error('Failed to add annual goal:', error);
      showToast('Failed to add goal', 'error');
    }
  };

  const addBook = async () => {
    if (!bookTitle.trim()) return;
    try {
      const created = await dataService.createReadingListEntry({
        year,
        book_title: bookTitle.trim(),
        author: author.trim(),
        completed: false,
        order_index: books.length,
      });
      setBooks((prev) => [...prev, created]);
      setBookTitle('');
      setAuthor('');
    } catch (error) {
      console.error('Failed to add book:', error);
      showToast('Failed to add book', 'error');
    }
  };

  const submitMilestone = async (goal: any) => {
    const text = (milestoneDrafts[goal.id] || '').trim();
    if (!text) return;
    await updateSubGoals(goal, [...(goal.sub_goals || []), { text, completed: false }]);
    setMilestoneDrafts((prev) => ({ ...prev, [goal.id]: '' }));
    setOpenMilestoneGoalId(null);
  };

  if (isLoading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner" />
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className="planner-page">
      <header className="planner-header">
        <div>
          <h1>{t('annual.title')}</h1>
          <p className="tabular-nums">
            {year} - {t('annual.subtitle')}
          </p>
        </div>
        <div className="planner-header-actions">
          <button type="button" className="btn-secondary" onClick={() => setYear((value) => value - 1)}>
            {t('weekly.prevWeek')}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setYear(new Date().getFullYear())}>
            {isId ? 'Tahun Ini' : 'This Year'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setYear((value) => value + 1)}>
            {t('weekly.nextWeek')}
          </button>
        </div>
      </header>

      {loadError && (
        <div className="sm-error-banner" role="alert">
          <span>{loadError}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={loadData}>
            {t('common.retry')}
          </button>
        </div>
      )}

      <div className="planner-grid">
        <section className="planner-card planner-card--wide">
          <div className="planner-card-header">
            <h2>{isId ? 'Daftar Target' : 'Goals'}</h2>
            <span className="planner-muted tabular-nums">{goals.length} total</span>
          </div>
          <div className="planner-list">
            {goals.length === 0 ? (
              <p className="planner-empty">
                {isId ? 'Belum ada target tahunan. Tambahkan target di samping.' : 'No annual goals yet. Add your first goal to get started.'}
              </p>
            ) : (
              goals.map((goal) => (
                <div className="planner-row" key={goal.id}>
                  <div>
                    <strong>{goal.title}</strong>
                    <small>{goal.category}</small>
                    <div className="planner-progress">
                      <span style={{ width: `${goal.progress || 0}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="planner-danger"
                    aria-label={`Delete goal ${goal.title}`}
                    onClick={async () => {
                      await dataService.deleteAnnualGoal(goal.id);
                      setGoals((prev) => prev.filter((item) => item.id !== goal.id));
                    }}
                  >
                    <CloseIcon size={14} />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    aria-label={`Progress for ${goal.title}`}
                    value={goal.progress || 0}
                    onChange={async (event) => {
                      const progress = Number(event.currentTarget.value);
                      setGoals((prev) => prev.map((item) => (item.id === goal.id ? { ...item, progress } : item)));
                      await dataService.updateAnnualGoal(goal.id, { progress });
                    }}
                  />
                  <label className="planner-inline-label">
                    Deadline
                    <input
                      type="date"
                      value={goal.deadline || ''}
                      onChange={async (event) => {
                        const updated = await dataService.updateAnnualGoal(goal.id, {
                          deadline: event.currentTarget.value || null,
                        });
                        setGoals((prev) => prev.map((item) => (item.id === goal.id ? updated : item)));
                      }}
                    />
                  </label>
                  <div className="planner-subgoals">
                    {(goal.sub_goals || []).map((subGoal: any, index: number) => (
                      <label key={`${subGoal.text}-${index}`}>
                        <input
                          type="checkbox"
                          checked={Boolean(subGoal.completed)}
                          onChange={(event) =>
                            updateSubGoals(
                              goal,
                              (goal.sub_goals || []).map((item: any, itemIndex: number) =>
                                itemIndex === index ? { ...item, completed: event.currentTarget.checked } : item
                              )
                            )
                          }
                        />{' '}
                        {subGoal.text}
                      </label>
                    ))}
                    {openMilestoneGoalId === goal.id ? (
                      <div className="planner-form-row">
                        <input
                          type="text"
                          aria-label="Milestone title"
                          placeholder="Milestone title"
                          value={milestoneDrafts[goal.id] || ''}
                          onChange={(e) =>
                            setMilestoneDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          onKeyDown={(e) => e.key === 'Enter' && submitMilestone(goal)}
                          autoFocus
                        />
                        <div className="planner-actions">
                          <button type="button" className="btn-primary btn-sm" onClick={() => submitMilestone(goal)}>
                            {t('common.add')}
                          </button>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => setOpenMilestoneGoalId(null)}
                          >
                            {t('common.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        onClick={() => setOpenMilestoneGoalId(goal.id)}
                      >
                        Add milestone
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="planner-card">
          <div className="planner-card-header">
            <h2>{t('annual.addGoal')}</h2>
          </div>
          <div className="planner-form">
            <label htmlFor="annual-goal-title">
              {isId ? 'Judul Target' : 'Goal Title'}
              <input
                id="annual-goal-title"
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
                placeholder="Goal title"
              />
            </label>
            <label htmlFor="annual-goal-category">
              {t('common.category')}
              <select
                id="annual-goal-category"
                value={category}
                onChange={(event) => setCategory(event.currentTarget.value)}
              >
                <option>Personal</option>
                <option>Work</option>
                <option>Business</option>
                <option>Family</option>
                <option>Education</option>
                <option>Social</option>
                <option>Project</option>
              </select>
            </label>
            <button type="button" className="btn-primary" onClick={addGoal}>
              {t('annual.addGoal')}
            </button>
          </div>
        </section>

        <section className="planner-card planner-card--wide">
          <div className="planner-card-header">
            <h2>{t('annual.readingList')}</h2>
            <span className="planner-muted tabular-nums">
              {books.filter((book) => book.completed).length}/{books.length}
            </span>
          </div>
          <div className="planner-list">
            {books.length === 0 ? (
              <p className="planner-empty">No books added yet.</p>
            ) : (
              books.map((book) => (
                <div className="planner-row" key={book.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(book.completed)}
                      onChange={async (event) => {
                        const completed = event.currentTarget.checked;
                        setBooks((prev) => prev.map((item) => (item.id === book.id ? { ...item, completed } : item)));
                        await dataService.updateReadingListEntry(book.id, { completed });
                      }}
                    />{' '}
                    <strong>{book.book_title}</strong>
                  </label>
                  <button
                    type="button"
                    className="planner-danger"
                    aria-label={`Delete book ${book.book_title}`}
                    onClick={async () => {
                      await dataService.deleteReadingListEntry(book.id);
                      setBooks((prev) => prev.filter((item) => item.id !== book.id));
                    }}
                  >
                    <CloseIcon size={14} />
                  </button>
                  <small>{book.author || 'Unknown author'}</small>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="planner-card">
          <div className="planner-card-header">
            <h2>{isId ? 'Tambah Buku' : 'Add Book'}</h2>
          </div>
          <div className="planner-form">
            <label htmlFor="annual-book-title">
              {isId ? 'Judul Buku' : 'Book Title'}
              <input
                id="annual-book-title"
                value={bookTitle}
                onChange={(event) => setBookTitle(event.currentTarget.value)}
                placeholder="Book title"
              />
            </label>
            <label htmlFor="annual-book-author">
              {isId ? 'Penulis' : 'Author'}
              <input
                id="annual-book-author"
                value={author}
                onChange={(event) => setAuthor(event.currentTarget.value)}
                placeholder="Author"
              />
            </label>
            <button type="button" className="btn-primary" onClick={addBook}>
              {isId ? 'Tambah Buku' : 'Add Book'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default AnnualPage;
