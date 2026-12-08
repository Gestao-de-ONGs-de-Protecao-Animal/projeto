-- O Supabase expõe o schema "public" pela Data API (PostgREST). Sem RLS, a
-- chave pública (anon/publishable) permitiria ler e alterar estas tabelas
-- direto, sem passar pela API. RLS ligado e sem políticas bloqueia os papéis
-- anon e authenticated; o backend conecta como dono das tabelas e não é afetado.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Animal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Photo" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StatusChange" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Vaccine" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Setting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Event" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
