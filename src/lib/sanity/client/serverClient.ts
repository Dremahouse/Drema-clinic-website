import 'server-only';

import { createClient } from 'next-sanity';
import { clientEnv } from '@/env/clientEnv';
import { serverEnv } from '@/env/serverEnv';

export const serverClient = createClient({
  projectId: clientEnv.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: clientEnv.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: clientEnv.NEXT_PUBLIC_SANITY_API_VERSION,
  useCdn: false,
  perspective: 'previewDrafts',
  token: serverEnv.SANITY_API_READ_TOKEN,
  stega: {
    studioUrl: clientEnv.NEXT_PUBLIC_SANITY_STUDIO_URL,
    filter: (props) => {
      if (props.sourcePath.at(-1) === 'title') {
        return true;
      }
      return props.filterDefault(props);
    },
  },
});
