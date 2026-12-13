import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Palette, Globe, HelpCircle, Info } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const STORAGE_KEY = 'gmu.settings.student';
const DEFAULT_SETTINGS = {
  emailNotifications: true,
  pushNotifications: true,
  examReminders: true,
  theme: 'Light',
  fontSize: 'Medium',
  contrast: 'Default',
  language: 'English (US)',
  timezone: 'UTC+5:30',
  dateFormat: 'DD/MM/YYYY',
};

const SECTIONS = [
  {
    icon: Bell,
    title: 'Notifications',
    description: 'Manage email and push notifications',
    fields: [
      { key: 'emailNotifications', label: 'Email Notifications', type: 'toggle' },
      { key: 'pushNotifications', label: 'Push Notifications', type: 'toggle' },
      { key: 'examReminders', label: 'Exam Reminders', type: 'toggle' },
    ],
  },
  {
    icon: Palette,
    title: 'Appearance',
    description: 'Customize your portal experience',
    fields: [
      { key: 'theme', label: 'Theme', type: 'select', options: ['Light', 'Dark', 'System'] },
      { key: 'fontSize', label: 'Font Size', type: 'select', options: ['Small', 'Medium', 'Large'] },
      { key: 'contrast', label: 'Contrast', type: 'select', options: ['Default', 'High'] },
    ],
  },
  {
    icon: Globe,
    title: 'Language & Region',
    description: 'Set your preferred language and timezone',
    fields: [
      { key: 'language', label: 'Language', type: 'select', options: ['English (US)', 'English (UK)'] },
      { key: 'timezone', label: 'Timezone', type: 'select', options: ['UTC+5:30', 'UTC+0:00', 'UTC-5:00'] },
      { key: 'dateFormat', label: 'Date Format', type: 'select', options: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'] },
    ],
  },
];

function loadSettings() {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(saved);
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_SETTINGS, ...parsed } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function StudentSettings() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(loadSettings);

  const update = (key, value) => {
    const nextSettings = { ...settings, [key]: value };
    setSettings(nextSettings);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
      addToast({ type: 'success', message: 'Settings saved to this browser (personal preference).' });
    } catch {
      addToast({ type: 'error', message: 'Settings changed, but this browser could not save them.' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Settings</h1>
        <p className="mt-1 text-sm text-gmu-muted">Customize your portal preferences</p>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.title}>
              <Card.Body className="p-6">
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-gmu-cream text-gmu-brown">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-gmu-charcoal">{section.title}</h2>
                    <p className="text-sm text-gmu-muted">{section.description}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {section.fields.map((field) => {
                    const labelId = `student-setting-${field.key}-label`;
                    const controlId = `student-setting-${field.key}-input`;
                    return (
                      <div key={field.key} className="flex flex-col gap-3 rounded-md border border-gmu-border bg-gmu-cream/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <span id={labelId} className="text-sm text-gmu-charcoal">{field.label}</span>
                        {field.type === 'toggle' ? (
                          <button
                            type="button"
                            onClick={() => update(field.key, !settings[field.key])}
                            aria-labelledby={labelId}
                            aria-pressed={settings[field.key]}
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 focus:ring-offset-2 ${settings[field.key] ? 'bg-gmu-brown' : 'border border-gmu-border bg-white'}`}
                          >
                            <span className={`inline-block h-4 w-4 transform rounded-full transition-transform ${settings[field.key] ? 'translate-x-6 bg-white' : 'translate-x-1 bg-gmu-muted'}`} />
                          </button>
                        ) : (
                          <label className="sr-only" htmlFor={controlId}>{field.label}</label>
                        )}
                        {field.type === 'select' && (
                          <select
                            id={controlId}
                            value={settings[field.key]}
                            onChange={(event) => update(field.key, event.target.value)}
                            className="h-9 w-full rounded-md border border-gmu-border bg-white px-3 text-sm text-gmu-charcoal focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40 sm:w-auto"
                          >
                            {field.options.map((option) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card.Body>
            </Card>
          );
        })}

        <Card>
          <Card.Body className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-gmu-cream text-gmu-brown">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-gmu-charcoal">Support</h2>
                <p className="text-sm text-gmu-muted">Get help and provide feedback</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => addToast({ type: 'info', message: 'Help Center is available through the university help desk in this demo.' })}>Help Center</Button>
              <Button variant="outline" onClick={() => addToast({ type: 'info', message: 'Support contact: support@gmu.edu' })}>Contact Support</Button>
              <Button onClick={() => navigate('/student/feedback')}>Send Feedback</Button>
            </div>
          </Card.Body>
        </Card>
      </div>

      <Card className="border-l-4 border-gmu-gold bg-gmu-cream/60">
        <Card.Body className="p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-gmu-brown" />
            <div>
              <h2 className="font-semibold text-gmu-charcoal">Demonstration Mode</h2>
              <p className="mt-1 text-sm text-gmu-muted">
                These are personal browser preferences only. No institutional configuration is changed by this page.
              </p>
            </div>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
