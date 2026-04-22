ALTER TABLE "public"."customer"
ADD CONSTRAINT "unique_whatsapp_combo"
UNIQUE ("whatsapp_phone_number_id", "whatsapp_phone_number");