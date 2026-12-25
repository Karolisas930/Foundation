ALTER TABLE public.verification_documents DROP CONSTRAINT verification_documents_kind_check;
ALTER TABLE public.verification_documents ADD CONSTRAINT verification_documents_kind_check CHECK (kind = ANY (ARRAY['meisterbrief','handwerksrolle','other','meister','insurance','handwerkskarte','freistellung']));
