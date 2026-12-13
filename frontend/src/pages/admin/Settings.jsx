import { useState } from 'react';
import { Bell, Info, Shield, Users } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';

const STORAGE_KEY = 'gmu.settings.admin';

const OPTIONS = {
  'Session Timeout': ['15 minutes', '30 minutes', '60 minutes'],
  'Two-Factor Auth': ['Disabled', 'Enabled'],
  'Password Policy': ['Standard', 'Strong', 'Very Strong'],
  'Email Alerts': ['Enabled', 'Disabled'],
  'System Alerts': ['Enabled', 'Disabled'],
  'Maintenance Notices': ['Enabled', 'Disabled'],
  Registration: ['Open', 'Closed'],
  'Role Approval': ['Required', 'Optional'],
  'Account Activation': ['Manual', 'Automatic'],
};

function cloneDefaults() {
  return [
    {
      icon: Shield,
      title: 'Security Settings',
      description: 'Manage system security and access controls',
      items: [
        { label: 'Session Timeout', value: '30 minutes' },
        { label: 'Two-Factor Auth', value: 'Disabled' },
        { label: 'Password Policy', value: 'Standard' },
      ],
    },
    {
      icon: Bell,
      title: 'System Notifications',
      description: 'Configure system-wide notification settings',
      items: [
        { label: 'Email Alerts', value: 'Enabled' },
        { label: 'System Alerts', value: 'Enabled' },
        { label: 'Maintenance Notices', value: 'Enabled' },
      ],
    },
    {
      icon: Users,
      title: 'User Management',
      description: 'Configure user roles and permissions',
      items: [
        { label: 'Registration', value: 'Open' },
        { label: 'Role Approval', value: 'Required' },
        { label: 'Account Activation', value: 'Manual' },
      ],
    },
  ].map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item, options: OPTIONS[item.label] || [item.value] })),
  }));
}

function loadSections() {
  const defaults = cloneDefaults();
  if (typeof window === 'undefined') return defaults;
  let saved = {};
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    saved = stored && JSON.parse(stored) ? JSON.parse(stored) : {};
  } catch {
    saved = {};
  }

  return defaults.map((section) => ({
    ...section,
    items: section.items.map((item) => {
      const storedValue = saved[section.title]?.[item.label];
      return item.options.includes(storedValue) ? { ...item, value: storedValue } : item;
    }),
  }));
}

function persistSections(sections) {
  const values = Object.fromEntries(
    sections.map((section) => [
      section.title,
      Object.fromEntries(section.items.map((item) => [item.label, item.value])),
    ])
  );
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
}

export default function AdminSettings() {
  const { addToast } = useToast();
  const [sections, setSections] = useState(loadSections);
  const [saved, setSaved] = useState(() =>
    Object.fromEntries(cloneDefaults().map((section) => [section.title, true]))
  );

  const changeValue = (sectionTitle, label, value) => {
    setSections((prev) =>
      prev.map((section) =>
        section.title === sectionTitle
          ? {
              ...section,
              items: section.items.map((item) => (item.label === label ? { ...item, value } : item)),
            }
          : section
      )
    );
    setSaved((prev) => ({ ...prev, [sectionTitle]: false }));
  };

  const saveSection = (section) => {
    try {
      persistSections(sections);
      setSaved((prev) => ({ ...prev, [section.title]: true }));
      addToast({ type: 'success', message: `${section.title} saved to this browser.` });
    } catch {
      addToast({ type: 'error', message: `${section.title} changed, but this browser could not save it.` });
    }
  };

  const resetDefaults = () => {
    const defaults = cloneDefaults();
    setSections(defaults);
    setSaved(Object.fromEntries(defaults.map((section) => [section.title, true])));
    try {
      persistSections(defaults);
      addToast({ type: 'success', message: 'Settings restored to defaults in this browser (personal preference).' });
    } catch {
      addToast({ type: 'error', message: 'Defaults restored, but this browser could not save them.' });
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Settings</h1>
          <p className="mt-1 text-sm text-gmu-muted">System configuration and preferences</p>
        </div>
        <Button variant="secondary" onClick={resetDefaults}>Reset to Defaults</Button>
      </div>

      <div className="space-y-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Card key={section.title}>
              <Card.Body className="p-6">
                <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gmu-cream text-gmu-brown">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-semibold text-gmu-charcoal">{section.title}</h2>
                      <p className="text-sm text-gmu-muted">{section.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <Badge variant={saved[section.title] ? 'success' : 'warning'} className="text-xs">
                      {saved[section.title] ? 'Saved' : 'Unsaved'}
                    </Badge>
                    <Button variant="outline" size="sm" onClick={() => saveSection(section)}>Save</Button>
                  </div>
                </div>
                <div className="space-y-3">
                  {section.items.map((item) => {
                    const selectId = `admin-setting-${section.title}-${item.label}`.replace(/\s+/g, '-').toLowerCase();
                    return (
                      <div key={item.label} className="flex flex-col gap-3 rounded-md border border-gmu-border bg-gmu-cream/50 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <label htmlFor={selectId} className="text-sm text-gmu-charcoal">{item.label}</label>
                        <select
                          id={selectId}
                          value={item.value}
                          onChange={(event) => changeValue(section.title, item.label, event.target.value)}
                          className="w-full rounded-md border border-gmu-border bg-white px-3 py-1.5 text-sm text-gmu-charcoal focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40 sm:w-auto"
                        >
                          {item.options.map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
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
                These are personal browser preferences only. Institutional/system configuration is not changed by this page.
              </p>
            </div>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
