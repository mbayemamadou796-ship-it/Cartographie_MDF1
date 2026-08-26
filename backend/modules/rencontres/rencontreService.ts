import { Rencontre, RencontreResponse } from '@shared/types';
import { RencontreService as SharedRencontreService } from '../../../frontend/web-cartographie/src/services/rencontreService';

export class BackendRencontreService {
  static getRencontres(): Rencontre[] {
    return SharedRencontreService.getRencontres();
  }

  static getActiveRencontre(): Rencontre {
    return SharedRencontreService.getActiveRencontre();
  }

  static getResponses(rencontreId?: string): RencontreResponse[] {
    return SharedRencontreService.getResponses(rencontreId);
  }

  static submitResponse(data: Omit<RencontreResponse, 'id' | 'createdAt' | 'dateReponse'> & { id?: string }) {
    return SharedRencontreService.submitResponse(data);
  }

  static getStats(rencontreId: string) {
    return SharedRencontreService.getRencontreStats(rencontreId);
  }
}

export default BackendRencontreService;
