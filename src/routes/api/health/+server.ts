import { get } from '$lib/server/fetch-service';

export const GET = async (): Promise<Response> => {
	return get('/health');
};
