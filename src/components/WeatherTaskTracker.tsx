import { useMemo, useState, type FormEvent } from 'react';
import type { TaskProfile, WeatherTask, WeatherTelemetry } from '../types/weather';
import { evaluateTaskReadiness } from '../utils/weatherTheme';

interface WeatherTaskTrackerProps {
  telemetry: WeatherTelemetry;
}

const TASKS_STORAGE_KEY = 'climate_telemetry_dynamic_tasks';

const DEFAULT_TASKS: WeatherTask[] = [
  {
    id: 'task-outdoor-run',
    title: 'Evening 5K Outdoor Run',
    profile: 'outdoor',
    completed: false,
    createdAt: '2026-12-11T08:00:00.000Z',
  },
  {
    id: 'task-drone-survey',
    title: 'Aerial Roof / Drone Telemetry Sweep',
    profile: 'drone',
    completed: false,
    createdAt: '2026-12-11T09:00:00.000Z',
  },
  {
    id: 'task-solar-check',
    title: 'Solar Panel Output Calibration',
    profile: 'solar',
    completed: false,
    createdAt: '2026-12-11T10:00:00.000Z',
  },
];

const PROFILE_LABELS: Record<TaskProfile, string> = {
  outdoor: 'Outdoor',
  commute: 'Commute',
  drone: 'Drone / Aerial',
  solar: 'Solar / Field',
};

function loadInitialTasks(): WeatherTask[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return DEFAULT_TASKS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_TASKS;
  } catch {
    return DEFAULT_TASKS;
  }
}

export function WeatherTaskTracker({ telemetry }: WeatherTaskTrackerProps) {
  const [tasks, setTasks] = useState<WeatherTask[]>(loadInitialTasks);
  const [titleInput, setTitleInput] = useState('');
  const [profileInput, setProfileInput] = useState<TaskProfile>('outdoor');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'optimal'>('all');

  const persistTasks = (next: WeatherTask[]) => {
    setTasks(next);
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddTask = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed) return;

    const newTask: WeatherTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      profile: profileInput,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    persistTasks([newTask, ...tasks]);
    setTitleInput('');
  };

  const handleToggleComplete = (id: string) => {
    persistTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteTask = (id: string) => {
    persistTasks(tasks.filter((t) => t.id !== id));
  };

  const enrichedTasks = useMemo(
    () =>
      tasks.map((task) => ({
        task,
        readiness: evaluateTaskReadiness(task.profile, telemetry),
      })),
    [tasks, telemetry]
  );

  const visibleTasks = useMemo(() => {
    return enrichedTasks.filter(({ task, readiness }) => {
      if (filterMode === 'active') return !task.completed;
      if (filterMode === 'optimal') return readiness.status === 'OPTIMAL' && !task.completed;
      return true;
    });
  }, [enrichedTasks, filterMode]);

  const optimalCount = enrichedTasks.filter(
    ({ task, readiness }) => !task.completed && readiness.status === 'OPTIMAL'
  ).length;

  return (
    <section className="tasks-section" aria-label="Weather-Aware Dynamic Task Tracker">
      <div className="section-head">
        <div>
          <p className="eyebrow">WEATHER-AWARE OPERATIONS</p>
          <h3>Dynamic Field Task &amp; Telemetry Tracker</h3>
        </div>
        <div className="task-filter-group" role="group" aria-label="Filter weather tasks">
          <button
            type="button"
            className={`filter-btn ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            All ({tasks.length})
          </button>
          <button
            type="button"
            className={`filter-btn ${filterMode === 'active' ? 'active' : ''}`}
            onClick={() => setFilterMode('active')}
          >
            Active ({tasks.filter((t) => !t.completed).length})
          </button>
          <button
            type="button"
            className={`filter-btn ${filterMode === 'optimal' ? 'active' : ''}`}
            onClick={() => setFilterMode('optimal')}
          >
            Optimal Now ({optimalCount})
          </button>
        </div>
      </div>

      <form onSubmit={handleAddTask} className="task-add-form">
        <input
          type="text"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder={`Add task evaluated against ${telemetry.city} telemetry…`}
          aria-label="New weather task title"
        />
        <select
          value={profileInput}
          onChange={(e) => setProfileInput(e.target.value as TaskProfile)}
          aria-label="Task weather profile"
        >
          <option value="outdoor">Outdoor</option>
          <option value="commute">Commute</option>
          <option value="drone">Drone / Aerial</option>
          <option value="solar">Solar / Field</option>
        </select>
        <button type="submit" className="btn-primary">
          + Track Task
        </button>
      </form>

      <div className="task-list">
        {visibleTasks.length === 0 ? (
          <div className="task-empty">No matching tasks in this filter view.</div>
        ) : (
          visibleTasks.map(({ task, readiness }) => (
            <div
              key={task.id}
              className={`task-row ${task.completed ? 'completed' : ''}`}
              data-testid="weather-task-row"
            >
              <label className="task-check-wrap">
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => handleToggleComplete(task.id)}
                />
                <div>
                  <span className="task-title">{task.title}</span>
                  <span className="task-meta">
                    {PROFILE_LABELS[task.profile]} • {readiness.reason}
                  </span>
                </div>
              </label>

              <div className="task-right">
                <span className={`readiness-pill status-${readiness.status.toLowerCase()}`}>
                  {readiness.status}
                </span>
                <button
                  type="button"
                  className="task-delete-btn"
                  onClick={() => handleDeleteTask(task.id)}
                  aria-label={`Delete task ${task.title}`}
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
