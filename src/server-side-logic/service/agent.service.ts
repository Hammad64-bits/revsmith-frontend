import { conversationService } from "./conversation.service"
import { getAgentManager } from "../models/agent.repository"
import { inngest } from '@/inngest/client';
import { SendEventOutput } from "inngest/types";

class AgentService {

    async updateActiveStatus(agentId: string, is_active: boolean) {
        const agentManagerAdmin = getAgentManager()
        const agent = await agentManagerAdmin.getById(agentId)

        if( ! agent ) throw new Error("Agent not found")

        if( agent.is_active === is_active ) throw new Error("Agent is already in the same state")

        const promises: Promise<SendEventOutput<{ id: string; }>>[] = []

        if( ! is_active ) {

            const conversations = await conversationService.getAiConversationsByAgentId(agentId)
            conversations.forEach(conversation => {
                promises.push(inngest.send({
                    id: `conversation/handover/${conversation.id}`,
                    name: 'conversation/handover',
                    data: {
                        conversationId: conversation.id
                    }
                }))
            })

            await Promise.allSettled(promises)
        }

        await agentManagerAdmin.updateActiveStatus(agentId, is_active)
    }

    async getAgentDetailsById(agentId: string) {
        const agentManagerAdmin = getAgentManager(true)
        return agentManagerAdmin.getById(agentId)
    }

    async handoverConversations(agentId: string, isHandover: boolean) {
        const agentManagerAdmin = getAgentManager()
        const agent = await agentManagerAdmin.getById(agentId)

        if( !agent ) throw new Error("Agent not found")

        // If already in the same state, just return success (no need to error)
        if( agent.human_handoff === isHandover ) {
            return
        }
        

        // If enabling human handoff, handover all active AI conversations
        // if( isHandover ) {
        //     const conversations = await conversationService.getAiConversationsByAgentId(agentId)
        //     conversations.forEach(conversation => {
        //         promises.push(inngest.send({
        //             id: `conversation/handover/${conversation.id}`,
        //             name: 'conversation/handover',
        //             data: {
        //                 conversationId: conversation.id
        //             }
        //         }))
        //     })

        //     await Promise.allSettled(promises)
        // }

        // Update the human_handoff status
        await agentManagerAdmin.updateHumanHandoffStatus(agentId, isHandover)
    }
}

export const agentService = new AgentService()