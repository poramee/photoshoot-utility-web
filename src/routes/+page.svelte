<script>
	import MenuButton from '$lib/components/MenuButton.svelte';
	import { Joystick, Radio } from '@lucide/svelte';
</script>

<div class="flex min-h-screen items-center justify-center px-6">
	<div class="flex flex-col items-center justify-center gap-4 sm:flex-row">
		<MenuButton href="/console" title="Console" Icon={Joystick} />
		<MenuButton
			href="/liveview"
			title="Live View"
			Icon={Radio}
			styleClass="bg-red-500 text-white [&]:hover:bg-red-300"
		/>
	</div>
</div>
