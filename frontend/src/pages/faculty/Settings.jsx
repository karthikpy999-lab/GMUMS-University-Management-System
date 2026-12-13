import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { Bell, Palette, Globe, HelpCircle, Info } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const STORAGE_KEY = 'gmu.settings.faculty';

const INITIAL_SECTIONS = [
  {
    key: 'notifications',
    icon: Bell,
    title: 'Notifications',
    description: 'Manage email and push notifications',
    items: [
      { key: 'emailNotifications', label: 'Email Notifications', type: 'toggle', value: true },
      { key: 'pushNotifications', label: 'Push Notifications', type: 'toggle', value: true },
      { key: 'assignmentSubmissions', label: 'Assignment Submissions', type: 'toggle', value: true },
    ],
  },
  {
    key: 'appearance',
    icon: Palette,
    title: 'Appearance',
    description: 'Customize your portal experience',
    items: [
      { key: 'theme', label: 'Theme', type: 'select', value: 'Light', options: ['Light', 'Dark'] },
      { key: 'fontSize', label: 'Font Size', type: 'select', value: 'Medium', options: ['Small', 'Medium', 'Large'] },
      { key: 'contrast', label: 'Contrast', type: 'select', value: 'Default', options: ['Default', 'High'] },
    ],
  },
  {
    key: 'locale',
    icon: Globe,
    title: 'Language & Region',
    description: 'Set your preferred language and timezone',
    items: [
      { key: 'language', label: 'Language', type: 'select', value: 'English (US)', options: ['English (US)', 'English (UK)'] },
      { key: 'timezone', label: 'Timezone', type: 'select', value: 'UTC+5:30', options: ['UTC+5:30', 'UTC+0:00'] },
      { key: 'dateFormat', label: 'Date Format', type: 'select', value: 'DD/MM/YYYY', options: ['DD/MM/YYYY', 'MM/DD/YYYY'] },
    ],
  },
  {
    key: 'support',
    icon: HelpCircle,
    title: 'Support',
    description: 'Get help and provide feedback',
    items: [
      { key: 'helpCenter', label: 'Help Center', type: 'action', value: 'Available' },
      { key: 'contactSupport', label: 'Contact Support', type: 'action', value: 'support@gmu.edu' },
      { key: 'feedback', label: 'Feedback', type: 'action', value: 'Open' },
    ],
  },
];

function loadSettings() {
  if (typeof window === 'undefined') return INITIAL_SECTIONS;
  let saved = {};
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    saved = stored && JSON.parse(stored) ? JSON.parse(stored) : {};
  } catch {
    saved = {};
  }

  return INITIAL_SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) => {
      const storedValue = saved[`${section.key}.${item.key}`];
      if (item.type === 'toggle' && typeof storedValue === 'boolean') return { ...item, value: storedValue };
      if (item.type === 'select' && item.options.includes(storedValue)) return { ...item, value: storedValue };
      return item;
    }),
  }));
}

function persistSettings(sections) {
  const values = {};
  sections.forEach((section) => {
    section.items.forEach((item) => {
      if (item.type !== 'action') values[`${section.key}.${item.key}`] = item.value;
    });
  });
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
}

export default function FacultySettings() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(loadSettings);

  const updateValue = (sectionKey, itemKey, value) => {
    const nextSettings = settings.map((section) =>
      section.key !== sectionKey
        ? section
        : {
            ...section,
            items: section.items.map((item) => (item.key === itemKey ? { ...item, value } : item)),
          }
    );
    setSettings(nextSettings);
    try {
      persistSettings(nextSettings);
      addToast({ type: 'success', message: 'Settings saved to this browser (personal preference).' });
    } catch {
      addToast({ type: 'error', message: 'Settings changed, but this browser could not save them.' });
    }
  };

  const handleAction = (item) => {
    if (item.key === 'feedback') {
      navigate('/faculty/feedback');
      return;
    }
    addToast({ type: 'info', message: `${item.label}: ${item.value}` });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Settings</h1>
        <p className="mt-1 text-sm text-gmu-muted">Customize your portal preferences</p>
      </div>

      <div className="space-y-4">
        {settings.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.key}>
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
                  {section.items.map((item) => {
                    const labelId = `faculty-setting-${section.key}-${item.key}-label`;
                    const controlId = `faculty-setting-${section.key}-${item.key}-input`;
                    return (
                      <div key={item.key} className="flex flex-col gap-3 rounded-md border border-gmu-border bg-gmu-cream/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <span id={labelId} className="text-sm text-gmu-charcoal">{item.label}</span>
                        {item.type === 'toggle' && (
                          <button
                            type="button"
                            onClick={() => updateValue(section.key, item.key, !item.value)}
                            aria-labelledby={labelId}
                            aria-pressed={item.value}
                            className={`inline-flex w-20 shrink-0 items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-gmu-gold/50 ${item.value ? 'bg-gmu-brown text-white hover:bg-gmu-charcoal' : 'border border-gmu-border bg-white text-gmu-muted hover:bg-white'}`}
                          >
                            {item.value ? 'On' : 'Off'}
                          </button>
                        )}
                        {item.type === 'select' && (
                          <>
                            <label className="sr-only" htmlFor={controlId}>{item.label}</label>
                            <select
                              id={controlId}
                              aria-labelledby={labelId}
                              value={item.value}
                              onChange={(event) => updateValue(section.key, item.key, event.target.value)}
                              className="h-9 w-full rounded-md border border-gmu-border bg-white px-3 text-sm text-gmu-charcoal focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40 sm:w-auto"
                            >
                              {item.options.map((option) => (
                                <option key={option} value={option}>{option}</option>
                              ))}
                            </select>
                          </>
                        )}
                        {item.type === 'action' && (
                          <Button variant="outline" size="sm" onClick={() => handleAction(item)} aria-labelledby={labelId}>
                            {item.value}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card.Body>
            </Card>
          );
        })}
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
