import { UserRound } from 'lucide-react-native';

import { FeaturePlaceholder } from '@/components/feature-placeholder';
import { Screen } from '@/components/screen';

export default function ProfileScreen() {
  return (
    <Screen>
      <FeaturePlaceholder
        title="Profile"
        description="Sign in and manage your account."
        icon={UserRound}
        emptyTitle="Account area coming next"
        emptyDescription="Authentication will call POST /auth/login and store the access token for the shared API client."
      />
    </Screen>
  );
}
