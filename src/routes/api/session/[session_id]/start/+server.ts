import { post } from '$lib/server/fetch-service';

export const POST = async ({ params }: any): Promise<Response> => {
	return post(`/session/${params.session_id}/start`);
};
