import { SupabaseClient } from "@supabase/supabase-js";
import { createClient, createAdminClient } from "../../../supabase/server";

  export abstract class BaseManager<T> {
    supabase!: SupabaseClient;
    isAdmin!: boolean;
    abstract tablename: string;

    constructor(isAdmin: boolean = false) {
      this.isAdmin = isAdmin
    }

    async createUserClient() {
      this.supabase = await createClient()
    }

    async createAdminClient() {
      this.supabase = createAdminClient()
    }

    async initializeClient() {
      if ( this.supabase ) {
        return
      }

      if ( this.isAdmin ) {
        await this.createAdminClient()
      } else {
        await this.createUserClient()
      }
    }

    async findOne( where: Partial<T>,select: string[] = ["*"] ): Promise<T> {
      await this.initializeClient()

      let query = this.supabase
              .from(this.tablename)
              .select(select.join(","))
          
          for (const key in where) {
              const value = where[key as keyof T]
              if (value !== undefined && value !== null) {
                  query = query.eq(key, value as any)
              }
          }

          const { data, error } = await query.maybeSingle()
          
          if (error) throw error

          return data as T
    }

    async findMany( 
        where: { [K in keyof T]?: T[K] | T[K][] } = {},
        select: string[] = ["*"],
        orderBy: string = "id",
        ascending: boolean = false, 
        limit?: number,
        not?: { [K in keyof T]?: T[K] | T[K][] }
    ): Promise<T[]> {
        await this.initializeClient()

        let query = this.supabase
                .from(this.tablename)
                .select(select.join(","))
            
            for (const key in where) {
                const value = where[key as keyof T]
                if (value !== undefined && value !== null) {
                    if (Array.isArray(value)) {
                      query = query.in(key, value as any)
                    } else {
                      query = query.eq(key, value as any)
                    }
                }
            }

            if (not) {
                for (const key in not) {
                    const value = not[key as keyof T]
                    if (value !== undefined && value !== null) {
                        if (Array.isArray(value)) {
                            query = query.not(key, 'in', `(${value.map(v => `"${v}"`).join(',')})`)
                        } else {
                            query = query.not(key, 'eq', value as any)
                        }
                    }
                }
            }

            if(limit){
              query = query.limit(limit)
            }

            const { data, error } = await query.order(orderBy,{ascending: ascending})
            if (error) throw error

            return data as T[]
    }

    async createOne(entity: Partial<T>): Promise<T> {
      await this.initializeClient()

      const { data, error } = await this.supabase.from(this.tablename).insert(entity).select().single()
      if (error) throw error
      return data as T
    }

    async createMany(entities: Partial<T>[]): Promise<T[]> {
      await this.initializeClient()

      const { data, error } = await this.supabase.from(this.tablename).insert(entities).select()
      if (error) throw error
      return data as T[]
    }
    
    async update(where: Partial<T>, entity: Partial<T | T[]>): Promise<void> {
      await this.initializeClient()

      let query = this.supabase.from(this.tablename).update(entity)

      for (const key in where) {
        const value = where[key as keyof T]
        if (value !== undefined && value !== null) {
          query = query.eq(key, value as any)
        }
      }
      
      const { error } = await query
      if (error) throw error
    }

    async deleteById(id: number): Promise<void> {
      await this.initializeClient()

      const { error } = await this.supabase.from(this.tablename).delete().eq("id", id)
      if (error) throw error
    }

    async deleteBy(where: Partial<T>): Promise<void> {
      await this.initializeClient()

      let query = this.supabase.from(this.tablename).delete()

      for (const key in where) {
        const value = where[key as keyof T]
        if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              query = query.in(key, value as any)
            } else {
              query = query.eq(key, value as any)
            }
        }
      }

      const { error } = await query
      if (error) throw error

    }

    async upsertAndReturn(entity: Partial<T>,onConflict: string = "id"): Promise<T> {
      await this.initializeClient();

      const { data, error } = await this.supabase.from(this.tablename).upsert(entity,{onConflict}).select().single();
      if (error) throw error
      return data as T;
    }

    async getClient() {
      await this.initializeClient()
      return this.supabase
    }
}

