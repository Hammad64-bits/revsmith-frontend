import { inngest } from "@/inngest/client";
import { getUserManager, UserRole } from "../models/user.repository";
import { UserStatus } from "../models/user.repository";
import { rpcService } from "../models/rpc.service";
import { getUserStatusLogManager, ActorType } from "../models/agent-status-log.repository";

class UserService {
    
    async findLeastLoadedUser(organizationId: string) {
        const users = await this.findAllAvailableUsers([organizationId]);
        return users[0]?.user_id;
    }

    async findAllAvailableUsers(organizationIds: string[]) {
        const userManager = getUserManager(true);
        const users = await userManager.findAllAvailableUsers(organizationIds);
        return users.filter((user) => user.max_conversations_count > user.handed_off_count);
    }

    async checkIfUserIsAvailable(userId: string) {
        const userManager = getUserManager(true);
        const user = await userManager.findUserById(userId);

        if (!user) throw new Error("User not found");

        return {
            isAvailable: (user.status === UserStatus.AVAILABLE && user.max_conversations_count > user.handed_off_count),
            handedOffCount: user.handed_off_count
        }
    }

    async updateUserHandOffCount(userId: string, newCount: number) {
        const userManager = getUserManager(true);
        return userManager.updateUser(userId, { handed_off_count: newCount });
    }

    async updateHandedOffCount(userId: string, operation: "increment" | "decrement") {
        const userManager = getUserManager(true);
        const user = await userManager.findUserById(userId);
        if (!user) throw new Error("User not found");
        const delta = operation === "increment" ? 1 : -1;
        await rpcService.updateUserHandOffCount(userId, delta);
    }

    async makeUserOffline(userId:string){
        const userManager = getUserManager(true);
        const userStatusLogManager = getUserStatusLogManager(true);

        await Promise.all([
            userManager.markOnlineUserToOffline(userId),
            userStatusLogManager.createUserStatusLog(userId, UserStatus.UNAVAILABLE, ActorType.SYSTEM, null)
        ])
    }

    async findUserById(userId:string){
        const userManager = getUserManager(true);
        const user = userManager.findUserById(userId)

        if (! user ){
            throw new Error("User not found")
        }

        return user
    }

    async changeUserStatus(userId: string, status: UserStatus, organizationId: string, changedBy:string) {
        const userManager = getUserManager(true);
        const userStatusLogManager = getUserStatusLogManager(true);
        let statusChangedBy: ActorType | null = null;

        const user = await userManager.findUserById(userId);

        if (! user ) throw new Error("User or status changed by not found");

        if ( user.status === status ) throw new Error("User is already in this status");

        if (changedBy === userId) {
            statusChangedBy = ActorType.USER;
        } else {
            const updatedByUser = await userManager.findUserById(changedBy);
            
            if (! updatedByUser ) throw new Error("User or status changed by not found");
            
            if (updatedByUser.role === UserRole.ADMIN || updatedByUser.role === UserRole.OWNER) {
                statusChangedBy = ActorType.ADMIN;
            }
        }

        if (! statusChangedBy ) throw new Error("Status changed by not found");

        await  Promise.all([
            userManager.updateUser(userId, { status: status }),
            userStatusLogManager.createUserStatusLog(userId, status, statusChangedBy, changedBy)
        ]);
        
        if (status === UserStatus.AVAILABLE) {
            await inngest.send({
                name: 'conversation/queue/process',
                data: {
                    organizationId: organizationId
                }
            });
        }
    }

    async totalCapacityOfOrganization(organizationId: string) {
        let totalCapacity = 0;
        let totalCapacityAvailable = 0;

        const userManager = getUserManager(true);
        const users = await userManager.findAllAvailableUsers([organizationId]);

        for (const user of users) {
            totalCapacity += user.max_conversations_count;
            totalCapacityAvailable += user.max_conversations_count - user.handed_off_count;
        }

        return {
            totalCapacity,
            totalCapacityAvailable
        }
    }
}

export const userService = new UserService();