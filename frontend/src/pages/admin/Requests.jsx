import { Info } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';

export default function AdminRequests() {
  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Requests &amp; Approvals</h1>
        <p className="text-gray-500">Review and approval workflow status.</p>
      </div>

      <Card className="border-l-4 border-gmu-gold bg-gmu-cream/60">
        <Card.Body className="p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-gmu-brown" />
            <div>
              <h2 className="font-semibold text-gmu-charcoal">No request workflow configured</h2>
              <p className="mt-1 text-sm text-gmu-muted">
                There is no backend request/approval API in the current GMUMS implementation, so this page does not show or modify request records.
                Previously displayed sample requests and local approve/reject actions were removed to avoid false persistence.
              </p>
            </div>
          </div>
        </Card.Body>
      </Card>

      <Card>
        <Card.Body className="p-6 flex items-center gap-3">
          <Badge variant="warning">Not configured</Badge>
          <span className="text-sm text-gray-600">If request/approval becomes an approved scope item, it needs backend entity/API, authorization, validation, and tests before UI actions are enabled.</span>
        </Card.Body>
      </Card>
    </div>
  );
}
