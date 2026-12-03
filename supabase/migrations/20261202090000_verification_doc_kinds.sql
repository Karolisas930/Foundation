-- Allow the Business Settings document types in verification_documents.
ALTER TABLE public.verification_documents DROP CONSTRAINT IF EXISTS verification_documents_kind_check;
ALTER TABLE public.verification_documents ADD CONSTRAINT verification_documents_kind_check
  CHECK (kind IN ('meister','meisterbrief','handwerksrolle','insurance','handwerkskarte','freistellung','other'));
