import { post } from '$lib/server/fetch-service';

export const POST = async ({ params, request }: any): Promise<Response> => {
	return post(`/session/${params.session_id}`, await request.json());
};
