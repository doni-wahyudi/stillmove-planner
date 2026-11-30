import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dataService from '@/services/DataService';
import { useLanguage } from '@/contexts/LanguageContext';
import { Modal } from '@/components/Modal/Modal';
import { useToast } from '@/components/Toast/Toast';
import { PlusIcon } from '@/components/Icons/Icons';
import './QuickAddFAB.css';

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function QuickAddFAB() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [habitName, setHabitName] = useState('');
  const [activity, setActivity] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [isSaving, setIsSaving] = useState(false);

  const isId = language === 'id';
  const close = () => setIsOpen(false);

  const addHabit = async () => {
    if (!habitName.trim()) return;
    setIsSaving(true);
    try {
      await dataService.createDailyHabit({
        habit_name: habitName.trim(),
        order_index: Date.now(),
        is_active: true,
      });
      setHabitName('');
      showToast(isId ? 'Kebiasaan ditambahkan' : 'Habit added', 'success');
      close();
      navigate('/habits');
    } catch (error) {
      console.error('Quick habit failed:', error);
      showToast(isId ? 'Gagal menambah kebiasaan' : 'Failed to add habit', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const addTimeBlock = async () => {
    if (!activity.trim()) return;
    setIsSaving(true);
    try {
      await dataService.createTimeBlock({
        date: toDateKey(new Date()),
        start_time: startTime,
        end_time: endTime,
        activity: activity.trim(),
        category: 'Personal',
      });
      setActivity('');
      showToast(isId ? 'Blok waktu ditambahkan' : 'Time block added', 'success');
      close();
      navigate('/weekly');
    } catch (error) {
      console.error('Quick time block failed:', error);
      showToast(isId ? 'Gagal menambah blok waktu' : 'Failed to add time block', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="quick-add-fab"
        onClick={() => setIsOpen(true)}
        aria-label={isId ? 'Tambah cepat' : 'Quick add'}
      >
        <PlusIcon size={22} />
      </button>
      <Modal
        isOpen={isOpen}
        onClose={close}
        title={isId ? 'Tambah Cepat' : 'Quick Add'}
        size="medium"
      >
        <div className="quick-add-panel">
          <section className="quick-add-card">
            <h3>{t('habits.dailyTab')}</h3>
            <div className="quick-add-field">
              <label htmlFor="qa-habit-name">{isId ? 'Nama kebiasaan' : 'Habit name'}</label>
              <input
                id="qa-habit-name"
                value={habitName}
                onChange={(event) => setHabitName(event.currentTarget.value)}
                placeholder={isId ? 'Mis. Minum air pagi' : 'e.g. Morning hydration'}
              />
            </div>
            <button type="button" className="btn-primary" onClick={addHabit} disabled={isSaving}>
              {isId ? 'Tambah Kebiasaan' : 'Add Habit'}
            </button>
          </section>

          <section className="quick-add-card">
            <h3>{isId ? 'Blok Waktu' : 'Time Block'}</h3>
            <div className="quick-add-field">
              <label htmlFor="qa-activity">{isId ? 'Aktivitas' : 'Activity'}</label>
              <input
                id="qa-activity"
                value={activity}
                onChange={(event) => setActivity(event.currentTarget.value)}
                placeholder={isId ? 'Fokus kerja' : 'Deep work session'}
              />
            </div>
            <div className="quick-add-times">
              <div className="quick-add-field">
                <label htmlFor="qa-start">{isId ? 'Mulai' : 'Start'}</label>
                <input
                  id="qa-start"
                  type="time"
                  value={startTime}
                  onChange={(event) => setStartTime(event.currentTarget.value)}
                />
              </div>
              <div className="quick-add-field">
                <label htmlFor="qa-end">{isId ? 'Selesai' : 'End'}</label>
                <input
                  id="qa-end"
                  type="time"
                  value={endTime}
                  onChange={(event) => setEndTime(event.currentTarget.value)}
                />
              </div>
            </div>
            <button type="button" className="btn-primary" onClick={addTimeBlock} disabled={isSaving}>
              {isId ? 'Tambah Blok Waktu' : 'Add Time Block'}
            </button>
          </section>

          <section className="quick-add-card">
            <h3>{t('pomodoro.modeFocus')}</h3>
            <p className="quick-add-note">
              {isId ? 'Mulai sesi fokus terjadwal.' : 'Launch a structured focus session.'}
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                close();
                navigate('/pomodoro');
              }}
            >
              {isId ? 'Buka Pomodoro' : 'Open Pomodoro'}
            </button>
          </section>
        </div>
      </Modal>
    </>
  );
}

export default QuickAddFAB;
