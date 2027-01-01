import { fromCrm, type CrmEnv } from './lib/crm';

/** /book/ — choose a time for a call with Lev. */
export const onRequestGet = ({ env }: { env: CrmEnv }) => fromCrm(env, '/booking');
