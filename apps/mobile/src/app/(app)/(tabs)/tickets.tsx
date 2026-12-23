import { Ticket } from 'lucide-react-native';

import { FeaturePlaceholder } from '@/components/feature-placeholder';
import { Screen } from '@/components/screen';

export default function TicketsScreen() {
  return (
    <Screen>
      <FeaturePlaceholder
        title="Tickets"
        description="Keep track of reservations and payment status."
        icon={Ticket}
        emptyTitle="No tickets yet"
        emptyDescription="Successful orders will appear here once ordering and payments are connected."
      />
    </Screen>
  );
}
