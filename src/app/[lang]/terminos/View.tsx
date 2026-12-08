import { LegalArticle } from '@/components/legal/LegalArticle';
import { termsDocument } from '@/lib/legal/notices';

export default function Terminos() {
  return <LegalArticle document={termsDocument()} />;
}
