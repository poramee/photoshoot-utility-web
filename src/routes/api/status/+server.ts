import { SERVICE } from '$env/static/private';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ fetch }) => {
	const upstreamRes = await fetch(`${SERVICE}/status`, {
		headers: { Accept: 'text/event-stream' }
	});

	if (!upstreamRes.ok) {
		const text = await upstreamRes.text();
		return new Response(text || 'Upstream error', { status: upstreamRes.status });
	}

	return new Response(upstreamRes.body, {
		headers: {
			'Content-Type': 'text/event-stream',
			'Cache-Control': 'no-cache',
			Connection: 'keep-alive'
		}
	});
};
