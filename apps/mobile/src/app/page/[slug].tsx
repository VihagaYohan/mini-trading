import { useLocalSearchParams } from 'expo-router';

import { CmsPageScreen } from '@/cms/CmsPageScreen';

/** `/page/:slug`: a CMS page that a section's action opens (`{ name: 'page' }`). */
export default function CmsPageRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return <CmsPageScreen slug={slug} />;
}
