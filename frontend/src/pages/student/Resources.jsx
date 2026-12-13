import { BookOpen, Building2, Link as LinkIcon, Mail, Phone } from 'lucide-react';
import Card from '../../components/ui/Card';

const RESOURCES = [
  { title: 'Library Services', description: 'Access library desk support, borrowing rules, and study spaces.', icon: BookOpen, detail: 'Contact the campus library help desk for access and timings.' },
  { title: 'IT Help Desk', description: 'Support for portal login, email, and campus systems.', icon: Building2, detail: 'Email: support@gmu.edu | Phone: +91-80-0000-0000' },
  { title: 'Academic Office', description: 'Course registration, transcripts, and academic records assistance.', icon: LinkIcon, detail: 'Visit the academic office during working hours for official requests.' },
];

export default function StudentResources() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Campus Resources</h1>
        <p className="text-gray-500">Static campus support information (no dynamic resource backend configured).</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {RESOURCES.map((resource) => {
          const Icon = resource.icon;
          return (
            <Card key={resource.title}>
              <Card.Body className="p-5 space-y-3">
                <div className="w-12 h-12 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-gray-900">{resource.title}</h3>
                <p className="text-sm text-gray-600">{resource.description}</p>
                <p className="text-sm text-gray-700">{resource.detail}</p>
              </Card.Body>
            </Card>
          );
        })}
      </div>

      <Card>
        <Card.Body className="p-5 text-sm text-gray-600 flex flex-col gap-2">
          <div className="flex items-center gap-2"><Mail className="w-4 h-4" /> support@gmu.edu</div>
          <div className="flex items-center gap-2"><Phone className="w-4 h-4" /> +91-80-0000-0000</div>
        </Card.Body>
      </Card>
    </div>
  );
}
