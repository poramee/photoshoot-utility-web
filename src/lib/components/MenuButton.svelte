<script lang="ts">
	import { buttonVariants } from '$lib/components/ui/button';
	let { href, title, Icon, styleClass = '' } = $props();
</script>

<a
	{href}
	class="{buttonVariants({
		variant: 'default',
		size: 'icon'
	})} {styleClass} h-40 w-40 flex-col"
>
	<Icon class="h-8 w-8 [&_svg]:size-9" />
	<span class="text-xl">
		{title}
	</span>
</a>
