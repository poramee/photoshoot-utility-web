<script lang="ts">
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
	import {
		Camera,
		Radio,
		Check,
		CircleAlert,
		Pencil,
		Play,
		Plus,
		Save,
		Square
	} from 'lucide-svelte';
	import type { ContactInfo, SessionInfo, SessionMetadata } from '$lib/server/model';
	import { onMount } from 'svelte';
	import { blur, fade } from 'svelte/transition';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import Clock_9 from 'lucide-svelte/icons/clock-9';

	let currentSessionInfo = $state(<SessionInfo>{
		sessionID: '',
		metadata: <SessionMetadata>{
			name: '',
			contactInfo: <ContactInfo>{
				email: '',
				instagram: ''
			}
		}
	});
	let sessionCreated = $derived(currentSessionInfo.sessionID != '');
	let tetheringStatus = $state({
		active: false,
		latest_photo: '',
		latest_photo_base64: '',
		photo_stack: []
	});

	let errorAlert = $state({
		active: false,
		title: '',
		description: ''
	});

	let resetError = () => {
		errorAlert.active = false;
		errorAlert.title = '';
		errorAlert.description = '';
	};

	let setError = (title: string, description: string) => {
		errorAlert.active = true;
		errorAlert.title = title;
		errorAlert.description = description;

		setTimeout(resetError, 10000);
	};

	let handleErrorResponse = (title: string, response: any) => {
		console.error(title, response);
		let description = 'Please try again';
		if (response.error_code) {
			description = `${response.error_code} - ${response.error_message}`;
		}

		setError(title, description);
	};

	onMount(() => {
		let es = new EventSource('/api/status');
		es.onmessage = (ev) => {
			let data = JSON.parse(ev.data);
			console.log(data);
			tetheringStatus.active = data.tethering.active;
			tetheringStatus.photo_stack = data.tethering.photo_stack;
			if (data.tethering.active) {
				getAllPhotoStackBase64();
				copySessionInfo(data.tethering.active_session_info);
			}
			if (data.tethering.error) {
				setError('Tethering Error', `${data.tethering.error?.error_code}`);
			}
		};
	});

	let copySessionInfo = (session: any) => {
		currentSessionInfo.sessionID = session.session_id;
		currentSessionInfo.metadata.name = session.metadata.name;
		currentSessionInfo.metadata.contactInfo.email = session.metadata.contact_info.email;
		currentSessionInfo.metadata.contactInfo.instagram = session.metadata.contact_info.instagram;
	};

	let startTethering = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}/start`, {
			method: 'POST'
		});
		if (!res.ok) {
			const response = await res.json();
			handleErrorResponse('Start Tethering Error', response);
		}
	};

	let getPhotoStackBase64 = async (path: string) => {
		try {
			const res = await fetch(`/api/image?path=${encodeURIComponent(path)}`);
			if (!res.ok) {
				const body = await res.json().catch(() => null);
				throw new Error(body?.error || `HTTP ${res.status}`);
			}
			const { dataUrl: url } = await res.json();
			return url;
		} catch (e) {
			console.error(e);
			setError('Get Photo Stack Error', 'Refresh may help');
		}
	};

	let getAllPhotoStackBase64 = async () => {
		if (
			tetheringStatus.photo_stack[0] &&
			tetheringStatus.latest_photo != tetheringStatus.photo_stack[0]
		) {
			tetheringStatus.latest_photo_base64 = await getPhotoStackBase64(
				tetheringStatus.photo_stack[0]
			);
			tetheringStatus.latest_photo = tetheringStatus.photo_stack[0];
		}
	};
</script>

<div class="flex h-screen flex-col p-4">
	<div class="flex w-auto flex-row items-start justify-between p-8">
		<div class="flex flex-col">
			{#if !sessionCreated}
				<div class="flex">
					<div class="text-3xl text-muted-foreground">No Active Session</div>
				</div>
			{:else}
				<div class="flex flex-row items-center">
					<input
						bind:value={currentSessionInfo.metadata.name}
						class="text-3xl text-primary"
						contenteditable
					/>
				</div>
			{/if}
		</div>

		<div class="flex flex-row items-center">
			<div class="mr-4 text-right text-xs text-muted-foreground">
				{currentSessionInfo.sessionID}<br />
				{tetheringStatus.latest_photo?.split('/').at(-1)}
			</div>
			<div class="flex justify-end">
				{#if tetheringStatus.active}
					<Button variant="destructive" size="lg" class="flex grow-0">
						<Radio /> Tethering Active
					</Button>
				{:else if sessionCreated}
					<Button variant="outline" size="lg" class="flex grow-0">
						<Clock_9 /> Tethering Idle
					</Button>
				{/if}
			</div>
		</div>
	</div>

	<div class="flex min-h-0 flex-1 flex-col p-4">
		<div class="relative flex w-full min-w-0 flex-5 items-center justify-center overflow-hidden">
			{#if tetheringStatus.latest_photo}
				{#key tetheringStatus.latest_photo}
					<img
						transition:blur={{ duration: 500, amount: 300 }}
						src={tetheringStatus.latest_photo_base64}
						alt="0"
						class="absolute h-full w-full object-contain p-2"
					/>
				{/key}
			{:else}
				<div
					transition:blur={{ duration: 500, amount: 300 }}
					class="flex h-full w-full flex-col items-center justify-center text-center text-muted-foreground"
				>
					<Camera class="mb-2 size-12" />
					<span>No Image</span>
				</div>
			{/if}
		</div>
		<!-- <div class="flex w-full flex-2 bg-blue-400">World</div> -->
	</div>
</div>

{#if errorAlert.active}
	<div transition:fade class="absolute right-0 bottom-0 p-8">
		<Alert.Root variant="destructive">
			<CircleAlert />
			<Alert.Title>{errorAlert.title}</Alert.Title>
			<Alert.Description>{errorAlert.description}</Alert.Description>
		</Alert.Root>
	</div>
{/if}
