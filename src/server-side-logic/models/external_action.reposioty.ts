import { BaseManager } from './baseManager';

export interface ExternalAction {
  id: number;
  action_name: string;
  app_name: string;
  method: string;
  description: string;
}

class ExternalActionManager extends BaseManager<ExternalAction> {
  tablename = 'external_action';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getExternalActionByNames(appName: string ){
    return this.findMany( { app_name:appName })
  }

}


export function getExternalActionManager(isAdmin: boolean = false) {
  const externalActionManager = new ExternalActionManager(isAdmin);
  return externalActionManager;
}