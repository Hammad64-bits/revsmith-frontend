
import { ClientBaseManager } from "./baseManager";


interface WidgetDetails {
    agent_id: string;
    ui_config: JSON;
    organization_id: string;
}


export class WidgetDetailsRepository extends ClientBaseManager<WidgetDetails> {
    tablename = "widget_details";

    async getWidgetDetailsByAgentId(agentId: string) {
        return this.findBy({ agent_id: agentId });
    } 

    async updateWidgetDetails(widgetDetails: WidgetDetails) {
        return this.update({ agent_id: widgetDetails.agent_id }, widgetDetails);
    }

    async createWidgetDetails(widgetDetails: WidgetDetails) {
        return this.createOne(widgetDetails);
    }

}

