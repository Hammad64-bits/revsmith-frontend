import { BaseManager } from "./baseManager";

export enum ActorType {
    USER = "user",
    SYSTEM = "system",
    ADMIN = "admin"
}

export interface UserStatusLog {
    id: string;
    created_at: Date;
    user_id: string;
    status: string;
    actor_id: string | null;
    actor_type: ActorType 
}

export class UserStatusLogManager extends BaseManager<UserStatusLog> {
    tablename = 'user_status_log';

    constructor(isAdmin: boolean = false) {
        super(isAdmin);
    }

    async createUserStatusLog(userId: string, status: string,actorType: ActorType,actorId: string | null) {
        return this.createOne({ user_id: userId, status, actor_type: actorType, actor_id: actorId });
    }
}

export function getUserStatusLogManager(isAdmin: boolean = false) {
    return new UserStatusLogManager(isAdmin);
}