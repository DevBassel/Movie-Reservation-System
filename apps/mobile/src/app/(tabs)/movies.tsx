import { Film } from 'lucide-react-native';

import { FeaturePlaceholder } from '@/components/feature-placeholder';
import { Screen } from '@/components/screen';

export default function MoviesScreen() {
  return (
    <Screen>
      <FeaturePlaceholder
        title="Movies"
        description="Find what is playing and choose a showtime."
        icon={Film}
        emptyTitle="Catalog coming next"
        emptyDescription="Add a movies feature under src/features and fetch GET /movies through the shared API client."
      />
    </Screen>
  );
}
