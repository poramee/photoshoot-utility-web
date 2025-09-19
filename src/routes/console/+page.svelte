<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import { Check, Pencil, Play, Plus, Square } from 'lucide-svelte';
	import type { ContactInfo, SessionInfo, SessionMetadata } from '$lib/server/model';
	import { onMount } from 'svelte';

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
		photo_stack: []
	});

	onMount(() => {
		let es = new EventSource('/api/status');
		es.onmessage = (ev) => {
			let data = JSON.parse(ev.data);
			console.log(data);
			tetheringStatus.active = data.tethering.active;
			tetheringStatus.photo_stack = data.tethering.photo_stack;

			copySessionInfo(data.tethering.active_session_info);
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
			console.log('bad request');
		}
		sessionNameEdit = false;
	};

	let startTethering = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}/start`, {
			method: 'POST'
		});
		if (!res.ok) {
			console.log('error!');
		}
	};

	let stopTethering = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}/stop`, {
			method: 'POST'
		});
		if (!res.ok) {
			console.log('error!');
		}
	};
</script>

<div class="m-4 flex w-auto flex-row items-start justify-between p-4">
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
					<Play /> Start Tethering
				</Button>
			{/if}
		</div>
	</div>
</div>
