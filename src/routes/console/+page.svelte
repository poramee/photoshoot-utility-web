<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import { Check, Pencil, Plus } from 'lucide-svelte';
	import type { ContactInfo, SessionInfo, SessionMetadata } from '$lib/server/model';
	import { Circle } from '@lucide/svelte';
	import { onMount } from 'svelte';

	let editing = $state(false);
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
	$inspect(currentSessionInfo);
	onMount(() => {
		let es = new EventSource('/api/status');
		es.onmessage = (ev) => {
			let data = JSON.parse(ev.data);
			console.log(data);
			currentSessionInfo.sessionID = data.tethering.active_session_id;
		};
	});

	let insertDefaultSessionInfo = () => {
		if (currentSessionInfo.metadata.name == '') {
			currentSessionInfo.metadata.name = 'My Session';
		}
		if (currentSessionInfo.metadata.contactInfo.email == '') {
			currentSessionInfo.metadata.contactInfo.email = 'email';
		}
		if (currentSessionInfo.metadata.contactInfo.instagram == '') {
			currentSessionInfo.metadata.contactInfo.instagram = 'instagram';
		}
	};

	let createNewSession = async () => {
		const res = await fetch('/api/session', { method: 'POST' });
		if (res.ok) {
			const data = await res.json();
			currentSessionInfo.sessionID = data.session_id;
			insertDefaultSessionInfo();
		} else {
			console.log('error!');
		}
	};

	let editSessionInfo = () => {
		editing = !editing;
	};

	let submitSessionInfo = async () => {
		insertDefaultSessionInfo();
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
		console.log(await res.json());
		editing = false;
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
				{#if editing}
					<div class="flex flex-col items-start text-3xl text-primary">
						<span bind:textContent={currentSessionInfo.metadata.name} contenteditable></span>
						<div
							class="text-lg"
							bind:textContent={currentSessionInfo.metadata.contactInfo.email}
							contenteditable
						></div>
						<div
							class="text-lg"
							bind:textContent={currentSessionInfo.metadata.contactInfo.instagram}
							contenteditable
						></div>
					</div>
					<Button variant="default" size="icon" class="ml-4" onclick={submitSessionInfo}>
						<Check />
					</Button>
				{:else}
					<div class="flex flex-col items-start text-3xl text-primary">
						<span>{currentSessionInfo.metadata.name}</span>
						<div class="text-lg">
							{currentSessionInfo.metadata.contactInfo.email}
						</div>
						<div class="text-lg">{currentSessionInfo.metadata.contactInfo.instagram}</div>
					</div>
					<Button variant="secondary" size="icon" class="ml-4" onclick={editSessionInfo}>
						<Pencil />
					</Button>
				{/if}
			</div>
		{/if}
	</div>
	{#if sessionCreated}
		<div class="flex flex-col">
			<div class="flex justify-end">
				<Button variant="default" size="lg" class="flex grow-0 bg-teal-400 hover:bg-teal-300">
					<Circle /> Start Tethering
				</Button>
			</div>
			<div class="mt-2 text-right text-lg text-muted-foreground">
				{currentSessionInfo.sessionID}
			</div>
		</div>
	{/if}
</div>
