<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import { Check, Pencil, Play, Plus, Square } from 'lucide-svelte';
	import type { ContactInfo, SessionInfo, SessionMetadata } from '$lib/server/model';
	import { onMount } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { blur } from 'svelte/transition';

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
	$inspect(currentSessionInfo);
	let sessionCreated = $derived(currentSessionInfo.sessionID != '');
	let sessionNameEdit = $state(false);
	let tetheringStatus = $state({
		active: false,
		prev_photo_stack: [],
		photo_stack: []
	});
	let photoStackBase64 = new SvelteMap<string, string>();

	onMount(() => {
		let es = new EventSource('/api/status');
		es.onmessage = (ev) => {
			let data = JSON.parse(ev.data);
			console.log(data);
			tetheringStatus.active = data.tethering.active;
			tetheringStatus.prev_photo_stack = tetheringStatus.photo_stack;
			tetheringStatus.photo_stack = data.tethering.photo_stack;
			if (tetheringStatus.active) {
				getAllPhotoStackBase64();
				copySessionInfo(data.tethering.active_session_info);
			}
		};
	});

	let copySessionInfo = (session: any) => {
		currentSessionInfo.sessionID = session.session_id;
		currentSessionInfo.metadata.name = session.metadata.name;
		currentSessionInfo.metadata.contactInfo.email = session.metadata.contact_info.email;
		currentSessionInfo.metadata.contactInfo.instagram = session.metadata.contact_info.instagram;
	};

	let createNewSession = async () => {
		const res = await fetch('/api/session', { method: 'POST' });
		if (res.ok) {
			const data = await res.json();
			copySessionInfo(data);
		} else {
			console.log('error!');
		}
	};

	let editSessionInfo = () => {
		sessionNameEdit = !sessionNameEdit;
	};

	let submitSessionInfo = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}`, {
			method: 'POST',
			body: JSON.stringify({
				name: currentSessionInfo.metadata.name,
				contact_info: {
					email: currentSessionInfo.metadata.contactInfo.email,
					instagram: currentSessionInfo.metadata.contactInfo.instagram
				}
			})
		});
		if (!res.ok) {
			console.log('error!', res.json());
		}
		sessionNameEdit = false;
	};

	let startTethering = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}/start`, {
			method: 'POST'
		});
		if (!res.ok) {
			console.log('error!', res.json());
		}
	};

	let stopTethering = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}/stop`, {
			method: 'POST'
		});
		if (!res.ok) {
			console.log('error!', res.json());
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
			photoStackBase64.set(path, url);
		} catch (e) {
			console.log('error!', e);
		}
	};

	let getAllPhotoStackBase64 = async () => {
		let prevI = 0;
		let prevPhotoStack = tetheringStatus.prev_photo_stack;
		let currI = 0;
		let currPhotoStack = tetheringStatus.photo_stack;
		for (; currI < currPhotoStack.length; currI++) {
			if (prevPhotoStack[prevI] == currPhotoStack[currI]) {
				prevI++;
			} else {
				getPhotoStackBase64(currPhotoStack[currI]);
			}
		}
		for (; prevI < prevPhotoStack?.length; prevI++) {
			photoStackBase64.delete(prevPhotoStack[prevI]);
		}
	};
</script>

<div class="flex h-screen flex-col p-4">
	<div class="flex w-auto flex-row items-start justify-between p-8">
		<div class="flex flex-col">
			{#if !sessionCreated}
				<div class="flex">
					<div class="text-3xl text-muted-foreground">No Active Session</div>
					<Button variant="default" size="icon" class="ml-4" onclick={createNewSession}>
						<Plus />
					</Button>
				</div>
			{:else}
				<div class="flex flex-row">
					{#if sessionNameEdit}
						<input
							bind:value={currentSessionInfo.metadata.name}
							class="text-3xl text-primary"
							contenteditable
						/>
						<Button variant="default" size="icon" class="ml-4" onclick={submitSessionInfo}>
							<Check />
						</Button>
					{:else}
						<div class="flex flex-col items-start text-3xl text-primary">
							{currentSessionInfo.metadata.name}
						</div>
						<Button variant="secondary" size="icon" class="ml-4" onclick={editSessionInfo}>
							<Pencil />
						</Button>
					{/if}
				</div>
			{/if}
		</div>

		<div class="flex flex-row items-center">
			<div class="mr-4 text-right text-xs text-muted-foreground">
				{currentSessionInfo.sessionID}
			</div>
			<div class="flex justify-end">
				{#if tetheringStatus.active}
					<Button variant="destructive" size="lg" class="flex grow-0" onclick={stopTethering}>
						<Square /> Stop
					</Button>
				{:else if sessionCreated}
					<Button
						variant="default"
						size="lg"
						class="flex grow-0 bg-teal-400 hover:bg-teal-300"
						onclick={startTethering}
					>
						<Play /> Start
					</Button>
				{/if}
			</div>
		</div>
	</div>

	<div class="flex min-h-0 flex-1 flex-col items-center">
		<div class="relative flex w-full min-w-0 flex-5 items-center justify-center overflow-hidden">
			{#if mainPhoto}
				{#key mainPhoto}
					<img
						transition:blur={{ duration: 500 }}
						src={mainPhoto}
						alt="0"
						class="absolute h-full w-full object-contain p-2"
					/>
				{/key}
			{/if}
		</div>
		<!-- <div class="flex w-full flex-2 bg-blue-400">World</div> -->
	</div>
</div>
