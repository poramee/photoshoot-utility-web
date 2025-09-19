<script lang="ts">
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
	import { Camera, Check, CircleAlert, Pencil, Play, Plus, Save, Square } from 'lucide-svelte';
	import type { ContactInfo, SessionInfo, SessionMetadata } from '$lib/server/model';
	import { onMount } from 'svelte';
	import { blur, fade } from 'svelte/transition';
	import * as Alert from '$lib/components/ui/alert/index.js';
	import * as Dialog from '$lib/components/ui/dialog/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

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
	let sessionNameEdit = $state(false);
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

	let saveDialogOpen = $state(false);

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

	let resetSession = () => {
		currentSessionInfo.sessionID = '';
		currentSessionInfo.metadata.name = '';
		currentSessionInfo.metadata.contactInfo.email = '';
		currentSessionInfo.metadata.contactInfo.instagram = '';

		tetheringStatus.latest_photo = '';
		tetheringStatus.latest_photo_base64 = '';
	};

	let createNewSession = async () => {
		const res = await fetch('/api/session', { method: 'POST' });
		if (res.ok) {
			const data = await res.json();
			copySessionInfo(data);
		} else {
			const data = await res.json();
			handleErrorResponse("Can't Create New Session", data);
		}
	};

	let editSessionInfo = () => {
		sessionNameEdit = !sessionNameEdit;
	};

	let updateSessionInfo = async () => {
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
			const response = await res.json();
			handleErrorResponse('Submit Session Info Error', response);
		}
		sessionNameEdit = false;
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

	let stopTethering = async () => {
		const res = await fetch(`/api/session/${currentSessionInfo.sessionID}/stop`, {
			method: 'POST'
		});
		if (!res.ok) {
			const response = await res.json();
			handleErrorResponse('Stop Tethering Error', response);
		}
	};

	let saveSession = async () => {
		await updateSessionInfo().then(() => {
			alert('Session Saved Successfully');
			resetSession();
			saveDialogOpen = false;
		});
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
					<Button variant="default" size="icon" class="ml-4" onclick={createNewSession}>
						<Plus />
					</Button>
				</div>
			{:else}
				<div class="flex flex-row items-center">
					{#if sessionNameEdit}
						<input
							bind:value={currentSessionInfo.metadata.name}
							class="text-3xl text-primary"
							contenteditable
						/>
						<Button variant="default" size="icon" class="ml-4" onclick={updateSessionInfo}>
							<Check />
						</Button>
					{:else}
						<div class="flex flex-col items-start text-3xl text-primary">
							{currentSessionInfo.metadata.name}
						</div>

						<Button variant="secondary" size="icon" class="ml-4" onclick={editSessionInfo}>
							<Pencil />
						</Button>

						<Dialog.Root bind:open={saveDialogOpen}>
							{#if !tetheringStatus.active}
								<Dialog.Trigger class="ml-2 {buttonVariants({ variant: 'default', size: 'icon' })}">
									<Save />
								</Dialog.Trigger>
							{/if}
							<Dialog.Content class="sm:max-w-[425px]">
								<Dialog.Header>
									<Dialog.Title>Contact Info for {currentSessionInfo.metadata.name}</Dialog.Title>
								</Dialog.Header>
								<div class="grid gap-4 py-4">
									<div class="grid grid-cols-4 items-center gap-4">
										<Label for="email" class="text-right">Email</Label>
										<Input
											id="email"
											bind:value={currentSessionInfo.metadata.contactInfo.email}
											placeholder="Email"
											class="col-span-3"
										/>
									</div>
									<div class="grid grid-cols-4 items-center gap-4">
										<Label for="instagram" class="text-right">Instagram</Label>
										<Input
											id="instagram"
											bind:value={currentSessionInfo.metadata.contactInfo.instagram}
											placeholder="Instagram"
											class="col-span-3"
										/>
									</div>
								</div>
								<Dialog.Footer>
									<Button type="submit" onclick={saveSession}>Done</Button>
								</Dialog.Footer>
							</Dialog.Content>
						</Dialog.Root>
					{/if}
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
