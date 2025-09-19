import { SERVICE } from '$env/static/private';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	return fetch(`${SERVICE}/status`);
};
