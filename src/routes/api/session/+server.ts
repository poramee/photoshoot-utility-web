import { post } from '$lib/server/fetch-service';

export const POST = async (): Promise<Response> => {
	return post('/session');
};
