import { BaseManager } from "./baseManager";

export enum UserStatus {
  AVAILABLE = "available",
  UNAVAILABLE = "unavailable",
  BUSY = "busy",
  OFFLINE = "offline",
  ON_BREAK = "on_break"
}

export enum UserRole{
  OWNER = "owner",
  ADMIN = "admin",
  AGENT = "agent"
}

export interface User {
    id: string;
    organization_id: string;
    user_id: string;
    handed_off_count: number;
    status: UserStatus;
    max_conversations_count: number;
    role: UserRole
}

class UserManager extends BaseManager<User> {
    tablename = 'users';
  
    constructor(isAdmin: boolean = false) {
      super(isAdmin);
    }

    async findUserById(userId: string) {
        return this.findOne({ user_id: userId });
    }
  
    async findAllAvailableUsers(organizationIds: string[]){
        const client = await this.getClient();
    
        const { data, error } = await client
          .from("users")
          .select("user_id,organization_id,max_conversations_count,handed_off_count")
          .in("organization_id", organizationIds)
          .eq("status", UserStatus.AVAILABLE)
          .not("role", "in", "(owner,admin)")
          .order("handed_off_count", { ascending: true, nullsFirst: true })
          .order("created_at", { ascending: true })

        if (error) return [];
        return data as unknown as User[];
    }

    async updateUser( userId: string,userToUpdate: Partial<User>){
        return this.update({ user_id: userId }, userToUpdate);
    }

    async markOnlineUserToOffline(userId: string){
        return this.update({ user_id: userId, status: UserStatus.AVAILABLE }, { status: UserStatus.UNAVAILABLE });
    }

    async updateManyUsers(usersIds: string[], userToUpdate: Partial<User>){
        const client = await this.getClient();

        const { data, error } = await client
          .from("users")
          .update(userToUpdate)
          .in("user_id", usersIds);
        
          if (error) return [];
        
        return data as unknown as User[];
    }
  }
  
  export function getUserManager(isAdmin: boolean = false) {
    const userManager = new UserManager(isAdmin);
    return userManager;
  }