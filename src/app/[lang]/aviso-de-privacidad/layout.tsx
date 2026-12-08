import { pageMetadata } from '@/lib/seo/site';
import { PRIVACY_PATH } from '@/config/legal';

export const metadata = pageMetadata(PRIVACY_PATH, 'Política de privacidad', 'Aviso de privacidad integral de Fundación Humanismo Evolutivo sobre el tratamiento de datos personales.');
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
