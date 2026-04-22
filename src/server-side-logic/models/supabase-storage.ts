import { SupabaseClient } from "@supabase/supabase-js";
import { ConversationDetail } from "./conversation-detail.repository";
import { createAdminClient } from "../../../supabase/server";


class SupabaseStorage {
    supabase: SupabaseClient;
    constructor() {
        this.supabase = createAdminClient()
    }

    async uploadFile( filePath: string, file: File ) {
        
        try {
            const { data, error } = await this.supabase.storage.from("audio-image").upload(filePath, file)
            
            if (error) {
                console.error('Storage upload error:', error);
                throw error
            } else {
                return data
            }
        } catch (catchError) {
            console.error('Exception in uploadFile:', catchError);
            throw catchError;
        }
    }
}

export const supabaseStorage = new SupabaseStorage()  