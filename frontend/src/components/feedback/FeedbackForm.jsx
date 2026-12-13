import { useState } from 'react';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import Card from '../ui/Card';
import Button from '../ui/Button';

const CATEGORIES = ['Academics', 'Faculty', 'Facilities', 'Technology', 'Administration', 'Other'];

export default function FeedbackForm({ onSubmitted }) {
  const { addToast } = useToast();
  const [form, setForm] = useState({
    category: CATEGORIES[0],
    subject: '',
    message: '',
    rating: 5,
    anonymous: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.subject.trim() || !form.message.trim()) {
      addToast({ type: 'error', message: 'Enter a subject and message before submitting.' });
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/feedback', {
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
        rating: Number(form.rating),
        anonymous: form.anonymous,
      });
      setForm((current) => ({ ...current, subject: '', message: '' }));
      addToast({ type: 'success', message: 'Thank you. Your feedback was submitted.' });
      if (onSubmitted) await onSubmitted();
    } catch (error) {
      addToast({ type: 'error', message: error.message || 'Unable to submit feedback.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <Card.Header>
        <h2 className="font-semibold text-gmu-charcoal">Share feedback</h2>
      </Card.Header>
      <Card.Body>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-gmu-charcoal">
              <span className="mb-1 block font-medium">Category</span>
              <select
                value={form.category}
                onChange={(event) => update('category', event.target.value)}
                className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              >
                {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label className="block text-sm text-gmu-charcoal">
              <span className="mb-1 block font-medium">Rating</span>
              <select
                value={form.rating}
                onChange={(event) => update('rating', event.target.value)}
                className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              >
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option key={rating} value={rating}>{rating} - {rating === 5 ? 'Excellent' : rating === 1 ? 'Poor' : 'Acceptable'}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm text-gmu-charcoal">
            <span className="mb-1 block font-medium">Subject</span>
            <input
              type="text"
              maxLength={200}
              value={form.subject}
              onChange={(event) => update('subject', event.target.value)}
              className="w-full rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              placeholder="Brief summary"
            />
          </label>
          <label className="block text-sm text-gmu-charcoal">
            <span className="mb-1 block font-medium">Message</span>
            <textarea
              rows={5}
              maxLength={3000}
              value={form.message}
              onChange={(event) => update('message', event.target.value)}
              className="w-full resize-y rounded-md border border-gmu-border bg-white px-3 py-2 focus:border-gmu-brown focus:outline-none focus:ring-2 focus:ring-gmu-gold/40"
              placeholder="Tell us what happened and how we can improve."
            />
          </label>
          <label className="flex items-start gap-3 rounded-md border border-gmu-border bg-gmu-cream/50 p-3 text-sm text-gmu-muted">
            <input
              type="checkbox"
              checked={form.anonymous}
              onChange={(event) => update('anonymous', event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gmu-border text-gmu-brown focus:ring-gmu-gold/50"
            />
            <span>Submit anonymously. Your name and email will not be stored with the feedback.</span>
          </label>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit feedback'}
            </Button>
          </div>
        </form>
      </Card.Body>
    </Card>
  );
}
