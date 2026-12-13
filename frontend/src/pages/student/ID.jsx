import { useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApiData } from '../../api/useApiData';
import { mapStudent } from '../../api/adapters';
import { CreditCard, Download, GraduationCap } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function StudentID() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { data: students, error, loading, retry, source } = useApiData('/api/students', [], mapStudent);
  const student = useMemo(() => students.find((item) =>
    String(item.id) === String(user?.id) || item.usn === user?.usn || item.email === user?.email
  ) || students[0], [students, user]);
  const validTill = `May ${new Date().getFullYear() + 1}`;

  const handleDownload = () => {
    const summary = [
      'GM UNIVERSITY',
      'Student Identity Card Summary',
      '',
      `Name: ${student?.name || 'Unavailable'}`,
      `Department: ${student?.department || 'Unavailable'}`,
      `USN: ${student?.usn || '—'}`,
      `Semester: ${student?.semester || '—'}`,
      `Email: ${student?.email || '—'}`,
      `Issue Date: ${student?.enrollmentDate || '—'}`,
      `Valid Till: ${validTill}`,
      '',
      'Demonstration data only. Not an official university credential.',
    ].join('\n');

    try {
      const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `gmu-id-${String(student?.usn || 'student').replace(/[^a-z0-9-]/gi, '-')}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
      addToast({ type: 'success', message: 'ID card summary downloaded.' });
    } catch {
      addToast({ type: 'error', message: 'Unable to download the ID card summary. Please try again.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-gmu-charcoal">Student ID Card</h1>
          <p className="mt-1 text-sm text-gmu-muted">Your digital student identity card</p>
        </div>
        <div className="flex items-center gap-3">
          <DataSourceBadge source={source} />
          <Button variant="outline" onClick={handleDownload} disabled={!student}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
        </div>
      </div>

      {loading && <ApiLoadingState label="Loading student ID..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && !student && <ApiEmptyState label="No student profile available for this ID card." />}

      {!loading && !error && student && (
        <>
          <div className="flex justify-center">
            <Card className="relative w-full max-w-md overflow-hidden border border-gmu-gold/40 bg-gmu-brown p-1 shadow-lg">
              <div aria-hidden="true" className="absolute -mr-16 -mt-16 h-32 w-32 rounded-full bg-gmu-gold/15 blur-3xl" />
              <div aria-hidden="true" className="absolute -mb-16 -ml-16 h-32 w-32 rounded-full bg-gmu-gold/15 blur-3xl" />

              <div className="relative p-8">
                <div className="mb-6 flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-2xl font-bold text-white">GM UNIVERSITY</h2>
                    <p className="text-sm text-gmu-gold">Student Identity Card</p>
                  </div>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gmu-gold/40 bg-gmu-gold/15">
                    <CreditCard className="h-6 w-6 text-gmu-gold" />
                  </div>
                </div>

                <div className="mb-6 flex flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:text-left">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-gmu-gold/50 bg-gmu-cream/20">
                    <img src={student.avatar} alt={student.name || 'Student'} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-xl font-bold text-white">{student.name || 'Unavailable'}</h3>
                    <p className="text-sm text-gmu-gold">{student.department || 'Unavailable'}</p>
                  </div>
                </div>

                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-gmu-gold/25 bg-white/10 p-3">
                    <p className="mb-1 text-xs uppercase tracking-wider text-gmu-gold">USN</p>
                    <p className="break-all font-mono text-sm text-white">{student.usn || '—'}</p>
                  </div>
                  <div className="rounded-md border border-gmu-gold/25 bg-white/10 p-3">
                    <p className="mb-1 text-xs uppercase tracking-wider text-gmu-gold">Semester</p>
                    <p className="font-mono text-sm text-white">{student.semester || '—'}</p>
                  </div>
                  <div className="rounded-md border border-gmu-gold/25 bg-white/10 p-3 sm:col-span-2">
                    <p className="mb-1 text-xs uppercase tracking-wider text-gmu-gold">Email</p>
                    <p className="break-all text-sm text-white">{student.email || '—'}</p>
                  </div>
                  <div className="rounded-md border border-gmu-gold/25 bg-white/10 p-3 sm:col-span-2">
                    <p className="mb-1 text-xs uppercase tracking-wider text-gmu-gold">Valid Till</p>
                    <p className="font-mono text-sm text-white">{validTill}</p>
                  </div>
                </div>

                <div className="flex flex-col items-start justify-between gap-3 border-t border-gmu-gold/25 pt-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-gmu-gold" />
                    <span className="text-xs text-gmu-gold">Valid Student ID</span>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs text-gmu-gold">Issue Date</p>
                    <p className="font-mono text-xs text-white">{student.enrollmentDate || '—'}</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="rounded-lg border border-gmu-border bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-semibold text-gmu-charcoal">Important Notes</h2>
            <ul className="list-inside list-disc space-y-2 text-sm text-gmu-muted">
              <li>This is a digital representation of your student ID card.</li>
              <li>Please carry your physical ID card for campus access.</li>
              <li>Report lost or stolen cards to the administration office immediately.</li>
              <li><span className="font-medium text-gmu-charcoal">Note:</span> This is demonstration data, not an official university credential.</li>
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
