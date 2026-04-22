import { createClient } from "../../../supabase/client";
import { SupabaseClient } from "@supabase/supabase-js";

export abstract class ClientBaseManager<T> {
    supabase!: SupabaseClient;
    abstract tablename: string;



  constructor() {
    this.supabase = createClient();
  }
  getClient() {
    return this.supabase;
  }

  async findBy( where: Partial<T>,select: string[] = ["*"],limit: number = 1,orderBy: string = "id",ascending: boolean = false ): Promise<T[]> {

    let query = this.supabase
            .from(this.tablename)
            .select(select.join(","))
        
        for (const key in where) {
            const value = where[key as keyof T]
            if (value !== undefined && value !== null) {
                query = query.eq(key, value as any)
            }
        }
        const { data, error } = await query.limit(limit).order(orderBy,{ascending: ascending})
        if (error) throw error

        return data as T[]
  }

  async findMany( where: Partial<T>,select: string[] = ["*"],orderBy: string = "id",ascending: boolean = false ): Promise<T[]> {

    let query = this.supabase
            .from(this.tablename)
            .select(select.join(","))
        
        for (const key in where) {
            const value = where[key as keyof T]
            if (value !== undefined && value !== null) {
                query = query.eq(key, value as any)
            }
        }
        const { data, error } = await query.order(orderBy,{ascending: ascending})
        if (error) throw error

        return data as T[]
  }

  async createOne(entity: Partial<T>): Promise<T> {

    const { data, error } = await this.supabase.from(this.tablename).insert(entity).select().single()
    if (error) throw error
    return data as T
  }

  async createMany(entities: Partial<T>[]): Promise<T[]> {

    const { data, error } = await this.supabase.from(this.tablename).insert(entities).select()
    if (error) throw error
    return data as T[]
  }
  
  async update(where: Partial<T>, entity: Partial<T | T[]>): Promise<void> {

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

  async count(where: Partial<T>): Promise<number> {
    const data = await this.findMany(where)
    return data.length
  }
}
