import { useCallback, useEffect, useMemo, useState } from 'react';
import dataService from '@/services/DataService';
import { useProfile } from '@/contexts/ProfileContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/Toast/Toast';
import { CloseIcon } from '@/components/Icons/Icons';
import '../PlannerPages.css';

const LIFE_AREAS = ['Personal', 'Work', 'Health', 'Family', 'Learning', 'Finance', 'Social'];

export function ActionPlanPage() {
  const { activeProfile } = useProfile();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [plans, setPlans] = useState<any[]>([]);
  const [lifeArea, setLifeArea] = useState('Personal');
  const [action, setAction] = useState('');
  const [frequency, setFrequency] = useState('Weekly');
  const [criteria, setCriteria] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const monthLabel = useMemo(
    () =>
      new Date(year, month - 1, 1).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [language, month, year]
  );

  const loadData = useCallback(async () => {
    if (!activeProfile) return;
    setIsLoading(true);
    setLoadError('');
    try {
      setPlans(await dataService.getActionPlans(year, month));
    } catch (error) {
      console.error('Failed to load action plans:', error);
      setLoadError(t('common.loadError'));
      showToast(t('common.loadError'), 'error');
    } finally {
      setIsLoading(false);
    }
  }, [activeProfile, month, showToast, t, year]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addPlan = async () => {
    if (!action.trim()) return;
    try {
      const created = await dataService.createActionPlan({
        year,
        month,
        life_area: lifeArea,
        specific_action: action.trim(),
        frequency,
        success_criteria: criteria.trim(),
        progress: 0,
      });
      setPlans((prev) => [...prev, created]);
      setAction('');
      setCriteria('');
    } catch (error) {
      console.error('Failed to create action plan:', error);
      showToast('Failed to add action', 'error');
    }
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
          <h1>{t('actionPlan.title')}</h1>
          <p>{monthLabel} - {t('actionPlan.subtitle')}</p>
        </div>
        <div className="planner-header-actions">
          <input
            aria-label="Select month"
            className="planner-select"
            type="month"
            value={`${year}-${String(month).padStart(2, '0')}`}
            onChange={(event) => {
              const [nextYear, nextMonth] = event.currentTarget.value.split('-').map(Number);
              setYear(nextYear);
              setMonth(nextMonth);
            }}
          />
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
            <h2>Actions by Life Area</h2>
            <span className="planner-muted tabular-nums">{plans.length} actions</span>
          </div>
          <div className="planner-list">
            {plans.length === 0 ? (
              <p className="planner-empty">No action plans for this month. Add an action to track progress.</p>
            ) : (
              plans.map((plan) => (
                <div className="planner-row" key={plan.id}>
                  <div>
                    <strong>{plan.specific_action}</strong>
                    <small>
                      {plan.life_area} - {plan.frequency || 'No frequency'} -{' '}
                      {plan.success_criteria || 'No criteria'}
                    </small>
                    <div className="planner-progress">
                      <span style={{ width: `${plan.progress || 0}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="planner-danger"
                    aria-label={`Delete action ${plan.specific_action}`}
                    onClick={async () => {
                      await dataService.deleteActionPlan(plan.id);
                      setPlans((prev) => prev.filter((item) => item.id !== plan.id));
                    }}
                  >
                    <CloseIcon size={14} />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    aria-label={`Progress for ${plan.specific_action}`}
                    value={plan.progress || 0}
                    onChange={async (event) => {
                      const progress = Number(event.currentTarget.value);
                      setPlans((prev) =>
                        prev.map((item) => (item.id === plan.id ? { ...item, progress } : item))
                      );
                      await dataService.updateActionPlan(plan.id, { progress });
                    }}
                  />
                  <textarea
                    aria-label={`Evaluation notes for ${plan.specific_action}`}
                    value={plan.evaluation || ''}
                    placeholder="Evaluation notes"
                    onChange={(event) => {
                      const evaluation = event.currentTarget.value;
                      setPlans((prev) =>
                        prev.map((item) =>
                          item.id === plan.id ? { ...item, evaluation } : item
                        )
                      );
                    }}
                    onBlur={async (event) =>
                      dataService.updateActionPlan(plan.id, { evaluation: event.currentTarget.value })
                    }
                  />
                </div>
              ))
            )}
          </div>
        </section>

        <section className="planner-card">
          <div className="planner-card-header">
            <h2>Add Action</h2>
          </div>
          <div className="planner-form">
            <label htmlFor="ap-life-area">
              Life Area
              <select
                id="ap-life-area"
                value={lifeArea}
                onChange={(event) => setLifeArea(event.currentTarget.value)}
              >
                {LIFE_AREAS.map((area) => (
                  <option key={area}>{area}</option>
                ))}
              </select>
            </label>
            <label htmlFor="ap-frequency">
              Frequency
              <input
                id="ap-frequency"
                value={frequency}
                onChange={(event) => setFrequency(event.currentTarget.value)}
              />
            </label>
            <label htmlFor="ap-action">
              Specific Action
              <textarea
                id="ap-action"
                value={action}
                onChange={(event) => setAction(event.currentTarget.value)}
                placeholder="Specific action"
              />
            </label>
            <label htmlFor="ap-criteria">
              Success Criteria
              <textarea
                id="ap-criteria"
                value={criteria}
                onChange={(event) => setCriteria(event.currentTarget.value)}
                placeholder="Success criteria"
              />
            </label>
            <button type="button" className="btn-primary" onClick={addPlan}>
              Add Action
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default ActionPlanPage;
