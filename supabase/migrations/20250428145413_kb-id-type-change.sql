-- First drop the foreign key constraint
ALTER TABLE "public"."agents_knowledge_bases" 
    DROP CONSTRAINT "agents_knowledge_bases_knowledge_base_id_fkey";

-- Drop the default value
ALTER TABLE "public"."agents_knowledge_bases" 
    ALTER COLUMN "knowledge_base_id" DROP DEFAULT;

-- Change the column types
ALTER TABLE "public"."knowledge_bases" 
    ALTER COLUMN "id" SET DATA TYPE text USING "id"::text;

ALTER TABLE "public"."agents_knowledge_bases" 
    ALTER COLUMN "knowledge_base_id" SET DATA TYPE text USING "knowledge_base_id"::text;

-- Re-add the foreign key constraint
ALTER TABLE "public"."agents_knowledge_bases"
    ADD CONSTRAINT "agents_knowledge_bases_knowledge_base_id_fkey" 
    FOREIGN KEY ("knowledge_base_id") 
    REFERENCES "public"."knowledge_bases"("id") 
    ON UPDATE CASCADE 
    ON DELETE CASCADE;




