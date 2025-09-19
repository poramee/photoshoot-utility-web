import { SERVICE } from '$env/static/private';
import { json } from '@sveltejs/kit';
import axios, { HttpStatusCode } from 'axios';

export const get = async (url: string): Promise<Response> => {
	try {
		const res = await axios.get(`${SERVICE}${url}`);
		return json(res.data, {
			status: res.status
		});
	} catch (err) {
		return handleError(err);
	}
};

export const post = async (url: string, data?: any): Promise<Response> => {
	try {
		const res = await axios.post(`${SERVICE}${url}`, data);
		if (res.status == HttpStatusCode.NoContent) {
			return json(
				{},
				{
					status: HttpStatusCode.Ok
				}
			);
		} else {
			return json(res.data, {
				status: res.status
			});
		}
	} catch (err) {
		return handleError(err);
	}
};

const handleError = (err: any) => {
	if (axios.isAxiosError(err)) {
		if (err.response) {
			return json(err.response.data, {
				status: err.response.status
			});
		} else if (err.request) {
			return json(
				{
					request_error: {
						code: err.code
					}
				},
				{
					status: HttpStatusCode.InternalServerError
				}
			);
		}
	}

	console.log(err);

	return json(
		{
			request_error: {
				code: 'UNKNOWN'
			}
		},
		{
			status: HttpStatusCode.InternalServerError
		}
	);
};
