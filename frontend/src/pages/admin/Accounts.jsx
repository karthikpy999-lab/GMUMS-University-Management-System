import { Info, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

export default function AdminAccounts() {
  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Account Management</h1>
        <p className="text-gray-500">Administrative account operations are restricted to secure backend-managed flows.</p>
      </div>

      <Card className="border-l-4 border-gmu-gold bg-gmu-cream/60">
        <Card.Body className="p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-gmu-brown" />
            <div>
              <h2 className="font-semibold text-gmu-charcoal">No local/demo account changes</h2>
              <p className="mt-1 text-sm text-gmu-muted">
                This page does not create, edit, or delete real user accounts in the browser. Account/profile records are managed through backend-connected administration modules.
              </p>
            </div>
          </div>
        </Card.Body>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <Card.Body className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-gmu-charcoal font-semibold"><Users className="w-4 h-4" /> Student accounts</div>
            <p className="text-sm text-gray-600">Create and manage student records and linked login accounts from the Students module.</p>
            <Link to="/admin/students"><Button variant="outline" size="sm">Open Students</Button></Link>
          </Card.Body>
        </Card>
        <Card>
          <Card.Body className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-gmu-charcoal font-semibold"><ShieldCheck className="w-4 h-4" /> Faculty accounts</div>
            <p className="text-sm text-gray-600">Create and manage faculty records and linked login accounts from the Faculty module.</p>
            <Link to="/admin/faculty"><Button variant="outline" size="sm">Open Faculty</Button></Link>
          </Card.Body>
        </Card>
      </div>

      <Card>
        <Card.Body className="p-6">
          <div className="flex flex-wrap gap-2 items-center">
            <Badge variant="warning">Server-side only</Badge>
            <span className="text-sm text-gray-600">Password resets, role changes, and account deletion are not exposed here to prevent unsafe/partial account operations.</span>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}
